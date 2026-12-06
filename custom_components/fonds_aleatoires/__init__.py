"""Catalogue local de fonds pour les tableaux de bord."""
from pathlib import Path
import re
from urllib.parse import quote

import voluptuous as vol
from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.typing import ConfigType

FOLDER_PATTERN = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_ .-]*(?:/[A-Za-z0-9_][A-Za-z0-9_ .-]*)*")
DOMAIN = "fonds_aleatoires"
MODULE_URL = "/fonds_aleatoires/dashboard.js"
IMAGES = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
VIDEOS = {".mp4", ".webm"}


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    await hass.http.async_register_static_paths([
        StaticPathConfig(
            MODULE_URL, str(Path(__file__).parent / "dashboard.js"), False
        ),
    ])
    frontend.add_extra_js_url(hass, f"{MODULE_URL}?managed=1&v=1.3.1")
    websocket_api.async_register_command(hass, list_backgrounds)
    websocket_api.async_register_command(hass, dashboard_settings)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


@websocket_api.websocket_command({
    vol.Required("type"): "fonds_aleatoires/settings",
    vol.Required("dashboard"): str,
})
@callback
def dashboard_settings(hass, connection, msg):
    dashboard = msg["dashboard"]
    panel = hass.data.get(frontend.DATA_PANELS, {}).get(dashboard)
    if panel is None or (panel.require_admin and not connection.user.is_admin):
        connection.send_result(msg["id"], None)
        return
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is not ConfigEntryState.LOADED or entry.data.get("dashboard") != dashboard:
            continue
        settings = entry.data | entry.options
        if settings.get("enabled", True):
            connection.send_result(msg["id"], {
                "folder": settings["folder"],
                "interval": settings["interval"],
            })
            return
    connection.send_result(msg["id"], None)


@websocket_api.websocket_command({
    vol.Required("type"): "fonds_aleatoires/list",
    vol.Exclusive("collection", "source"): vol.Match(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$"),
    vol.Exclusive("folder", "source"): str,
})
@websocket_api.async_response
async def list_backgrounds(hass, connection, msg):
    folder = msg.get("folder")
    if "collection" in msg:
        folder = f"fonds-aleatoires/{msg['collection']}"
    if not folder or len(folder) > 240 or not FOLDER_PATTERN.fullmatch(folder):
        connection.send_error(msg["id"], "invalid_folder", "Dossier invalide")
        return
    try:
        items = await hass.async_add_executor_job(
            scan_folder, Path(hass.config.path("www")), folder
        )
    except OSError:
        connection.send_error(msg["id"], "folder_error", "Dossier inaccessible")
        return
    connection.send_result(msg["id"], items)


def scan_folder(www: Path, relative_folder: str) -> list:
    parts = relative_folder.split("/")
    folder = www
    for part in parts:
        folder = folder / part
        if folder.is_symlink():
            return []
    if not folder.is_dir():
        return []

    url_folder = "/".join(quote(part, safe="") for part in parts)
    items = []
    for path in sorted(folder.iterdir()):
        suffix = path.suffix.lower()
        if path.name.startswith(".") or suffix not in IMAGES | VIDEOS:
            continue
        if not path.is_symlink() and path.is_file():
            items.append({
                "url": f"/local/{url_folder}/{quote(path.name, safe='')}",
                "video": suffix in VIDEOS,
            })
    return items
