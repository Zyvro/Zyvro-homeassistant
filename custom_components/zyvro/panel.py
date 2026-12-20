"""Le panneau Zyvro dans la barre latérale de Home Assistant.

Un coup d'œil, pas une deuxième application : est-ce que mon Mac est connecté,
quelles sessions d'agent tournent et dans quel état, ce que l'assistant a fait
récemment, et la dernière image qu'il a regardée. Tout ce qu'on peut *faire*
reste dans l'assistant et les actions `zyvro.*` ; le panneau ne pilote rien,
sauf relire la liste des pages du navigateur, qui demande une question à Studio.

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
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect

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
