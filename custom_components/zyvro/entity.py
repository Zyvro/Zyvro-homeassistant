"""Ce que partagent les entités : l'appareil (un Mac) et le hub."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceInfo

from .const import DOMAIN
from .hub import Studio


def studio_device(studio: Studio) -> DeviceInfo:
    return DeviceInfo(
        identifiers={(DOMAIN, studio.id)},
        name=studio.name,
        manufacturer="Zyvro",
        model="Zyvro Studio",
        sw_version=studio.version or None,
    )
