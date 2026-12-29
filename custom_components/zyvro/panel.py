"""Le panneau Zyvro dans la barre latérale de Home Assistant.

Un coup d'œil : est-ce que mon Mac est connecté, quelles sessions d'agent
tournent et dans quel état, ce que l'assistant a fait récemment, et la
dernière image qu'il a regardée.

Depuis le 29/12/2026, on peut aussi y *écrire* : envoyer une consigne (et des
fichiers) à une session, ou lancer un nouvel agent sur un projet. La personne
le demandait pour ne pas passer par l'assistant vocal quand elle a son
téléphone en main. Les mêmes règles que pour l'assistant : Studio refuse
d'écrire dans une session qui attend une réponse sur le Mac (une permission
choisie à la place de la personne), et un agent lancé d'ici prend le niveau de
permission réglé dans Studio, jamais plus.

L'envoi passe par une route HTTP (`/api/zyvro/panel/send`, multipart) et non
par le websocket : Home Assistant refuse sur son websocket les messages de plus
de 4 Mo (valeur par défaut d'aiohttp), une photo de téléphone en base64 les
dépasse déjà.

Le script du panneau est un fichier JavaScript sans étape de construction
(`frontend/zyvro-panel.js`) : un élément personnalisé que Home Assistant monte
avec `hass`, et qui s'abonne à `zyvro/panel/subscribe` pour recevoir l'état à
chaque changement plutôt que de le redemander toutes les secondes.

Réservé aux administrateurs, comme le reste de l'intégration : on y lit ce que
les agents disent, et les agents travaillent sur le code de la personne.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

try:  # Home Assistant 2026.12+ a remplacé voluptuous par probatio
    import probatio as vol
except ImportError:  # pragma: no cover
    import voluptuous as vol  # type: ignore[no-redef]

from homeassistant.components import frontend, panel_custom, websocket_api
from aiohttp import BodyPartReader, web

from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from . import attachments
from .const import DOMAIN, PANEL_URL, SIGNAL_PANEL, SIGNAL_UPDATE, STATIC_URL

FRONTEND_DIR = Path(__file__).parent / "frontend"
PANEL_ELEMENT = "zyvro-panel"
_STATIC_REGISTERED = f"{DOMAIN}_static_registered"
_WS_REGISTERED = f"{DOMAIN}_panel_ws_registered"


def _version() -> str:
    try:
        return json.loads((Path(__file__).parent / "manifest.json").read_text())["version"]
    except (OSError, ValueError, KeyError):
        return "0"


async def async_setup_panel(hass: HomeAssistant) -> None:
    """Pose le panneau et ses commandes websocket."""
    if not hass.data.get(_WS_REGISTERED):
        websocket_api.async_register_command(hass, ws_panel_subscribe)
        websocket_api.async_register_command(hass, ws_panel_browser)
        websocket_api.async_register_command(hass, ws_panel_projects)
        websocket_api.async_register_command(hass, ws_panel_read)
        hass.http.register_view(PanelSendView())
        hass.data[_WS_REGISTERED] = True

    # Un chemin statique ne se retire pas : posé une fois par démarrage.
    if not hass.data.get(_STATIC_REGISTERED):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(FRONTEND_DIR), cache_headers=False)]
        )
        hass.data[_STATIC_REGISTERED] = True

    # La version dans l'adresse du script : sans elle, le navigateur garde
    # l'ancien panneau après une mise à jour de l'intégration.
    version = await hass.async_add_executor_job(_version)
    mtime = await hass.async_add_executor_job(lambda: int((FRONTEND_DIR / "zyvro-panel.js").stat().st_mtime))
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name=PANEL_ELEMENT,
        sidebar_title="Zyvro",
        sidebar_icon="mdi:robot-outline",
        module_url=f"{STATIC_URL}/zyvro-panel.js?v={version}-{mtime}",
        require_admin=True,
        config={},
    )


@callback
def async_remove_panel(hass: HomeAssistant) -> None:
    frontend.async_remove_panel(hass, PANEL_URL)


def _state(hass: HomeAssistant) -> dict[str, Any]:
    hub = hass.data.get(DOMAIN)
    if hub is None:
        return {"configured": False, "studios": [], "activity": [], "last_image": None}
    entries = hass.config_entries.async_entries(DOMAIN)
    vision = (entries[0].options.get("vision_entity") or None) if entries else None
    return {"configured": True, "vision_entity": vision, **hub.panel_state()}


@websocket_api.websocket_command({vol.Required("type"): "zyvro/panel/subscribe"})
@websocket_api.require_admin
@callback
def ws_panel_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """L'état du panneau maintenant, puis à chaque changement."""
    msg_id = msg["id"]
    scheduled = False

    @callback
    def send() -> None:
        nonlocal scheduled
        scheduled = False
        connection.send_message(websocket_api.event_message(msg_id, _state(hass)))

    # Plusieurs changements dans la même boucle (un état Studio qui ouvre trois
    # sessions) partent en un seul envoi.
    @callback
    def changed(*_: Any) -> None:
        nonlocal scheduled
        if not scheduled:
            scheduled = True
            hass.loop.call_soon(send)

    unsubs = [
        async_dispatcher_connect(hass, SIGNAL_UPDATE, changed),
        async_dispatcher_connect(hass, SIGNAL_PANEL, changed),
    ]

    @callback
    def unsubscribe() -> None:
        for unsub in unsubs:
            unsub()

    connection.subscriptions[msg_id] = unsubscribe
    connection.send_result(msg_id)
    send()


