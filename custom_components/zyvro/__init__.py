"""Zyvro Studio pour Home Assistant.

Zyvro Studio (l'application de bureau) se connecte à Home Assistant quand la
personne le décide, et lui montre les agents de code qui tournent sur son Mac.
Cette intégration en fait des capteurs, des événements, des actions
(`zyvro.prompt`, `zyvro.stop`, `zyvro.read`, `zyvro.browser`…) et une API LLM pour l'agent de
conversation.
"""

from __future__ import annotations

from typing import Any

try:  # Home Assistant 2026.12+ a remplacé voluptuous par probatio
    import probatio as vol
except ImportError:  # pragma: no cover
    import voluptuous as vol  # type: ignore[no-redef]

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import llm
from homeassistant.helpers.device_registry import DeviceEntry

from . import attachments, browser, panel, websocket
from .const import DOMAIN
from .hub import ZyvroHub
from .llm_api import API_ID, ZyvroAPI

PLATFORMS = [Platform.BINARY_SENSOR, Platform.SENSOR]

_WS_REGISTERED = f"{DOMAIN}_ws_registered"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hub = ZyvroHub(hass)
    hass.data[DOMAIN] = hub

    # Les commandes websocket ne se désenregistrent pas : on ne les pose qu'une
    # fois par démarrage, et elles répondent « pas configuré » sans hub.
    if not hass.data.get(_WS_REGISTERED):
        websocket.async_register(hass)
        hass.data[_WS_REGISTERED] = True

    entry.async_on_unload(
        llm.async_register_api(hass, ZyvroAPI(hass=hass, id=API_ID, name="Zyvro Studio", requires_admin=True))
    )
    _register_services(hass)
    await panel.async_setup_panel(hass)
    entry.async_on_unload(lambda: panel.async_remove_panel(hass))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        hub: ZyvroHub | None = hass.data.pop(DOMAIN, None)
        # Les Studio connectés le restent côté websocket, mais plus rien ne les
        # écoute : on ferme leurs abonnements pour qu'ils le voient.
        if hub:
            for studio in hub.studios.values():
                if studio.connection is not None:
                    studio.connection.subscriptions.pop(studio.subscription, None)
                    studio.connection.send_error(studio.subscription, "unloaded", "The Zyvro Studio integration was unloaded.")
        for service in ("prompt", "stop", "read", "open_project", "create_project", "start_session", "resume_session", "browser"):
            hass.services.async_remove(DOMAIN, service)
    return unloaded


async def async_remove_config_entry_device(hass: HomeAssistant, entry: ConfigEntry, device: DeviceEntry) -> bool:
    """Supprimer l'appareil d'un Mac : permis tant qu'il n'est pas connecté."""
    hub: ZyvroHub | None = hass.data.get(DOMAIN)
    for domain, studio_id in device.identifiers:
        if domain != DOMAIN:
            continue
        studio = hub.studios.get(studio_id) if hub else None
        if studio is not None and studio.connected:
            return False
        if hub is not None:
            hub.studios.pop(studio_id, None)
    return True


