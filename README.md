# Luma Web

Site pour commander un panneau LED Luma (32 × 8) en Bluetooth, depuis le navigateur.

Site : https://melissafrncjrg.github.io/luma-web/ (mise à jour à chaque fusion dans `main`).

## Lancer le site

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

```sh
npm install
npm run dev
```

Ouvrir ensuite l'adresse affichée dans le terminal.

Pour construire la version finale : `npm run build`.

Pour lancer les tests : `npm test`.

## Avancement

- [x] Base du projet : couleurs, police, boutons, page d'accueil
- [x] Aperçu des LED
- [x] Écrans Message, Icônes, Dessin et Panneau
- [x] Connexion Bluetooth et choix de couleur RGB
- [x] Activités
- [x] Publication

Dans **Icônes**, **Créer un dessin** ouvre l’éditeur où chaque LED garde sa couleur. **256 couleurs** sélectionne une image fixe qui allume les 256 LED avec une couleur par LED. Ces affichages nécessitent le firmware ESP32 avec la caractéristique Bluetooth RGB.

## Technos

TypeScript, Vite et SCSS.

## Organisation

| Chemin | Contenu |
|---|---|
| `index.html` | Tous les écrans |
| `src/main.ts` | Point de départ du code |
| `src/screens/` | Comportement de chaque écran |
| `src/activities/` | Micro, transcription, météo, compte-tours… |
| `src/components/` | Éléments partagés : couleurs, fenêtres, navigation |
| `src/display/` | Police, rendu des LED et aperçu |
| `src/bluetooth/` | Connexion, commandes et actions du panneau |
| `src/state/` | Données, réglages et sauvegarde |
| `src/utils/` | Petites fonctions communes |
| `src/styles/` | Styles SCSS |
| `src/assets/` | Police et icônes |
| `tests/` | Tests |
| `CLAUDE.md` | Design, règles et protocole Bluetooth |

## Navigateurs prévus

Chrome sur Android, Chrome ou Edge sur ordinateur. Sur iPhone et iPad, le Bluetooth web ne marche pas, même avec Chrome : utiliser l'app Luma iOS.

## Liens

- [Maquette Figma](https://www.figma.com/design/GhrvxUS2ZNhR30qS5GcRi5/Projet-LED-IoT?node-id=24-81)
- [Application iOS](https://github.com/JeremDevX/luma-ios)
- [Application Flutter](https://github.com/EnzoMarion/luma_flutter)
- [Programme Arduino](https://github.com/JeremDevX/luma-arduino)
