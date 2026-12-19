"""Ajouter l'intégration : rien à saisir.

C'est Studio qui vient à Home Assistant, avec son propre jeton. L'intégration
n'a donc ni adresse ni mot de passe à demander : l'ajouter, c'est seulement
accepter que Studio se connecte.
"""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class ZyvroConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            return self.async_create_entry(title="Zyvro Studio", data={})
        return self.async_show_form(step_id="user")
