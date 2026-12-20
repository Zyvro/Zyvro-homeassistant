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
import time
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .const import DOMAIN, SIGNAL_PANEL

_LOGGER = logging.getLogger(__name__)

BROWSER_TIMEOUT = 60.0

ACTIONS = ["list", "open", "navigate", "focus", "close", "snapshot", "click", "type", "key", "scroll", "mouse", "screenshot", "look", "logs", "login"]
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
    "mouse": ("op", "x", "y", "to_x", "to_y", "dx", "dy", "image_width", "view"),
    "screenshot": ("view", "max_width", "grid"),
    # `look` n'existe pas chez Studio : c'est une capture que Home Assistant
    # fait regarder par un modèle de vision (voir `look` plus bas).
    "look": ("view", "text"),
    "logs": ("view",),
    # Studio remplit le formulaire avec un mot de passe importé de Chrome ;
    # jamais de mot de passe ici, seulement quel compte (username).
    "login": ("username", "submit", "view"),
}
REQUIRED: dict[str, tuple[str, ...]] = {
    "focus": ("view",),
    "close": ("view",),
    "click": ("ref",),
    "type": ("ref", "text"),
    "key": ("key",),
    "mouse": ("op", "x", "y"),
}

_BOOLS = ("headless", "submit", "grid")
_NUMBERS = ("x", "y", "to_x", "to_y", "dx", "dy", "max_width", "image_width")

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


def _remember(hub: Any, image: dict[str, Any]) -> None:
    """La dernière image que l'assistant a demandée, pour le panneau."""
    if hub is None:
        return
    hub.last_image = {"at": time.time(), **image}
    async_dispatcher_send(hub.hass, SIGNAL_PANEL)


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
    _remember(hass.data.get(DOMAIN), {"url": f"/local/{SHOT_DIR}/{name}", "page": result.get("title") or result.get("url") or ""})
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


# ---- la vision ----------------------------------------------------------
#
# Un outil de LLM, dans Home Assistant, ne rend que du JSON au modèle
# (conversation.ToolResultContent) : aucune image ne remonte par là, quel que
# soit le modèle. Les images n'entrent que comme pièces jointes d'un message —
# ce que fait l'intégration AI Task (`ai_task.generate_data` avec
# `attachments`), et Ollama les passe au modèle. `look` fait donc ce trajet :
# Studio capture la page, on range l'image dans le dossier média local (c'est
# par `media-source://` qu'AI Task lit une pièce jointe), on pose la question à
# une entité AI Task qui accepte les images, et le modèle de la conversation
# reçoit la réponse en texte.

LOOK_DIR = "zyvro"
LOOK_WIDTH = 1600
GRID_HINT = (
    "\n\nThe screenshot has a magenta grid drawn over the page, labelled in page pixels "
    "(x to the right, y downwards, origin at the top-left; the page is {w}x{h}). "
    "Whenever you say where something is, give its centre as x,y in those coordinates, read from the grid labels."
)
DEFAULT_QUESTION = (
    "Describe this web page screenshot for someone who cannot see it: what page it is, the main content, "
    "visible buttons, links and form fields (with their labels), any error or popup. Be concise."
)


def vision_entity(hass: HomeAssistant, preferred: str | None) -> str:
    """L'entité AI Task qui regardera : celle des options, sinon la préférée de HA, sinon la première qui prend des images."""
    from homeassistant.components.ai_task import AITaskEntityFeature  # import tardif : ai_task est facultatif

    def takes_images(entity_id: str | None) -> bool:
        state = hass.states.get(entity_id) if entity_id else None
        features = int(state.attributes.get("supported_features", 0)) if state else 0
        return bool(features & AITaskEntityFeature.GENERATE_DATA) and bool(features & AITaskEntityFeature.SUPPORT_ATTACHMENTS)

    if preferred:
        if takes_images(preferred):
            return preferred
        raise ServiceValidationError(f"{preferred} cannot read images (its AI Task does not accept attachments).")
    try:
        from homeassistant.components.ai_task.const import DATA_PREFERENCES

        default = hass.data[DATA_PREFERENCES].gen_data_entity_id
    except (ImportError, KeyError, AttributeError):
        default = None
    if takes_images(default):
        return default
    for state in sorted(hass.states.async_all("ai_task"), key=lambda st: st.entity_id):
        if takes_images(state.entity_id):
            return state.entity_id
    raise ServiceValidationError(
        "No AI Task entity that accepts images: add one (e.g. Ollama with a vision model) to let the assistant look at pages."
    )


