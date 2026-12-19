"""Le navigateur de Studio, vu de Home Assistant : validation des arguments et captures.

La commande `browser` de Studio prend une `action` et des arguments à plat. Ce
module en tient la table (quels arguments pour quelle action, lesquels sont
obligatoires), ce que partagent l'action `zyvro.browser` et l'outil du LLM, et
garde les captures d'écran sur disque plutôt que dans la réponse.
"""

from __future__ import annotations

import base64
import binascii
import logging
from pathlib import Path
import re
import secrets
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

_LOGGER = logging.getLogger(__name__)

BROWSER_TIMEOUT = 60.0

ACTIONS = ["list", "open", "navigate", "focus", "close", "snapshot", "click", "type", "key", "scroll", "mouse", "screenshot", "logs"]
MOUSE_OPS = ["move", "click", "double_click", "right_click", "down", "up", "drag", "wheel"]
GO = ["back", "forward", "reload"]

# Les arguments que Studio comprend, par action (`project` s'ajoute partout).
ALLOWED: dict[str, tuple[str, ...]] = {
    "list": (),
    "open": ("url", "headless", "view"),
    "navigate": ("url", "go", "view"),
    "focus": ("view",),
    "close": ("view",),
    "snapshot": ("view", "match"),
    "click": ("ref", "view"),
    "type": ("ref", "text", "submit", "view"),
    "key": ("key", "modifiers", "view"),
    "scroll": ("ref", "dx", "dy", "view"),
    "mouse": ("op", "x", "y", "to_x", "to_y", "dx", "dy", "view"),
    "screenshot": ("view", "max_width"),
    "logs": ("view",),
}
REQUIRED: dict[str, tuple[str, ...]] = {
    "focus": ("view",),
    "close": ("view",),
    "click": ("ref",),
    "type": ("ref", "text"),
    "key": ("key",),
    "mouse": ("op", "x", "y"),
}

_BOOLS = ("headless", "submit")
_NUMBERS = ("x", "y", "to_x", "to_y", "dx", "dy", "max_width")

# Une réponse de Studio qui part vers le LLM : bornée (Studio borne déjà à ~12000).
MAX_SNAPSHOT = 12000

# Les captures vont dans /config/www/zyvro/ (servi en /local/zyvro/), sous un nom
# imprévisible : /local n'a pas d'authentification. On n'en garde que MAX_SHOTS.
SHOT_DIR = "zyvro"
SHOT_RE = re.compile(r"^shot-[0-9a-f]{16}\.jpg$")
MAX_SHOTS = 5
MAX_SHOT_BYTES = 4 * 1024 * 1024


def _blank(value: Any) -> bool:
    return value is None or (isinstance(value, (str, list)) and not value)


def _as_bool(value: Any) -> bool:
    if isinstance(value, str):
        return value.strip().casefold() in ("true", "yes", "1", "on", "oui")
    return bool(value)


def _as_number(name: str, value: Any) -> int | float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ServiceValidationError(f"'{name}' must be a number, got {value!r}.") from None
    return int(number) if number == int(number) else number


