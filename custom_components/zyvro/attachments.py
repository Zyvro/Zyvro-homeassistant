"""Les fichiers joints : ce que la personne donne à l'assistant, transmis à l'agent.

Ajouté le 29/12/2026. La question posée : « quand j'envoie un ou plusieurs
fichiers à un assistant IA de Home Assistant, arrivent-ils à l'agent visé ? »
Réponse avant ce module : non, jamais. `zyvro.prompt` et l'outil
`zyvro_sessions` ne portaient que du texte.

D'où peuvent venir des fichiers, dans Home Assistant 2026.12 :

1. **Le fil de la conversation.** Le dialogue Assist n'a pas de bouton pour
   joindre un fichier (`ConversationInput` n'a que `text`), mais AI Task, lui,
   en passe (`ai_task.generate_data` avec `attachments`), et le fil
   (`ChatLog`) les garde sur le message de la personne, avec leur chemin sur
   disque. Si l'outil est appelé dans un tel fil, on prend les fichiers du
   dernier message de la personne : rien à demander au modèle.
2. **Le média de Home Assistant.** Une photo prise par une caméra, un fichier
   déposé dans Média › Local : le modèle (ou une automatisation) donne leur
   identifiant `media-source://…`, qu'on résout en fichier comme AI Task.
3. **Le panneau Zyvro.** On y choisit des fichiers sur le téléphone ou
   l'ordinateur ; ils arrivent par `panel.py` (HTTP, pas websocket : le
   websocket de Home Assistant refuse les messages de plus de 4 Mo).

Dans les trois cas, on lit les octets ici, en base64, et Studio les range dans
le projet de la session (`.zyvro/attachments/…`) et ajoute leurs chemins à la
consigne. Studio refait toutes les vérifications ; les bornes sont les mêmes
des deux côtés.
"""

from __future__ import annotations

import base64
import mimetypes
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

MAX_FILES = 10
MAX_FILE_BYTES = 20 * 1024 * 1024
MAX_TOTAL_BYTES = 40 * 1024 * 1024


def encode(name: str, mime: str | None, raw: bytes) -> dict[str, str]:
    """Un fichier tel que Studio l'attend."""
    if not raw:
        raise HomeAssistantError(f"The file {name!r} is empty.")
    if len(raw) > MAX_FILE_BYTES:
        raise HomeAssistantError(f"The file {name!r} is larger than {MAX_FILE_BYTES // (1024 * 1024)} MB.")
    guessed = mime or mimetypes.guess_type(name)[0] or "application/octet-stream"
    return {"name": Path(name).name or "file", "mime": guessed, "data": base64.b64encode(raw).decode("ascii")}


def check_total(files: list[dict[str, str]]) -> None:
    if len(files) > MAX_FILES:
        raise HomeAssistantError(f"At most {MAX_FILES} files can be sent at once.")
    total = sum(len(f["data"]) * 3 // 4 for f in files)
    if total > MAX_TOTAL_BYTES:
        raise HomeAssistantError(f"The files weigh more than {MAX_TOTAL_BYTES // (1024 * 1024)} MB together.")


def _read(path: Path) -> bytes:
    with path.open("rb") as handle:
        raw = handle.read(MAX_FILE_BYTES + 1)
    return raw


def chat_attachments() -> list[tuple[str, str | None, Path]]:
    """Les fichiers du dernier message de la personne dans le fil en cours, s'il y en a un."""
    try:
        from homeassistant.components.conversation.chat_log import current_chat_log
    except ImportError:  # pragma: no cover - Home Assistant trop ancien
        return []
    chat_log = current_chat_log.get()
    if chat_log is None:
        return []
    for content in reversed(chat_log.content):
        if getattr(content, "role", None) != "user":
            continue
        found = []
        for attachment in getattr(content, "attachments", None) or []:
            path = Path(attachment.path)
            found.append((path.name, attachment.mime_type, path))
        return found
    return []


def _in_media_dirs(roots: list[str], value: str) -> Path | None:
    candidate = Path(value)
    for root in roots:
        try:
            base = Path(root).resolve()
            resolved = (candidate if candidate.is_absolute() else base / candidate).resolve()
        except OSError:
            continue
        if resolved.is_relative_to(base) and resolved.is_file():
            return resolved
    return None


async def resolve_media(hass: HomeAssistant, media_id: str) -> tuple[str, str | None, Path]:
    """Un identifiant `media-source://…` (ou un chemin `/media/…` du dossier média) en fichier."""
    media_id = media_id.strip()
    if not media_id.startswith("media-source://"):
        # Un chemin dans un dossier média connu de Home Assistant, rien d'autre :
        # le modèle ne doit pas pouvoir faire lire /config/secrets.yaml.
        found = await hass.async_add_executor_job(_in_media_dirs, list(hass.config.media_dirs.values()), media_id)
        if found is None:
            raise HomeAssistantError(
                f"{media_id!r} is not a media-source:// id nor a file in Home Assistant's media folders."
            )
        return found.name, None, found
    from homeassistant.components import media_source

    media = await media_source.async_resolve_media(hass, media_id, None)
    if media.path is None:
        raise HomeAssistantError(f"{media_id!r} is not a local file (only files on Home Assistant can be sent).")
    return media.path.name, media.mime_type, media.path


async def collect(hass: HomeAssistant, media_ids: list[str] | None, from_chat: bool = True) -> list[dict[str, str]]:
    """Tous les fichiers à envoyer : ceux du fil (s'il y en a) puis ceux qu'on nomme."""
    sources: list[tuple[str, str | None, Path]] = chat_attachments() if from_chat else []
    for media_id in media_ids or []:
        if isinstance(media_id, str) and media_id.strip():
            sources.append(await resolve_media(hass, media_id))
    files = []
    seen: set[str] = set()
    for name, mime, path in sources:
        if str(path) in seen:
            continue
        seen.add(str(path))
        try:
            raw = await hass.async_add_executor_job(_read, path)
        except OSError as err:
            raise HomeAssistantError(f"Cannot read {name!r}: {err}") from err
        files.append(encode(name, mime, raw))
    check_total(files)
    return files


def media_list(value: Any) -> list[str]:
    """`files` tel que le modèle ou une action le donne : une liste, une chaîne, des sélecteurs média."""
    if value is None or value == "":
        return []
    items = value if isinstance(value, list) else [value]
    out = []
    for item in items:
        if isinstance(item, dict):  # sélecteur média de l'interface : {media_content_id, …}
            item = item.get("media_content_id")
        if isinstance(item, str) and item.strip():
            out.append(item.strip())
    return out
