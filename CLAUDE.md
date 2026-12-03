# Luma Web

Version web de Luma, une application qui commande un panneau de LED par Bluetooth.
Elle doit reprendre le design du Figma et des applications existantes. S'ils diffèrent, le visuel de l'application iOS l'emporte.
Interface en français, tutoiement, sans compte.

État au 3 décembre 2026 : base, aperçu, écrans et Bluetooth développés. Connexion, affichage, couleurs et coupures vérifiés sur le vrai panneau. Activités vérifiées sur le vrai panneau. Site en ligne : connexion vérifiée sur PC et Android.

## Le projet

On écrit un message (ou on choisit une icône, ou on dessine), on regarde l'aperçu, puis on l'envoie au panneau.

| Dossier voisin | Rôle | Dépôt GitHub |
|---|---|---|
| `../luma-arduino` | Programme de la carte ESP32-C3, plus un simulateur OBD en Python | JeremDevX/luma-arduino |
| `../luma-ios` | Application iPhone en SwiftUI | JeremDevX/luma-ios |
| `../luma_flutter` (avec un `_`) | Application Flutter pour Android et iOS, avec une version web | EnzoMarion/luma_flutter |

Le panneau : 32 colonnes × 8 lignes, 256 LED RGB WS2812B. Les dessins et le mode 256 couleurs définissent une couleur par LED. Les messages, icônes et activités utilisent la couleur générale.

