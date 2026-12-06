# Random Backgrounds for Home Assistant

[Français](README.fr.md)

Use a folder of images or videos as rotating backgrounds for any Home Assistant
dashboard view. Each browser chooses its own background. The card changes it
without reloading the page.

The **Changer le fond** button picks a different background when the folder has
at least two files. **Pause** stops automatic rotation on that screen while
leaving the manual button available.

## Installation

1. Copy the contents of the project's `custom_components` and `www` folders
   into the corresponding folders next to your Home Assistant
   `configuration.yaml`.
2. Add the following entry at the top level of `configuration.yaml`, validate
   your configuration, and restart Home Assistant.

   ```yaml
   fonds_aleatoires:
   ```

3. Under **Settings → Dashboards → Resources**, register
   `/local/fonds-aleatoires-card.js?v=1.0.0` as a **JavaScript module**.
4. Create `www/fonds-aleatoires/salon/` and put your media files there.
   Use files you intend to serve through Home Assistant's `/local/` URL.
5. Add a **Manual** card to the dashboard view of your choice.

   ```yaml
   type: custom:fonds-aleatoires-card
   collection: salon
   interval_minutes: 15
   ```

Use one card per view. If the view already uses Animated Background, disable
that view's existing animated background to avoid overlapping backgrounds.

## Managing backgrounds

Add or remove files directly in the collection folder. The card rescans the
folder on each automatic or manual draw. Changing the folder contents requires
no YAML edits or Home Assistant restart.

Create separate folders for different views and set `collection` to the folder
name. Folder names accept ASCII letters, numbers, hyphens, and underscores,
and must start with a letter or number. Files must be directly in the folder.
File names may contain spaces and accented characters.

Supported media formats depend on your browser. The card accepts JPG, PNG,
WebP, AVIF, GIF, MP4, and WebM files. Videos are muted and loop. Set
`interval_minutes: 0` to keep the initial random draw and manual button without
automatic rotation.

The card uses Lovelace's view background component to display media behind the
cards. Verify the rendering on your Home Assistant instance before relying on
it as your only background.
