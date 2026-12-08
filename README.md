# ScriptCoach

Automated browser-based screenwriting studio built for film students and classrooms.

**Live App:** https://bobbysteel33.github.io/script-coach/

## Features

- **Smart Hollywood Auto-Formatting**: Scene Headings (`INT.`/`EXT.`), Action, Character, Parenthetical, Dialogue, Transition, Shot, and Centered blocks.
- **Automatic Return Flow**: Pressing **Return/Enter** flows automatically through **Action -> Character (ALL CAPS) -> Parenthetical -> Dialogue -> Action** (repeating). Press Return on an empty line to skip any step cleanly.
- **Instant Shortcuts**: Use the numbered buttons (`1`–`8`) at the bottom, or press **`Ctrl + 1–8`** / **`Option + 1–8`** (Mac) or **`Tab`** to switch elements anytime.
- **Classroom Navigator**: Live Scene outline (with eighths & reordering), Cast index with table-read highlighting, Locations list, runtime/page stats, and inline Teacher/Peer Notes.
- **Templates & Turn-In Export**: Built-in starter templates (Blank Screenplay, Two-Character Dialogue Scene, 3-Act Short Film Outline, 30-Second Commercial/PSA), print-ready **PDF** export, plus **Fountain (`.fountain`)**, **Final Draft (`.fdx`)**, and **JSON** import/export.
- **Zero Login, Offline-Ready**: Auto-saves directly in the student's browser.

## Development

```bash
npm install
npm run dev
```

### Build & Update GitHub Pages

```bash
npm run build:pages
```