@websocket_api.websocket_command(
    {vol.Required("type"): "zyvro/panel/browser", vol.Optional("studio_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_panel_browser(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Les pages ouvertes dans le navigateur d'un Studio (onglets et sans tête)."""
    hub = hass.data.get(DOMAIN)
    if hub is None:
        connection.send_error(msg["id"], "not_configured", "The Zyvro Studio integration is not set up.")
        return
    try:
        studio = hub.studios.get(msg["studio_id"]) if msg.get("studio_id") else hub.studio_for(None)
        if studio is None or not studio.connected:
            raise HomeAssistantError("That Mac is not connected.")
        # `log=False` : regarder le panneau n'est pas une activité de l'assistant.
        result = await hub.command(studio, "browser", {"action": "list"}, timeout=15, log=False)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "studio", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): "zyvro/panel/projects", vol.Optional("studio_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_panel_projects(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Les projets ouverts et récents d'un Studio, pour lancer un agent depuis le panneau."""
    hub = hass.data.get(DOMAIN)
    if hub is None:
        connection.send_error(msg["id"], "not_configured", "The Zyvro Studio integration is not set up.")
        return
    try:
        studio = _studio(hub, msg.get("studio_id"))
        result = await hub.command(studio, "projects", {}, timeout=15, log=False)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "studio", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "zyvro/panel/read",
        vol.Required("session_id"): str,
        vol.Optional("studio_id"): str,
        vol.Optional("turns", default=4): vol.All(int, vol.Range(min=1, max=30)),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_panel_read(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """La conversation d'un agent, messages entiers, pour l'onglet ouvert.

    L'état poussé coupe les messages à 600 caractères (il nourrit aussi les
    attributs des entités, que l'enregistreur garde) : le panneau lit donc la
    conversation à part, avec `max_chars`. Un Studio qui ne connaît pas encore
    `max_chars` rend ses 1 500 caractères habituels.
    """
    hub = hass.data.get(DOMAIN)
    if hub is None:
        connection.send_error(msg["id"], "not_configured", "The Zyvro Studio integration is not set up.")
        return
    try:
        studio = _studio(hub, msg.get("studio_id"))
        args = {"session_id": msg["session_id"], "turns": msg["turns"], "max_chars": 50000}
        result = await hub.command(studio, "read", args, timeout=20, log=False)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "studio", str(err))
        return
    connection.send_result(msg["id"], result)


def _studio(hub: Any, studio_id: str | None) -> Any:
    studio = hub.studios.get(studio_id) if studio_id else hub.studio_for(None)
    if studio is None or not studio.connected:
        raise HomeAssistantError("That Mac is not connected.")
    return studio


# Les champs texte d'un envoi : courts, sauf la consigne.
_TEXT_LIMITS = {"action": 20, "session_id": 80, "studio_id": 80, "project": 500, "harness": 40, "name": 60, "git": 2, "text": 20000}


class PanelSendView(HomeAssistantView):
    """Envoyer depuis le panneau : une consigne à une session, ou un nouvel agent.

    multipart/form-data : `action` = prompt | start | create, puis `session_id`
    (prompt), ou `project` et `harness` (start), ou `name` et `git` (create :
    un nouveau projet dans le dossier que Studio a choisi pour eux), `text`, et
    zéro ou plusieurs `files`.
    """

    url = "/api/zyvro/panel/send"
    name = "api:zyvro:panel_send"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        hass: HomeAssistant = request.app[_hass_key()]
        user = request.get("hass_user")
        if user is None or not user.is_admin:
            return self.json_message("Only an administrator can drive Zyvro Studio.", 403)
        hub = hass.data.get(DOMAIN)
        if hub is None:
            return self.json_message("The Zyvro Studio integration is not set up.", 503)

        fields: dict[str, str] = {}
        files: list[dict[str, str]] = []
        total = 0
        try:
            reader = await request.multipart()
            while (part := await reader.next()) is not None:
                if not isinstance(part, BodyPartReader):
                    continue
                if part.name == "files" and part.filename:
                    # Lu par morceaux et borné ici : la route ne passe pas par
                    # la limite de corps de Home Assistant (16 Mo pour `post()`).
                    raw = bytearray()
                    while chunk := await part.read_chunk(256 * 1024):
                        raw += chunk
                        if len(raw) > attachments.MAX_FILE_BYTES:
                            raise HomeAssistantError(f"The file {part.filename!r} is larger than 20 MB.")
                    total += len(raw)
                    if total > attachments.MAX_TOTAL_BYTES:
                        raise HomeAssistantError("The files weigh more than 40 MB together.")
                    files.append(attachments.encode(part.filename, part.headers.get("Content-Type"), bytes(raw)))
                elif part.name in _TEXT_LIMITS:
                    value = (await part.text())[: _TEXT_LIMITS[part.name]]
                    fields[part.name] = value
            attachments.check_total(files)

            action = fields.get("action")
            studio = _studio(hub, fields.get("studio_id") or None)
            text = fields.get("text", "").strip()
            if action == "prompt":
                session = studio.sessions.get(fields.get("session_id", ""))
                if session is None:
                    raise HomeAssistantError("That session is not open anymore.")
                if not text and not files:
                    raise HomeAssistantError("Write an instruction or add a file.")
                payload = {"session_id": session.id, "text": text, **({"files": files} if files else {})}
                result = await hub.command(studio, "prompt", payload, timeout=120 if files else 20)
            elif action == "start":
                project = fields.get("project", "").strip()
                if not project:
                    raise HomeAssistantError("Choose a project.")
                args = {"project": project, "harness": fields.get("harness", "").strip().casefold(), "prompt": text, "name": fields.get("name", "").strip(), "files": files}
                result = await hub.command(studio, "start_session", {k: v for k, v in args.items() if v}, timeout=210 if files else 90)
            elif action == "create":
                name = fields.get("name", "").strip()
                if not name:
                    raise HomeAssistantError("Name the project.")
                # Studio refuse tout seul s'il n'a pas de dossier pour les
                # nouveaux projets, et garde le nom dans ce dossier.
                args = {"name": name, "git": fields.get("git", "1") != "0"}
                result = await hub.command(studio, "create_project", args, timeout=60)
            else:
                raise HomeAssistantError("Unknown action.")
        except HomeAssistantError as err:
            return self.json_message(str(err), 400)
        except ValueError as err:  # multipart mal formé
            return self.json_message(f"Bad request: {err}", 400)
        return self.json({"ok": True, "result": result})


def _hass_key() -> Any:
    from homeassistant.components.http import KEY_HASS

    return KEY_HASS
