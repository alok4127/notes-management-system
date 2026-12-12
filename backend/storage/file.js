const { randomUUID } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

function sampleNotes() {
  const list = [
    ["Building something worth sharing", "Good projects start with a clear problem, not a long feature list.\n\n01. Define the user and the problem.\n02. Make the simplest version work beautifully.\n03. Document the decisions, tradeoffs, and results.\n\nPolish is a feature, too.", ["Projects", "Ideas"], true],
    ["A few things to remember", "Take a step back before starting something new.\n\n - Finish what is already in progress\n - Keep a small list of priorities\n - Make time for learning", ["Personal"], true],
    ["Data structures revision", "Arrays, linked lists, stacks and queues.\n\nReview time complexity, practice tracing operations and explain each data structure in your own words.", ["Study"], false],
    ["Weekend reading list", "Read one chapter of a good technical book. Save the ideas that are useful, and write a short summary.", ["Personal", "Learning"], false],
    ["Interface details", "Consistent spacing. Useful empty states. Thoughtful interactions.\n\nA clean experience is more than a beautiful screenshot.", ["Design", "Ideas"], false],
    ["Project retrospective", "What went well? What would I do differently?\n\nDocument the lessons before moving on to the next project.", ["Projects"], false],
  ];
  const now = Date.now();
  return list.map(([title, text, tags, pinned], i) => ({ _id: randomUUID(), title, text, tags, pinned, archived: false, createdAt: new Date(now - (i + 1) * 86400000).toISOString(), updatedAt: new Date(now - i * 3600000).toISOString() }));
}

async function createFileStore(filename, { seed = false } = {}) {
  await fs.mkdir(path.dirname(filename), { recursive: true });
  let notes;
  try { notes = JSON.parse(await fs.readFile(filename, "utf8")); }
  catch (error) {
    if (error.code !== "ENOENT") throw error;
    notes = seed ? sampleNotes() : [];
    await fs.writeFile(filename, JSON.stringify(notes, null, 2));
  }
  if (!Array.isArray(notes)) throw new Error("Invalid notes data");
  let queue = Promise.resolve();
  function transact(change) {
    const result = queue.then(async () => {
      const next = structuredClone(notes);
      const value = change(next);
      if (value === null) return null;
      const temp = filename + ".tmp";
      await fs.writeFile(temp, JSON.stringify(next, null, 2));
      await fs.rename(temp, filename);
      notes = next;
      return value;
    });
    queue = result.catch(() => {});
    return result;
  }
  return {
    async list() { await queue; return structuredClone(notes); },
    async get(id) { await queue; return structuredClone(notes.find(n => n._id === id) || null); },
    async create(fields) { return transact(next => {
      const now = new Date().toISOString();
      const note = { _id: randomUUID(), ...fields, createdAt: now, updatedAt: now };
      next.push(note); return note;
    }); },
    async update(id, fields) { return transact(next => {
      const note = next.find(n => n._id === id);
      if (!note) return null;
      Object.assign(note, fields, { updatedAt: new Date().toISOString() });
      return note;
    }); },
    async remove(id) { return transact(next => {
      const index = next.findIndex(n => n._id === id);
      if (index < 0) return null;
      return next.splice(index, 1)[0];
    }); },
  };
}

module.exports = { createFileStore };
