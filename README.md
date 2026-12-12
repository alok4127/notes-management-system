# Margin — personal notebook

A polished, focused notes workspace built with React, Express, and MongoDB.
Margin combines the simplicity of a personal notebook with fast search, tags,
a distraction-free writing space, and a responsive layout.

[Try the interactive browser demo](https://alokramtekeportfolio.vercel.app/demos/margin/) · [Portfolio](https://alokramtekeportfolio.vercel.app/)

![Margin notebook in light appearance](docs/margin-light.png)

## Features

- Create, edit, delete, and export plain-text notes.
- Search the title, body, and tags instantly; sort by date or title.
- Pin important notes, archive finished notes, and restore them later.
- Organize notes with up to eight tags and browse by tag.
- Choose light or dark appearance; preference is saved in the browser.
- Keyboard shortcuts, confirmation before discarding unsaved edits, and word/character counts.
- Responsive desktop and mobile layouts; accessible controls and clear loading/error states.
- Express REST API with request validation, useful status codes, and persistent storage.
- Existing text-only MongoDB notes remain compatible with the new schema.

## Quick start

**Requirements:** Node.js 20.19+ or 22.12+ (Node 24 tested) and npm.

From this folder:

```sh
npm run setup
npm run build
npm run demo
```

Open http://localhost:5000 (or the configured PORT). On Windows, double-click demo.bat to build and launch the demo on port 5050.
Demo mode creates a separate sample notebook in `backend/.data/demo.json`.
It never uses the configured MongoDB connection.

### Public browser demo

Run `npm run build:demo` to generate the static preview in `frontend/dist-demo`. The preview stores sample notes and visitor edits only in that browser, with no API or MongoDB connection; Reset demo restores the samples. The full application still uses the Express API.

### Use your own notes

The server loads `backend/.env` if present. If MONGO_URI is configured,
normal startup uses MongoDB and retains existing text-only notes. If no
MONGO_URI is configured, normal startup uses a persistent local JSON file.
See `backend/.env.example` for the configuration options.

```sh
npm start
```

To explicitly choose local storage, set NOTES_STORAGE=local. Local and demo
storage are separate files. Both are excluded from Git.

### Development

Start the API from its backend folder with `npm start`, then start the
Vite frontend with `npm run dev` from the frontend folder. The development
proxy expects the API on port 5000. For a different external API, configure
VITE_API_URL in the frontend (including /api) and CLIENT_ORIGIN on the backend.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl/Cmd + K | Focus search |
| Ctrl/Cmd + S | Save current note |
| Ctrl/Cmd + Alt + N | New draft |

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | /api/health | Server and storage status |
| GET | /api/notes | List all notes |
| POST | /api/notes | Create a note |
| PUT | /api/notes/:id | Edit fields, pin, or archive |
| DELETE | /api/notes/:id | Permanently delete a note |

The note model has title, text, tags, pinned, archived, and timestamps.
The application validates note sizes and types, and MongoDB provides durable
database persistence. The local JSON store is intended for single-process use.

## Verification

```sh
npm test
npm run lint
npm run build
```

Backend integration tests cover CRUD, legacy note compatibility, validation,
metadata, concurrent writes, local persistence, and demo seed isolation.
The frontend build and ESLint checks run independently.

## Design

![Margin notebook in dark appearance](docs/margin-dark.png)

Margin uses an editorial paper-and-ink palette, a dedicated note list, and a
responsive writing area. Native browser controls keep the interface lightweight.

**Scope:** Margin is intentionally a single-user personal application, bound
to localhost by default. Authentication and authorization are not implemented;
do not expose it to the public internet without adding appropriate safeguards.
