"""Un capteur « connecté » par Mac."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN, SIGNAL_UPDATE
from .entity import studio_device
from .hub import ZyvroHub


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddConfigEntryEntitiesCallback) -> None:
    hub: ZyvroHub = hass.data[DOMAIN]
    known: set[str] = set()

    @callback
    def update(studio_id: str) -> None:
        if studio_id in known or studio_id not in hub.studios:
            return
        known.add(studio_id)
        add([StudioConnected(hub, studio_id)])

    for studio_id in list(hub.studios):
        update(studio_id)
    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_UPDATE, update))


class StudioConnected(BinarySensorEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "connected"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY
    _attr_should_poll = False

    def __init__(self, hub: ZyvroHub, studio_id: str) -> None:
        self._hub = hub
        self._studio_id = studio_id
        self._attr_unique_id = f"studio_{studio_id}_connected"
        self._attr_device_info = studio_device(hub.studios[studio_id])

    @property
    def is_on(self) -> bool:
        studio = self._hub.studios.get(self._studio_id)
        return bool(studio and studio.connected)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        studio = self._hub.studios.get(self._studio_id)
        if not studio:
            return {}
        return {
            "version": studio.version,
            "projects": [p["name"] for p in studio.projects],
            "sessions": len(studio.sessions) if studio.connected else 0,
        }

    async def async_added_to_hass(self) -> None:
        @callback
        def changed(studio_id: str) -> None:
            if studio_id == self._studio_id:
                self.async_write_ha_state()

        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_UPDATE, changed))
