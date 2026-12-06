# Random Backgrounds for Home Assistant

[Français](README.fr.md)

Enable rotating backgrounds for selected dashboards. Each dashboard keeps its
current background across tabs, with a floating button for manual changes.
Each browser draws independently. Newly added files join the next draw.

## Install or update

1. Copy the entire `custom_components/fonds_aleatoires` folder next to the
   other Home Assistant custom integrations, including `dashboard.js` and
   `translations`.
2. If upgrading, remove the old `/local/fonds-aleatoires-card.js` resource
   from **Settings → Dashboards → Resources**, and remove any old test card.
   An existing `fonds_aleatoires:` YAML entry can stay.
3. Restart Home Assistant and refresh the browser.
4. Open **Settings → Devices & services → Add integration → Fonds aléatoires**.
   Choose a dashboard and enter your media folder relative to `www`, for
   example `Pictures/backgrounds`. Set the interval, or use 0 for manual
   changes after the initial draw. Open the dashboard to try the button.

Use **Configure** to edit each dashboard's options. Add another integration
entry to enable a different dashboard. For a first test, choose a dashboard
without Animated Background enabled.

JPG, PNG, WebP, AVIF, GIF, MP4 and WebM files can be used, subject to browser
support. Put at least two files directly in the folder to test rotation.
