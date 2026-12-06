# Fonds aléatoires pour Home Assistant

[English](README.md)

Active la rotation sur les tableaux de bord de ton choix. Chaque tableau
conserve le même fond en cours dans tous ses onglets, avec un bouton flottant
pour le changer. Chaque navigateur effectue ses propres tirages. Les nouveaux
fichiers rejoignent la liste au prochain tirage.

## Installer ou mettre à jour

1. Copie le dossier complet `custom_components/fonds_aleatoires` à côté des
   autres intégrations personnalisées, avec `dashboard.js` et `translations`.
2. Si tu fais une mise à jour, retire l’ancienne ressource
   `/local/fonds-aleatoires-card.js` dans **Paramètres → Tableaux de bord →
   Ressources** et retire l’ancienne carte de test. La ligne
   `fonds_aleatoires:` peut rester dans ton YAML.
3. Redémarre Home Assistant et actualise le navigateur.
4. Ouvre **Paramètres → Appareils et services → Ajouter une intégration →
   Fonds aléatoires**. Choisis ton tableau de bord et saisis le dossier des
   fonds à partir de `www`, par exemple `Pictures/backgrounds`. Règle
   l’intervalle ou indique 0 pour les changements manuels après le premier
   tirage. Ouvre le tableau pour essayer le bouton.

Utilise **Configurer** pour modifier les réglages. Ajoute une autre entrée
de l’intégration pour activer un deuxième tableau. Pour le premier essai,
choisis un tableau de bord sans Animated Background actif.

Formats selon le navigateur : JPG, PNG, WebP, AVIF, GIF, MP4 et WebM. Mets au
moins deux fichiers directement dans le dossier pour tester la rotation.
