# Random Backgrounds for Home Assistant

[Français](README.fr.md)

Enable rotating backgrounds for selected dashboards. Each dashboard keeps its
current background across tabs, with a floating button for manual changes.
Each browser draws independently. Newly added files join the next draw.

## Installation

Requires Home Assistant 2026.12.0 or later.

### Method 1 — Marketplace

[![Open in Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=AquarionTaiga&repository=Random_Backgrounds&category=integration)

Use the badge to open the repository, confirm adding it if prompted, then click **Install**.

You can also open **Settings → Marketplace → Add from link**, paste `https://github.com/AquarionTaiga/Random_Backgrounds`, and choose **Integration** if prompted. Open the repository and click **Install**. Both routes require a public GitHub repository.

### Method 2 — Manual installation

Use **Code → Download ZIP** or your local checkout. Copy the full `custom_components/fonds_aleatoires` directory to `<config>/custom_components/`. Keep its JavaScript, translations, and icon inside that folder.

### Configuration

1. If upgrading, remove the old `/local/fonds-aleatoires-card.js` resource
   from **Settings → Dashboards → Resources**, and remove any old test card.
   An existing `fonds_aleatoires:` YAML entry can stay.
2. Restart Home Assistant and refresh the browser.
3. Open **Settings → Devices & services → Add integration → Fonds aléatoires**.
   Choose a dashboard and enter your media folder relative to `www`, for
   example `Pictures/backgrounds`. Set the interval, or use 0 for manual
   changes after the initial draw. Open the dashboard to try the button.

Use **Configure** to edit each dashboard's options. Add another integration
entry to enable a different dashboard. For a first test, choose a dashboard
without Animated Background enabled.

JPG, PNG, WebP, AVIF, GIF, MP4 and WebM files can be used, subject to browser
support. Put at least two files directly in the folder to test rotation.
