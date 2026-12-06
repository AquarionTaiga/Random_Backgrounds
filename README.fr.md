# Fonds aléatoires pour Home Assistant

[English](README.md)

Cette carte change le fond de la vue sans recharger la page. Chaque navigateur
effectue ses propres tirages. Le bouton **Changer le fond** évite le fond courant
quand le dossier contient au moins deux fichiers. **Pause** arrête la rotation
automatique sur ton écran et le bouton de changement reste disponible.

## Installation

1. Fusionne les dossiers `custom_components` et `www` de l’archive avec ceux de
   Home Assistant, à côté de `configuration.yaml`.
2. Ajoute cette ligne à la racine de `configuration.yaml`, vérifie la
   configuration et redémarre Home Assistant.

   ```yaml
   fonds_aleatoires:
   ```

3. Dans **Paramètres → Tableaux de bord → Ressources**, ajoute
   `/local/fonds-aleatoires-card.js?v=1.0.0` en tant que **module JavaScript**.
4. Dépose tes images dans `www/fonds-aleatoires/salon/` (crée les dossiers).
   Utilise uniquement des médias que tu souhaites servir via `/local/`.
5. Dans la vue de ton choix, ajoute une carte **Manuelle** avec ce YAML.

   ```yaml
   type: custom:fonds-aleatoires-card
   collection: salon
   interval_minutes: 15
   ```

Ajoute une seule carte par vue. Si cette vue utilise déjà Animated Background,
désactive son fond pour cette vue pour éviter que les deux extensions se
superposent. Tu peux conserver Animated Background ailleurs.

## Ajouter des fonds

Dépose ou retire des fichiers dans le dossier. La carte relit le dossier à
chaque tirage automatique ou manuel. Tu n’as pas à modifier le YAML ou
redémarrer quand tu changes son contenu.

Tu peux créer d’autres dossiers comme `chambre` et renseigner leur nom avec
`collection` sur les vues de ton choix. Utilise des lettres ASCII, des chiffres,
des tirets ou des underscores dans le nom du dossier. Les fichiers doivent
être directement dans le dossier, et peuvent contenir des espaces ou accents.

Formats pris en charge selon le navigateur : JPG, PNG, WebP, AVIF, GIF, MP4, WebM.
Les vidéos sont muettes et en boucle. Utilise `interval_minutes: 0` pour garder
le tirage initial et le bouton manuel.

Cette version utilise le composant de fond de Lovelace pour afficher les médias
derrière les cartes. Elle demande une vérification sur ton instance avant de
désactiver définitivement l’ancien fond.
