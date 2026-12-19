"""Ajouter l'intégration : rien à saisir.

C'est Studio qui vient à Home Assistant, avec son propre jeton. L'intégration
n'a donc ni adresse ni mot de passe à demander : l'ajouter, c'est seulement
accepter que Studio se connecte.
"""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers.selector import EntitySelector, EntitySelectorConfig

try:
    import probatio as vol
except ImportError:  # pragma: no cover
    import voluptuous as vol

from .const import DOMAIN


class ZyvroConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return ZyvroOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            return self.async_create_entry(title="Zyvro Studio", data={})
        return self.async_show_form(step_id="user")


class ZyvroOptionsFlow(OptionsFlow):
    """Le seul réglage : quelle entité AI Task regarde les pages du navigateur.

    Vide, on prend celle que Home Assistant préfère pour les tâches de données,
    sinon la première qui accepte des images.
    """

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data={k: v for k, v in user_input.items() if v})
        current = self.config_entry.options.get("vision_entity")
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Optional(
                        "vision_entity", **({"description": {"suggested_value": current}} if current else {})
                    ): EntitySelector(EntitySelectorConfig(domain="ai_task")),
                }
            ),
        )
