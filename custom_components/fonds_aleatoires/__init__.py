"""Catalogue local de fonds pour les tableaux de bord."""
from pathlib import Path
import re
from urllib.parse import quote

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.helpers.typing import ConfigType

DIRECTORY = "fonds-aleatoires"
IMAGES = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
VIDEOS = {".mp4", ".webm"}


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    websocket_api.async_register_command(hass, list_backgrounds)
    return True


@websocket_api.websocket_command({
    vol.Required("type"): "fonds_aleatoires/list",
    vol.Required("collection"): vol.Match(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$"),
})
@websocket_api.async_response
async def list_backgrounds(hass, connection, msg):
    try:
        items = await hass.async_add_executor_job(
            scan_collection, Path(hass.config.path("www")), msg["collection"]
        )
    except OSError:
        connection.send_error(msg["id"], "folder_error", "Dossier inaccessible")
        return
    connection.send_result(msg["id"], items)


def scan_collection(www: Path, collection: str) -> list:
    if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", collection) is None:
        raise ValueError("Nom de dossier invalide")

    root = www / DIRECTORY
    folder = root / collection
    if root.is_symlink() or folder.is_symlink() or not folder.is_dir():
        return []

    items = []
    for path in sorted(folder.iterdir()):
        suffix = path.suffix.lower()
        if path.name.startswith(".") or suffix not in IMAGES | VIDEOS:
            continue
        if not path.is_symlink() and path.is_file():
            items.append({
                "url": f"/local/{DIRECTORY}/{collection}/{quote(path.name, safe='')}",
                "video": suffix in VIDEOS,
            })
    return items