def _write_look(directory: Path, raw: bytes) -> str:
    directory.mkdir(parents=True, exist_ok=True)
    name = f"look-{secrets.token_hex(8)}.jpg"
    (directory / name).write_bytes(raw)
    # Une image ne sert qu'à une question : on n'en garde que quelques-unes.
    looks = sorted((p for p in directory.iterdir() if p.name.startswith("look-")), key=lambda p: p.stat().st_mtime, reverse=True)
    for old in looks[MAX_SHOTS:]:
        old.unlink(missing_ok=True)
    return name


async def look(hass: HomeAssistant, hub: Any, studio_name: str | None, args: dict[str, Any], context: Any, preferred: str | None) -> dict[str, Any]:
    """Capture la page et la fait décrire (ou répondre à `text`) par un modèle de vision."""
    from homeassistant.components import ai_task

    entity_id = vision_entity(hass, preferred)
    # Avec la grille graduée en pixels de page : le modèle de vision lit des
    # positions que la souris comprend telles quelles. Sans elle, un agent a
    # joué toute une partie de golf en visant avec les pixels d'une image deux
    # fois plus grande que la page — aucun tir n'est parti.
    shot_args = {"action": "screenshot", "max_width": LOOK_WIDTH, "grid": True, **({"view": args["view"]} if "view" in args else {})}
    if "project" in args:
        shot_args["project"] = args["project"]
    result = await hub.command(hub.studio_for(studio_name), "browser", shot_args, timeout=BROWSER_TIMEOUT)
    data = result.get("data") if isinstance(result, dict) else None
    if not isinstance(data, str) or not data:
        raise HomeAssistantError("Studio returned no image.")
    raw = base64.b64decode(data, validate=False)
    if not raw or len(raw) > MAX_SHOT_BYTES:
        raise HomeAssistantError("The screenshot is empty or too large.")
    media_root = hass.config.media_dirs.get("local") or next(iter(hass.config.media_dirs.values()), None)
    if not media_root:
        raise HomeAssistantError("Home Assistant has no local media folder to hand the image to the vision model.")
    name = await hass.async_add_executor_job(_write_look, Path(media_root) / LOOK_DIR, raw)
    question = str(args.get("text") or "").strip() or DEFAULT_QUESTION
    viewport = result.get("viewport") if isinstance(result.get("viewport"), dict) else {}
    width, height = viewport.get("width", "?"), viewport.get("height", "?")
    answer = await ai_task.async_generate_data(
        hass,
        task_name="Zyvro: look at a browser page",
        entity_id=entity_id,
        instructions=question + GRID_HINT.format(w=width, h=height),
        attachments=[{"media_content_id": f"media-source://media_source/local/{LOOK_DIR}/{name}", "media_content_type": "image/jpeg"}],
        context=context,
    )
    _remember(hub, {
        "media_id": f"media-source://media_source/local/{LOOK_DIR}/{name}",
        "question": question,
        "answer": answer.data if isinstance(answer.data, str) else str(answer.data),
        "page": result.get("title") or result.get("url") or "",
    })
    return {
        "view": result.get("view"),
        "url": result.get("url"),
        "title": result.get("title"),
        "seen_by": entity_id,
        "answer": answer.data,
        "viewport": viewport,
        "note": "Positions in the answer are page pixels (the grid's labels): use them as mouse x,y directly, without converting.",
    }


async def run(
    hass: HomeAssistant,
    hub: Any,
    studio_name: str | None,
    data: dict[str, Any],
    context: Any = None,
    vision: str | None = None,
) -> Any:
    """Envoie une action `browser` à Studio ; les captures sont rangées sur disque."""
    args = build_args(data.get("action"), data)
    if args["action"] == "look":
        return await look(hass, hub, studio_name, args, context, vision)
    result = await hub.command(hub.studio_for(studio_name), "browser", args, timeout=BROWSER_TIMEOUT)
    if args["action"] == "screenshot" and isinstance(result, dict):
        return await store_screenshot(hass, result)
    return clip_snapshot(result)