def build_args(action: Any, data: dict[str, Any]) -> dict[str, Any]:
    """Les arguments de la commande `browser`, filtrés et typés pour `action`.

    Tolérant sur les types (un petit modèle envoie « 120 » ou « true »), strict
    sur ce qui manque ; l'erreur dit quoi ajouter.
    """
    if not isinstance(action, str) or action not in ACTIONS:
        raise ServiceValidationError(f"Unknown browser action {action!r}. Actions: {', '.join(ACTIONS)}.")
    args: dict[str, Any] = {"action": action}
    for key in (*ALLOWED[action], "project"):
        value = data.get(key)
        if _blank(value):
            continue
        if key in _BOOLS:
            value = _as_bool(value)
        elif key in _NUMBERS:
            value = _as_number(key, value)
        elif key == "modifiers":
            value = [m.strip() for m in value.split(",") if m.strip()] if isinstance(value, str) else [str(m) for m in value]
        elif key == "op" and value not in MOUSE_OPS:
            raise ServiceValidationError(f"'op' must be one of: {', '.join(MOUSE_OPS)}.")
        elif key == "go" and value not in GO:
            raise ServiceValidationError(f"'go' must be one of: {', '.join(GO)}.")
        else:
            value = str(value) if not isinstance(value, (bool, int, float, list)) else value
        args[key] = value
    missing = [k for k in REQUIRED.get(action, ()) if k not in args]
    if missing:
        raise ServiceValidationError(f"Browser action '{action}' needs: {', '.join(missing)}.")
    if action == "navigate" and "url" not in args and "go" not in args:
        raise ServiceValidationError("Browser action 'navigate' needs 'url' or 'go' (back, forward, reload).")
    if action == "scroll" and not any(k in args for k in ("ref", "dx", "dy")):
        raise ServiceValidationError("Browser action 'scroll' needs 'ref' or 'dy'/'dx' (pixels).")
    if action == "mouse" and args["op"] == "drag" and not all(k in args for k in ("to_x", "to_y")):
        raise ServiceValidationError("Mouse op 'drag' also needs 'to_x' and 'to_y'.")
    if action == "mouse" and args["op"] == "wheel" and not any(k in args for k in ("dx", "dy")):
        raise ServiceValidationError("Mouse op 'wheel' needs 'dx' and/or 'dy'.")
    return args


def _write_shot(directory: Path, raw: bytes) -> str:
    directory.mkdir(parents=True, exist_ok=True)
    name = f"shot-{secrets.token_hex(8)}.jpg"
    (directory / name).write_bytes(raw)
    shots = sorted(
        (p for p in directory.iterdir() if SHOT_RE.match(p.name)),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    for old in shots[MAX_SHOTS:]:
        try:
            old.unlink()
        except OSError:  # pragma: no cover
            _LOGGER.debug("Could not remove old screenshot %s", old)
    return name


async def store_screenshot(hass: HomeAssistant, result: dict[str, Any]) -> dict[str, Any]:
    """Remplace le base64 d'une capture par un fichier servi en /local/zyvro/."""
    data = result.get("data")
    rest = {k: v for k, v in result.items() if k != "data"}
    if not isinstance(data, str) or not data:
        return {**rest, "note": "Studio returned no image."}
    try:
        raw = base64.b64decode(data, validate=False)
    except (binascii.Error, ValueError):
        return {**rest, "note": "The image Studio returned could not be decoded."}
    if not raw or len(raw) > MAX_SHOT_BYTES:
        return {**rest, "note": "The screenshot is empty or too large to keep."}
    directory = Path(hass.config.path("www", SHOT_DIR))
    try:
        name = await hass.async_add_executor_job(_write_shot, directory, raw)
    except OSError as err:
        raise HomeAssistantError(f"Could not save the screenshot: {err}") from err
    return {
        **rest,
        "url": f"/local/{SHOT_DIR}/{name}",
        "path": str(directory / name),
        "note": f"Screenshot saved; only the last {MAX_SHOTS} are kept. It is an image: you cannot see it, tell the user its url.",
    }


def clip_snapshot(result: Any) -> Any:
    """Borne le texte d'une page rendue au LLM."""
    if isinstance(result, dict) and isinstance(result.get("snapshot"), str) and len(result["snapshot"]) > MAX_SNAPSHOT:
        return {**result, "snapshot": result["snapshot"][: MAX_SNAPSHOT - 1] + "…"}
    return result


async def run(hass: HomeAssistant, hub: Any, studio_name: str | None, data: dict[str, Any]) -> Any:
    """Envoie une action `browser` à Studio ; les captures sont rangées sur disque."""
    args = build_args(data.get("action"), data)
    result = await hub.command(hub.studio_for(studio_name), "browser", args, timeout=BROWSER_TIMEOUT)
    if args["action"] == "screenshot" and isinstance(result, dict):
        return await store_screenshot(hass, result)
    return clip_snapshot(result)
