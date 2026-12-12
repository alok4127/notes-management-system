# Notes Management System

A React editor backed by an Express API and MongoDB. Create, edit and delete notes from one screen.

[View the editor](https://alokramtekeportfolio.vercel.app/assets/demos/notes.webp) · [Watch draft entry](https://alokramtekeportfolio.vercel.app/assets/demos/notes.webm)

The recording covers typing a draft. To test persistence, start both services and reload the page after saving.

## Run locally

Use Node.js 22.12+ and an empty development database. In `backend/.env`, set `MONGO_URI` to your MongoDB connection string. Keep that file out of version control.

Start the API in one terminal:

```sh
cd backend
npm ci
node server.js
```

From the project root in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. The editor expects the API at `http://localhost:5000/api/notes`. Use the app locally with sample notes because it has no sign-in.

## Follow a note

[React editor](frontend/src/App.jsx) → [Express routes](backend/routes/notes.js) → [MongoDB model](backend/models/Note.js)
