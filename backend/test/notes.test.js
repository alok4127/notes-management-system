const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createApp } = require("../server");
const { createFileStore } = require("../storage/file");

test("CRUD, legacy notes, metadata, validation and persistent storage", async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "margin-test-"));
  const filename = path.join(directory, "notes.json");
  const store = await createFileStore(filename);
  const server = createApp(store, "local").listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await fs.rm(directory, { recursive: true, force: true }); });
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  async function call(url, method = "GET", data) {
    const response = await fetch(base + url, { method, headers: { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
    return { status: response.status, data: response.status === 204 ? null : await response.json() };
  }
  assert.deepEqual((await call("/health")).data, { status: "ok", mode: "local" });
  assert.deepEqual((await call("/notes")).data, []);
  assert.equal((await call("/notes", "POST", { text: "   " })).status, 400);
  assert.equal((await call("/notes", "POST", { text: 42 })).status, 400);
  assert.equal((await call("/notes", "POST", { title: "Example", tags: [""] })).status, 400);
  assert.equal((await call("/notes", "POST", { title: "a".repeat(121) })).status, 400);
  const legacy = await call("/notes", "POST", { text: "Existing style" });
  assert.equal(legacy.status, 201);
  assert.equal(legacy.data.text, "Existing style");
  const created = await call("/notes", "POST", { title: "Plan", text: "Write it down", tags: ["Work", "Work"], pinned: true });
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.tags, ["Work"]);
  assert.ok(created.data.createdAt);
  const id = created.data._id;
  const updated = await call("/notes/" + id, "PUT", { archived: true, title: "Updated" });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.archived, true);
  assert.equal(updated.data.text, "Write it down");
  assert.equal((await call("/notes/" + legacy.data._id, "PUT", { text: "" })).status, 400);
  assert.equal((await call("/notes/missing", "PUT", { title: "X" })).status, 404);
  const reloaded = await createFileStore(filename);
  assert.equal((await reloaded.get(id)).title, "Updated");
  await Promise.all(Array.from({ length: 8 }, (_, i) => call("/notes", "POST", { title: "Concurrent " + i })));
  assert.equal((await call("/notes")).data.length, 10);
  assert.equal((await call("/notes/" + id, "DELETE")).status, 204);
  assert.equal((await call("/notes/" + id, "DELETE")).status, 404);
  assert.equal((await call("/notes")).data.length, 9);
});

test("demo seeds only a new data file", async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "margin-demo-test-"));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const file = path.join(directory, "demo.json");
  const store = await createFileStore(file, { seed: true });
  const list = await store.list();
  assert.equal(list.length, 6);
  await store.remove(list[0]._id);
  assert.equal((await (await createFileStore(file, { seed: true })).list()).length, 5);
});
