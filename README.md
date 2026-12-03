# Luma Web

Site pour commander un panneau LED Luma (32 × 8) en Bluetooth, depuis le navigateur.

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
- [ ] Écrans Message, Icônes, Dessin et Panneau
- [ ] Connexion Bluetooth
- [ ] Activités
- [ ] Publication

Seul le bouton pause de l’aperçu est actif pour l’instant.

## Technos

TypeScript, Vite et SCSS.

## Organisation

| Chemin | Contenu |
|---|---|
| `index.html` | Page d'accueil |
| `src/main.ts` | Point de départ du code |
| `src/draft.ts` | Contenu et réglages de départ |
| `src/pixelFont.ts` | Dessin des caractères |
| `src/pixelRenderer.ts` | Calcul des LED à allumer |
| `src/preview.ts` | Aperçu animé |
| `src/styles/` | Styles SCSS |
| `src/assets/` | Police et icônes |
| `CLAUDE.md` | Design, règles et protocole Bluetooth |

## Navigateurs prévus

Chrome sur Android, Chrome ou Edge sur ordinateur. Safari sur iPhone ne permet pas le Bluetooth web.

## Liens

- [Maquette Figma](https://www.figma.com/design/GhrvxUS2ZNhR30qS5GcRi5/Projet-LED-IoT?node-id=24-81)
- [Application iOS](https://github.com/JeremDevX/luma-ios)
- [Application Flutter](https://github.com/EnzoMarion/luma_flutter)
- [Programme Arduino](https://github.com/JeremDevX/luma-arduino)
