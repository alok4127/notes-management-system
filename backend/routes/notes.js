const express = require("express");

class InputError extends Error {}
function fieldsFrom(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new InputError("Provide a note object.");
  const out = {};
  for (const [key, max] of [["title", 120], ["text", 30000]]) {
    if (!partial || Object.hasOwn(body, key)) {
      const value = body[key] ?? "";
      if (typeof value !== "string" || value.length > max) throw new InputError(key + " must be a string of at most " + max + " characters.");
      out[key] = key === "title" ? value.trim() : value;
    }
  }
  if (!partial || Object.hasOwn(body, "tags")) {
    const tags = body.tags ?? [];
    if (!Array.isArray(tags) || tags.length > 8 || tags.some(tag => typeof tag !== "string" || tag.trim().length > 24 || !tag.trim())) throw new InputError("Use up to 8 tags, each 1-24 characters.");
    out.tags = [...new Set(tags.map(tag => tag.trim()))];
  }
  for (const key of ["pinned", "archived"]) {
    if (!partial || Object.hasOwn(body, key)) {
      const value = body[key] ?? false;
      if (typeof value !== "boolean") throw new InputError(key + " must be a boolean.");
      out[key] = value;
    }
  }
  if (!partial && !out.title && !out.text.trim()) throw new InputError("Add a title or some note content.");
  if (partial && !Object.keys(out).length) throw new InputError("No supported fields provided.");
  return out;
}

function createNotesRouter(store) {
  const router = express.Router();
  router.get("/", async (_req, res) => res.json(await store.list()));
  router.post("/", async (req, res) => res.status(201).json(await store.create(fieldsFrom(req.body))));
  router.put("/:id", async (req, res) => {
    const fields = fieldsFrom(req.body, true);
    if ("title" in fields || "text" in fields) {
      const existing = await store.get(req.params.id);
      if (!existing) return res.status(404).json({ error: "Note not found." });
      const merged = { ...existing, ...fields };
      if (!merged.title?.trim() && !merged.text?.trim()) throw new InputError("Add a title or some note content.");
    }
    const note = await store.update(req.params.id, fields);
    if (!note) return res.status(404).json({ error: "Note not found." });
    res.json(note);
  });
  router.delete("/:id", async (req, res) => {
    const removed = await store.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: "Note not found." });
    res.status(204).end();
  });
  return router;
}

module.exports = { createNotesRouter, InputError };
