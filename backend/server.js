const path = require("node:path");
try { process.loadEnvFile(path.join(__dirname, ".env")); } catch (error) { if (error.code !== "ENOENT") throw error; }
const express = require("express");
const cors = require("cors");
const { createNotesRouter, InputError } = require("./routes/notes");
const { createFileStore } = require("./storage/file");

function createApp(store, mode = "local") {
  const app = express();
  app.disable("x-powered-by");
  const origin = process.env.CLIENT_ORIGIN;
  if (origin) app.use(cors({ origin }));
  app.use(express.json({ limit: "128kb" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok", mode }));
  app.use("/api/notes", createNotesRouter(store));
  app.use("/api", (_req, res) => res.status(404).json({ error: "Endpoint not found." }));
  const dist = path.join(__dirname, "../frontend/dist");
  app.use(express.static(dist));
  app.get("/", (_req, res) => res.type("text").send("Margin Notes API. Run the frontend or build it for this server."));
  app.use((err, _req, res, _next) => {
    if (err instanceof InputError || err.name === "ValidationError") return res.status(400).json({ error: err.message });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "Note is too large." });
    if (err instanceof SyntaxError && err.status === 400) return res.status(400).json({ error: "Invalid JSON." });
    console.error("Request failed:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });
  return app;
}

async function main() {
  const mode = process.argv.includes("--demo") ? "demo" : process.env.NOTES_STORAGE || (process.env.MONGO_URI ? "mongo" : "local");
  let store;
  if (mode === "mongo") {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required for MongoDB mode.");
    store = await require("./storage/mongo").createMongoStore(process.env.MONGO_URI);
  } else if (mode === "local" || mode === "demo") {
    const filename = process.env.NOTES_FILE || path.join(__dirname, ".data", mode + ".json");
    store = await createFileStore(filename, { seed: mode === "demo" });
  } else throw new Error("NOTES_STORAGE must be mongo, local, or demo.");
  const port = Number(process.env.PORT || 5000);
  createApp(store, mode).listen(port, process.env.HOST || "127.0.0.1", () => console.log("Margin Notes (" + mode + ") at http://localhost:" + port));
}

if (require.main === module) main().catch(err => { console.error("Could not start Margin Notes:", err.message); process.exitCode = 1; });
module.exports = { createApp };