Ce site remplace la version web Flutter (https://enzomarion.github.io/luma_flutter/) : pas deux applications distinctes dans un même dépôt.
Son code Bluetooth (`../luma_flutter/web/luma_ble.js`) est un bon exemple à relire.

## Où chercher la vérité

1. Apparence : l'application iOS, puis Figma pour ce qu'elle ne montre pas. Exceptions : police Manrope, Activités en bouton dans Panneau.
2. Fonctions et règles : `../luma-ios/SPEC.md`.
3. Commandes Bluetooth : `../luma-arduino/LumaESP32/LumaESP32.ino`.
4. Exemples de code : `../luma-ios/Luma/PixelRenderer.swift`, `PixelFont.swift`, `Models.swift`, `LumaStore.swift`.

Ne pas suivre `../luma_flutter/PROTOCOLE_BLE.md` : il décrit un ancien protocole.
Ne pas modifier les trois dépôts voisins sans demande explicite.

## Design

Figma : https://www.figma.com/design/GhrvxUS2ZNhR30qS5GcRi5/Projet-LED-IoT?node-id=24-81
(clé du fichier : `GhrvxUS2ZNhR30qS5GcRi5`)

- Page `24:81` : écrans du prototype
- Page `24:82` : design system (guide : `33:89`)

| Écran ou fenêtre | Node Figma |
|---|---|
| Connexion | `32:86` |
| Message | `32:156` |
| Icônes | `32:279` |
| Dessin | `80:509` |
| Réglages | `32:509` |
| Connexion en cours | `32:954` |
| Connexion perdue | `32:1016` |
| Message affiché | `32:1110` |
| Effacer le panneau ? | `32:1117` |
| Déconnecter le panneau ? | `32:1126` |
| Panneau introuvable ? | `32:1135` |
| Effacer le dessin ? | `80:500` |

Couleurs de l'interface :

| Nom | Valeur | Nom | Valeur |
|---|---|---|---|
| bg | `#0E1411` | accent | `#D9FF85` |
| surface | `#18221C` | ink | `#17250C` |
| raised | `#233128` | success | `#A9E2B9` |
| line | `#34463A` | error | `#FF9189` |
| text | `#F0F5ED` | panel | `#1D2C1E` |
| muted | `#A6B7AB` | pixelOff | `#203022` |

Couleurs des LED (valeurs iOS) : Citron `#D9FF85`, Blanc `#F0F5ED`, Ambre `#FFC685`, Corail `#FF7669`, Azur `#82C8FF`, Lavande `#BAACFF`.

- Police : Manrope (fichier dans `../luma_flutter/assets/fonts/`).
- Taille / hauteur de ligne : Display 40/46, Title 28/34, Heading 16/23, Body 13/20, Caption 11/17, Micro 10/15.
- Espacements : 4, 8, 12, 16, 24, 32 px. Marges mobiles : 24 px.
- Champs et boutons : 52 px de haut. Zones tactiles : au moins 44 px.
- Transitions : 180 ms. Respecter la réduction des animations.
- Une action principale par écran. La couleur ne suffit jamais à montrer une sélection.
- L'aperçu change tout de suite ; le panneau change seulement après un clic sur Afficher ou Appliquer.
- SVG exportés du Figma : `../luma-ios/Luma/Assets.xcassets/Figma*.imageset/`.

### Différences connues

| Sujet | Figma | Applications |
|---|---|---|
| Police | Manrope | iOS : police Apple ; Flutter : Manrope |
| Onglets | Message, Icônes, Panneau | iOS ajoute Activités ; Flutter ouvre Activités depuis Panneau |
| Activités | Pas d'écran sur la page prototype | Présentes dans les deux ; web : bouton dans Panneau |
| Défilement | Auto, Fixe, Toujours | iOS ajoute Apparition |
| Dessin | Une grille 8 × 8 | iOS : quatre grilles 8 × 8, soit 32 × 8 |
| Confirmation d'envoi | « Message affiché » | iOS : « Commande transmise », car le panneau ne confirme pas l'affichage |
| Couleurs et textes | Palette ci-dessus | Flutter a des valeurs différentes et vouvoie par endroits |
| Grand écran | Aucun écran d'ordinateur | Aucun modèle ; web : mise en page responsive |

Le guide du design system parle encore de 38 × 9, de 64 × 8 et de deux panneaux. C'est périmé : utiliser 32 × 8.

## Fonctions

- Message : 60 caractères maximum, glyphes 5 × 7, mis en majuscules à l'envoi.
- Caractères : A-Z, 0-9, espace, `! ? . , : ' - + / ( ) = _`, É È Ê À Ç Ù Ô Ï. Les autres bloquent l'envoi.
- Défilement : Auto (au-delà de 5 caractères), Fixe, Toujours, Apparition (mot par mot).
- Vitesses : 100, 50 ou 20 ms par colonne. En Apparition : 4, 3 ou 2,4 s par écran.
- Six icônes 8 × 8, dessin personnel, six couleurs et un choix RGB libre (0 à 255 par canal, web seulement), luminosité de 0 à 100 %.
- Dessins RGB avec couleur par LED et gomme. La couleur de chaque pixel est conservée dans le brouillon et les favoris. Le mode 256 couleurs affiche une image fixe de 256 LED allumées avec des valeurs RGB distinctes.
- Favoris : 20 messages et 20 dessins maximum.
- Valeurs de départ : MERCI, Citron, Sourire, 40 %, Auto, Normale, allumé ; favoris MERCI, BONJOUR, À BIENTÔT.
- Sauvegarde locale. Une coupure Bluetooth garde le brouillon.
- Activités : horloge, chronomètre, minuteur, Pomodoro, animations, deux messages programmés, météo de Grenoble (Open-Meteo), visualiseur audio, transcription vocale, compte-tours OBD simulé.

## Bluetooth

- Service : `7a2f0008-cb86-4b6d-8f78-38d24b9e1940`
- Caractéristique d'écriture : `7a2f0002-cb86-4b6d-8f78-38d24b9e1940`
- Caractéristique d’écriture RGB : `7a2f0022-cb86-4b6d-8f78-38d24b9e1940`. Requise pour les dessins et le mode 256 couleurs.
- Nom de l'appareil : `Luma ESP32-C3`
- Ancien panneau rouge MAX7219 (service `7a2f0007-…`) : non géré.

Paquets de 20 octets maximum. Les nombres sur plusieurs octets commencent par l'octet de poids faible.

| Octets | Effet |
|---|---|
| `0A lum r g b` | Luminosité (0-100) et couleur |
| `20` + 16 octets, puis `21` + 16 octets | Image fixe : lignes 0-3, puis 4-7 |
| `22 position(2)` + 1 à 17 octets | Fragment RGB sur la caractéristique RGB. Position en octets, 768 octets au total, de gauche à droite et de haut en bas. Le panneau affiche l’image après le dernier fragment. |
| `30 taille(2) intervalle` | Début d'un texte, 960 colonnes maximum |
| `31 position(2)` + 1 à 17 colonnes | Suite du texte, dans l'ordre |
| `32` | Fin du texte, lance l'affichage |
| `46 0/1` | Apparition progressive du prochain contenu |
| `47 n` | Nombre d'écrans du mode Apparition (0-30) |
| `40 mode secondes(4)` | 1 horloge, 2 chrono, 3 minuteur, 4 Pomodoro, 5 cœur, 6 étoiles, 7 pluie, 8 flèche, 9 surprise |
| `41 heure(4)` | Synchronise l'heure locale (calcul dans `LumaStore.swift`) |
| `42 action` | 0 pause, 1 reprise, 2 remise à zéro |
| `44 index heure minute texte` | Message programmé : index 0-1, 16 caractères ASCII (A-Z, 0-9, espace, `:`, `/`) |
| `51 0/1` puis `50` + 16 octets | Visualiseur audio : 32 niveaux de 0 à 8 |
| `61 0/1` puis `60 régime(2) max(2)` | Compte-tours |

Envoyer les commandes une par une, sans les mélanger.

## Limites du web

- Web Bluetooth demande HTTPS (ou localhost), un clic de l'utilisateur et un navigateur compatible : Chrome Android, Chrome ou Edge sur ordinateur. Sur iPhone et iPad, aucun navigateur habituel ne convient, même Chrome.
- Un navigateur ne peut pas ouvrir la connexion TCP du simulateur OBD (port 35000). Le compte-tours utilise donc un curseur dans la page.
- La reconnaissance vocale peut passer par un serveur du navigateur : ne pas promettre un traitement local.

## Technos validées

| Besoin | Choix |
|---|---|
| Langage et construction | TypeScript + Vite, sans React |
| Style | SCSS, couleurs Figma en variables |
| Aperçu LED | Canvas |
| État | Un module TypeScript simple, sauvegardé dans localStorage |
| Panneau | Web Bluetooth, dans son propre fichier |
| Tests | Vitest et Playwright |
| Publication | GitHub Pages |

Pas de Flutter : Flutter web dessine sa propre interface et n'utilise pas de SCSS.

## Règles de code

- Code simple et fonctionnel : la solution la plus directe qui marche.
- Pas d'over-engineering : pas d'abstraction, d'option ou de dépendance sans besoin actuel.
- Lisible et compréhensible par un dev : noms clairs, petites fonctions, un rôle par fichier.
- Un commentaire explique pourquoi, seulement si le code ne suffit pas.
- Ranger chaque fichier dans le dossier de son rôle (voir README). Seul `main.ts` reste à la racine de `src` ; les tests vont dans `tests`.
- Noms de fichiers en anglais : camelCase pour le code, kebab-case pour les icônes.
- Une fonction fait une seule chose. Séparer un rangement et une nouvelle fonction dans deux commits.

## Règles de travail

- Lire le node Figma avant de coder un écran, puis comparer les captures.
- Pour le rendu et les paquets, réutiliser les cas de `../luma-ios/LumaTests`.
- Toujours distinguer : développé, testé en simulation, testé sur le vrai panneau.
- `main` est protégée : passer par une branche et une PR, avec un message et une description courts.
- Une écriture Bluetooth réussie ne prouve pas que les LED sont allumées.

## Décisions (3 décembre 2026)

- Le site remplace la version web Flutter.
- Si Figma et l'application diffèrent, garder le visuel de l'application. Si iOS et Flutter diffèrent, suivre iOS.
- Police Manrope.
- Site responsive : téléphone, tablette et ordinateur.
- Activités : bouton dans Panneau.
- Pas d'ancien panneau rouge.
- TypeScript + Vite + SCSS, sans React ni Flutter.