def _register_services(hass: HomeAssistant) -> None:
    def hub() -> ZyvroHub:
        return hass.data[DOMAIN]

    async def prompt(call: ServiceCall) -> ServiceResponse:
        studio, session = hub().find_session(call.data["session"])
        # Une action n'a pas de fil de conversation : seulement les fichiers nommés.
        files = await attachments.collect(hass, attachments.media_list(call.data.get("files")), from_chat=False)
        if not call.data.get("text", "").strip() and not files:
            raise ServiceValidationError("Give a text, files, or both.")
        payload = {"session_id": session.id, "text": call.data.get("text", ""), **({"files": files} if files else {})}
        result = await hub().command(studio, "prompt", payload, timeout=120 if files else 20)
        return {"session_id": session.id, "name": session.name, **({"attachments": result.get("attachments", [])} if isinstance(result, dict) and files else {})}

    async def stop(call: ServiceCall) -> None:
        studio, session = hub().find_session(call.data["session"])
        await hub().command(studio, "stop", {"session_id": session.id})

    async def read(call: ServiceCall) -> ServiceResponse:
        studio, session = hub().find_session(call.data["session"])
        turns: Any = await hub().command(studio, "read", {"session_id": session.id, "turns": call.data["turns"]})
        return {"session": session.summary(), "turns": turns.get("turns", []) if isinstance(turns, dict) else turns}

    async def open_project(call: ServiceCall) -> ServiceResponse:
        return await hub().command(hub().studio_for(call.data.get("studio")), "open_project", {"project": call.data["project"]})

    async def start_session(call: ServiceCall) -> ServiceResponse:
        args: dict[str, Any] = {k: v for k, v in call.data.items() if k in ("project", "harness", "prompt", "name", "model") and v}
        files = await attachments.collect(hass, attachments.media_list(call.data.get("files")), from_chat=False)
        if files:
            args["files"] = files
        return await hub().command(hub().studio_for(call.data.get("studio")), "start_session", args, timeout=210 if files else 90)

    async def create_project(call: ServiceCall) -> ServiceResponse:
        return await hub().command(
            hub().studio_for(call.data.get("studio")), "create_project", {"name": call.data["name"], "git": call.data["git"]}, timeout=60
        )

    hass.services.async_register(
        DOMAIN,
        "create_project",
        create_project,
        schema=vol.Schema({vol.Required("name"): vol.All(str, vol.Length(min=1, max=120)), vol.Optional("git", default=True): bool, vol.Optional("studio"): str}),
        supports_response=SupportsResponse.OPTIONAL,
    )

    async def resume_session(call: ServiceCall) -> ServiceResponse:
        return await hub().command(hub().studio_for(call.data.get("studio")), "resume_session", {"session_id": call.data["session_id"]}, timeout=90)

    hass.services.async_register(
        DOMAIN, "open_project", open_project, schema=vol.Schema({vol.Required("project"): str, vol.Optional("studio"): str}), supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(
        DOMAIN,
        "start_session",
        start_session,
        schema=vol.Schema(
            {
                vol.Required("project"): str,
                vol.Optional("harness"): str,
                vol.Optional("prompt"): str,
                vol.Optional("name"): str,
                vol.Optional("model"): str,
                vol.Optional("files"): vol.Any([vol.Any(str, dict)], str, dict),
                vol.Optional("studio"): str,
            }
        ),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "resume_session", resume_session, schema=vol.Schema({vol.Required("session_id"): str, vol.Optional("studio"): str}), supports_response=SupportsResponse.OPTIONAL
    )

    async def browser_action(call: ServiceCall) -> ServiceResponse:
        return await browser.run(hass, hub(), call.data.get("studio"), dict(call.data), call.context, vision_option(hass))

    number = vol.Coerce(float)
    hass.services.async_register(
        DOMAIN,
        "browser",
        browser_action,
        schema=vol.Schema(
            {
                vol.Required("action"): vol.In(browser.ACTIONS),
                vol.Optional("view"): str,
                vol.Optional("url"): str,
                vol.Optional("go"): vol.In(browser.GO),
                vol.Optional("ref"): str,
                vol.Optional("text"): str,
                vol.Optional("submit"): bool,
                vol.Optional("key"): str,
                vol.Optional("modifiers"): vol.Any([str], str),
                vol.Optional("match"): str,
                vol.Optional("headless"): bool,
                vol.Optional("op"): vol.In(browser.MOUSE_OPS),
                vol.Optional("x"): number,
                vol.Optional("y"): number,
                vol.Optional("to_x"): number,
                vol.Optional("to_y"): number,
                vol.Optional("dx"): number,
                vol.Optional("dy"): number,
                vol.Optional("max_width"): number,
                vol.Optional("image_width"): number,
                vol.Optional("grid"): bool,
                vol.Optional("username"): str,
                vol.Optional("project"): str,
                vol.Optional("studio"): str,
            }
        ),
        supports_response=SupportsResponse.OPTIONAL,
    )

    session_field = vol.Required("session")
    hass.services.async_register(
        DOMAIN,
        "prompt",
        prompt,
        schema=vol.Schema(
            {
                session_field: str,
                vol.Optional("text", default=""): vol.All(str, vol.Length(max=20000)),
                vol.Optional("files"): vol.Any([vol.Any(str, dict)], str, dict),
            }
        ),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, "stop", stop, schema=vol.Schema({session_field: str}))
    hass.services.async_register(
        DOMAIN,
        "read",
        read,
        schema=vol.Schema({session_field: str, vol.Optional("turns", default=6): vol.All(int, vol.Range(min=1, max=30))}),
        supports_response=SupportsResponse.ONLY,
    )


def vision_option(hass: HomeAssistant) -> str | None:
    """L'entité AI Task choisie dans les options pour regarder les pages, s'il y en a une."""
    entries = hass.config_entries.async_entries(DOMAIN)
    return (entries[0].options.get("vision_entity") or None) if entries else None
