# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions datées.

## [1.1.0] — 2026-12-24

### Ajouté

- **La démonstration fonctionne sans IA ni compte** grâce à un moteur de règles (`13-regles-locales.js`) :
  - *Capture* : une note libre devient contacts, prospects, faits avec leur statut et tâches datées, à valider.
  - *Examen* : questions tirées mot pour mot des sources collées, avec l'article et la citation.
  - *Copilote* : trame remplie avec ce qui est connu et ce qui manque ; recherche de passages dans les sources.
  - *Brief du jour* calculé depuis les fiches.
  - *Banc d'essai* : une réponse de référence, écrite à la main, pour chaque cas piège.
- Règlement fictif dans les exemples, pour essayer l'examen tout de suite.
- Tests du moteur, dont 200 questions d'examen contrôlées une par une. README en anglais.
- Contrôle d'accessibilité WCAG 2 A et AA (axe-core) après chaque geste des parcours de test.

### Corrigé

- L'export des données ne fonctionnait pas dans la démonstration.
- Contraste des étiquettes jaunes et noms accessibles des champs de recherche, de filtre et de date.

## [1.0.0] — 2026-11-25

### Ajouté

- Sources découpées en modules (`src/js`, `src/styles`) et build vers un fichier unique `dist/agent-copilot.html`.
- Polices embarquées (Barlow Condensed, IBM Plex Sans, IBM Plex Mono) : plus aucune requête réseau.
- Tests d'intégrité (node:test) et parcours de bout en bout bureau et mobile (Playwright), CI GitHub Actions.
- Publication de la démonstration sur GitHub Pages.
- Documentation : architecture (stockage, contexte, évaluation), captures, sécurité, contribution.

### Modifié

- En-tête HTML complet (langue, description, couleur de thème, icône).
- Messages du mode démonstration reformulés.
