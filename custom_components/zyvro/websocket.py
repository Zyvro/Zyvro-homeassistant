"""Les commandes websocket que Studio appelle.

Studio utilise le websocket standard de Home Assistant (`/api/websocket`),
authentifié par son jeton : il n'y a pas de point d'entrée à nous, donc rien de
plus à exposer, et Nabu Casa le transporte comme le reste.

    zyvro/connect  s'abonner : on y reçoit les commandes, et le Studio est
                   « connecté » tant que l'abonnement vit
    zyvro/state    l'état complet de Studio (projets, sessions d'agent)
    zyvro/reply    la réponse à une commande reçue par l'abonnement

Réservé aux administrateurs : écrire dans une session d'agent, c'est faire
exécuter des choses sur le Mac.
"""

from __future__ import annotations

from typing import Any

try:  # Home Assistant 2026.12+ a remplacé voluptuous par probatio
    import probatio as vol
except ImportError:  # pragma: no cover - versions plus anciennes
    import voluptuous as vol  # type: ignore[no-redef]

from homeassistant.components import websocket_api
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, PROTOCOL
from .hub import ZyvroHub


def _hub(hass: HomeAssistant) -> ZyvroHub | None:
    return hass.data.get(DOMAIN)


@callback
def async_register(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_connect)
    websocket_api.async_register_command(hass, ws_state)
    websocket_api.async_register_command(hass, ws_reply)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "zyvro/connect",
        vol.Required("protocol"): int,
        vol.Required("studio"): dict,
    }
)
@websocket_api.require_admin
@callback
def ws_connect(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    hub = _hub(hass)
    if hub is None:
        connection.send_error(msg["id"], "not_configured", "Add the Zyvro Studio integration in Home Assistant first.")
        return
    if msg["protocol"] != PROTOCOL:
        connection.send_error(
            msg["id"],
            "protocol",
            f"This Home Assistant integration speaks protocol {PROTOCOL}, Studio sent {msg['protocol']}. Update the older one.",
        )
        return
    studio = hub.attach(connection, msg["id"], msg["studio"])

    @callback
    def unsubscribe() -> None:
        hub.detach(studio)

    connection.subscriptions[msg["id"]] = unsubscribe
    connection.send_result(msg["id"], {"protocol": PROTOCOL, "ha_version": HA_VERSION, "studio_id": studio.id})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "zyvro/state",
        vol.Optional("projects", default=[]): list,
        vol.Optional("sessions", default=[]): list,
    }
)
@websocket_api.require_admin
@callback
def ws_state(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    hub = _hub(hass)
    studio = hub.by_connection(connection) if hub else None
    if hub is None or studio is None:
        connection.send_error(msg["id"], "not_connected", "Send zyvro/connect first.")
        return
    hub.update_state(studio, msg)
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "zyvro/reply",
        vol.Required("cmd_id"): str,
        vol.Required("ok"): bool,
        vol.Optional("result"): object,
        vol.Optional("error"): str,
    }
)
@websocket_api.require_admin
@callback
def ws_reply(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    hub = _hub(hass)
    studio = hub.by_connection(connection) if hub else None
    if hub is None or studio is None:
        connection.send_error(msg["id"], "not_connected", "Send zyvro/connect first.")
        return
    hub.reply(studio, msg["cmd_id"], msg["ok"], msg.get("result"), msg.get("error"))
    connection.send_result(msg["id"])
