"""Un capteur par session d'agent ouverte dans Studio.

Son état est celui de l'agent (working, waiting, idle, unknown) ; ses
attributs disent quel harnais, quel projet, et les derniers messages. Une
session fermée dans Studio disparaît de Home Assistant : on ne garde pas des
dizaines d'onglets morts dans la liste des entités. Studio déconnecté, ses
sessions restent mais deviennent indisponibles.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN, SIGNAL_UPDATE, STATES
from .entity import studio_device
from .hub import Session, ZyvroHub


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddConfigEntryEntitiesCallback) -> None:
    hub: ZyvroHub = hass.data[DOMAIN]
    entities: dict[str, SessionSensor] = {}

    @callback
    def update(studio_id: str) -> None:
        studio = hub.studios.get(studio_id)
        if studio is None:
            return
        new = [
            SessionSensor(hub, studio_id, session)
            for sid, session in studio.sessions.items()
            if sid not in entities
        ]
        for sensor in new:
            entities[sensor.session_id] = sensor
        if new:
            add(new)
        # Fermée dans Studio (et Studio bien là pour le dire) : on l'enlève.
        if studio.connected and studio.primed:
            registry = er.async_get(hass)
            for sid, sensor in list(entities.items()):
                if sensor.studio_id == studio_id and sid not in studio.sessions:
                    entities.pop(sid)
                    if sensor.entity_id and registry.async_get(sensor.entity_id):
                        registry.async_remove(sensor.entity_id)
                    elif sensor.hass:
                        hass.async_create_task(sensor.async_remove())

    for studio_id in list(hub.studios):
        update(studio_id)
    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_UPDATE, update))


class SessionSensor(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATES
    _attr_translation_key = "session"
    _attr_icon = "mdi:robot"

    def __init__(self, hub: ZyvroHub, studio_id: str, session: Session) -> None:
        self._hub = hub
        self.studio_id = studio_id
        self.session_id = session.id
        self._last = session
        self._attr_unique_id = f"session_{session.id}"
        self._attr_name = session.name
        self._attr_device_info = studio_device(hub.studios[studio_id])

    def _session(self) -> Session | None:
        studio = self._hub.studios.get(self.studio_id)
        if not studio or not studio.connected:
            return None
        return studio.sessions.get(self.session_id)

    @property
    def available(self) -> bool:
        return self._session() is not None

    @property
    def native_value(self) -> str | None:
        session = self._session()
        return session.state if session else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        session = self._session() or self._last
        return {
            "session_id": session.id,
            "harness": session.harness,
            "model": session.model,
            "project": session.project_name,
            "project_path": session.project,
            "last_user_message": session.last_user,
            "last_agent_message": session.last_assistant,
            "updated_at": session.updated_at,
            "background_tasks": session.background,
        }

    async def async_added_to_hass(self) -> None:
        @callback
        def changed(studio_id: str) -> None:
            if studio_id != self.studio_id:
                return
            session = self._session()
            if session is not None:
                self._last = session
                if session.name != self._attr_name:
                    self._attr_name = session.name
            self.async_write_ha_state()

        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_UPDATE, changed))
