"""Set up dashboard backgrounds from Home Assistant's integrations screen."""
import voluptuous as vol

from homeassistant.components.frontend import DATA_PANELS
from homeassistant.config_entries import ConfigEntry, ConfigFlow, OptionsFlow
from homeassistant.core import callback

from . import DOMAIN, FOLDER_PATTERN


def settings_fields(settings):
    return {
        vol.Required("folder", default=settings.get("folder", "Pictures/backgrounds")):
            vol.All(str, vol.Length(min=1, max=240), vol.Match(FOLDER_PATTERN.pattern + r"\Z")),
        vol.Required("interval", default=settings.get("interval", 3)):
            vol.All(vol.Coerce(int), vol.Range(min=0, max=1440)),
        vol.Required("enabled", default=settings.get("enabled", True)): bool,
    }


class FondsAleatoiresFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        panels = self.hass.data.get(DATA_PANELS, {})
        dashboards = {
            path: f"{panel.sidebar_title or path} ({path})"
            for path, panel in panels.items()
            if panel.component_name == "lovelace"
        }
        if not dashboards:
            return self.async_abort(reason="no_dashboards")
        if user_input is not None:
            dashboard = user_input["dashboard"]
            await self.async_set_unique_id(dashboard)
            self._abort_if_unique_id_configured()
            return self.async_create_entry(title=dashboards[dashboard], data=user_input)
        schema = {vol.Required("dashboard"): vol.In(dashboards), **settings_fields({})}
        return self.async_show_form(step_id="user", data_schema=vol.Schema(schema))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry):
        return FondsAleatoiresOptions()


class FondsAleatoiresOptions(OptionsFlow):
    async def async_step_init(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(title="", data=user_input)
        settings = self.config_entry.data | self.config_entry.options
        return self.async_show_form(
            step_id="init", data_schema=vol.Schema(settings_fields(settings))
        )
