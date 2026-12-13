# SMEG – Projektseite

One-Pager des Forschungsprojekts **SMEG – Social Media for Eudaimonic Growth** (Hochschule Heilbronn).
Statisches HTML/CSS/JS ohne Build und ohne externe Anfragen; Deployment über GitHub Pages (`.github/workflows/pages.yml`) bei jedem Push auf `main`.

## Pflege

| Was | Wo |
|---|---|
| Inhalte | `index.html` |
| Link zur Befragung | `index.html`, Element mit `data-studienlink` (Kommentar `STUDIENLINK`) |
| Projektphasen | `index.html`, `.tl-phase` mit `data-from` / `data-to`; Spaltenbreiten in `style.css` (`.tl-phases`) und `main.js` (`weights`) |
| Farben, Typo | `assets/css/style.css`, Abschnitt `:root` |
| Titelbild | `assets/img/smeg-titelbild-1280.*` und `-2048.*`, KI-generiert mit fal.ai gpt-image-2 (2026-12-13), Kennzeichnung „KI-generiertes Bild“ im Bild unten rechts; Prompt und Rohbild in `20_forschung/smeg/09_website/titelbild/` |
| Teambild | `assets/img/smeg-team.*` im Abschnitt Team, aus `Teambild.png` (1280 × 720); das eingebrannte Logo oben rechts ist mit Baumkrone aus demselben Foto überdeckt |

Der Projektstand (Monat, aktuelle Phase, Heute-Marker) berechnet sich im Browser aus dem Datum.

## Gestaltung

- Farben der HHN (hs-heilbronn.de): Blau `#354E91`, Gelb `#F8CC1C`, Petrol `#037484`
- Schrift Rubik (OFL, lokal in `assets/fonts/`)
- Vokabular von manuelkern.com: Display-Skala, Eyebrows, Motion-Tokens, Masken-Reveals
- Gestaltung nach hs-heilbronn.de (flache Flächen, Glas nur am Statuschip im Hero), Fallbacks für `prefers-reduced-transparency`, `prefers-contrast` und `prefers-reduced-motion`

## Lokal ansehen

```bash
python3 -m http.server 4321
```
