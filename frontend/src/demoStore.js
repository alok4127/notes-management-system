const STORAGE_KEY = 'margin-portfolio-demo-v1'

function seedNotes() {
  const examples = [
    ['Building something worth sharing', 'Good projects start with a clear problem, not a long feature list.\n\n01. Define the user and the problem.\n02. Make the simplest version work beautifully.\n03. Document the decisions, tradeoffs, and results.\n\nPolish is a feature, too.', ['Projects', 'Ideas'], true],
    ['A few things to remember', 'Take a step back before starting something new.\n\n- Finish what is already in progress\n- Keep a small list of priorities\n- Make time for learning', ['Personal'], true],
    ['Data structures revision', 'Arrays, linked lists, stacks and queues.\n\nReview time complexity, practice tracing operations and explain each data structure in your own words.', ['Study'], false],
    ['Weekend reading list', 'Read one chapter of a good technical book. Save the useful ideas and write a short summary.', ['Personal', 'Learning'], false],
    ['Interface details', 'Consistent spacing. Useful empty states. Thoughtful interactions.\n\nA clean experience is more than a beautiful screenshot.', ['Design', 'Ideas'], false],
    ['Project retrospective', 'What went well? What would I do differently?\n\nDocument the lessons before moving on to the next project.', ['Projects'], false],
  ]
  return examples.map(([title, text, tags, pinned], index) => ({
    _id: crypto.randomUUID(), title, text, tags, pinned, archived: false,
    createdAt: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - index * 86400000).toISOString(),
  }))
}

function persist(notes) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)) }
  catch { throw new Error('Browser storage is unavailable or full. Try a different browser.') }
}

function read() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null) {
      const notes = JSON.parse(saved)
      if (Array.isArray(notes)) return notes
    }
  } catch { throw new Error('Browser storage is unavailable. Enable local storage to try the demo.') }
  const notes = seedNotes()
  persist(notes)
  return notes
}

export function resetDemo() {
  persist(seedNotes())
}

export async function demoRequest(path, options = {}) {
  if (path === '/health') return { status: 'ok', mode: 'browser-demo' }
  const notes = read()
  const method = options.method || 'GET'
  if (path === '/notes' && method === 'GET') return notes
  if (path === '/notes' && method === 'POST') {
    const fields = JSON.parse(options.body)
    validate(fields)
    const now = new Date().toISOString()
    const note = { ...fields, _id: crypto.randomUUID(), createdAt: now, updatedAt: now }
    persist([note, ...notes])
    return note
  }
  const id = path.startsWith('/notes/') ? path.slice(7) : null
  const index = notes.findIndex(note => note._id === id)
  if (index === -1) throw new Error('Note not found.')
  if (method === 'PUT') {
    const note = { ...notes[index], ...JSON.parse(options.body), updatedAt: new Date().toISOString() }
    validate(note)
    notes[index] = note
    persist(notes)
    return note
  }
  if (method === 'DELETE') {
    notes.splice(index, 1)
    persist(notes)
    return null
  }
  throw new Error('Unsupported demo operation.')
}

function validate(note) {
  if (!note.title.trim() && !note.text.trim()) throw new Error('Add a title or some note content.')
  if (note.title.length > 120 || note.text.length > 30000) throw new Error('Note is too long.')
  if (note.tags.length > 8 || note.tags.some(tag => !tag.trim() || tag.length > 24)) throw new Error('Use up to 8 tags, each 1-24 characters.')
}
