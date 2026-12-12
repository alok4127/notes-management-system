import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { demoRequest, resetDemo } from './demoStore.js'

const API = import.meta.env.VITE_API_URL || '/api'
const BROWSER_DEMO = import.meta.env.VITE_BROWSER_DEMO === 'true'
const EMPTY = { title: '', text: '', tags: [], pinned: false, archived: false }
const paths = {
  book: <><path d="M5 3h12a2 2 0 0 1 2 2v16H5a2 2 0 0 1 0-4h14"/><path d="M5 3a2 2 0 0 0-2 2v14M8 7h7M8 11h5"/></>,
  notes: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  pin: <><path d="m16 3 5 5-4 2-3 6-3-3-5 5m5-5L8 10l6-3 2-4Z"/></>,
  archive: <><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M10 12h4"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  tag: <><path d="M3 4h9l9 9-8 8-10-10V4Z"/><circle cx="8" cy="9" r="1"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  moon: <path d="M20 15a8 8 0 0 1-11-11A9 9 0 1 0 20 15Z"/>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/></>,
  check: <path d="m5 12 4 4 10-10"/>,
  back: <path d="m14 6-6 6 6 6"/>,
  x: <path d="m6 6 12 12M18 6 6 18"/>,
  arrow: <path d="M8 17 17 8M8 8h9v9"/>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></>,
}
function Icon({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
const normalize = note => ({ ...EMPTY, ...note, title: note.title || '', text: note.text || '', tags: note.tags || [] })
const titleOf = note => note.title?.trim() || note.text?.trim().split('\n')[0].slice(0, 70) || 'Untitled note'
const dateOf = date => date ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date)) : 'No date'
const stamp = note => new Date(note.updatedAt || note.createdAt || 0).getTime()
const draftOf = note => ({ title: note.title || '', text: note.text || '', tags: [...(note.tags || [])], pinned: !!note.pinned, archived: !!note.archived })
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
async function request(path, options = {}) {
  if (BROWSER_DEMO) return demoRequest(path, options)
  const res = await fetch(API + path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || 'Request failed (' + res.status + ')')
  }
  return res.status === 204 ? null : res.json()
}

function App() {
  const [notes, setNotes] = useState([])
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState(null)
  const [baseline, setBaseline] = useState(null)
  const [query, setQuery] = useState('')
  const [view, setView] = useState('all')
  const [sort, setSort] = useState('recent')
  const [tagInput, setTagInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [mode, setMode] = useState('')
  const [mobileEditor, setMobileEditor] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('margin-theme') === 'dark' ? 'dark' : 'light')
  const searchRef = useRef(null)
  const titleRef = useRef(null)
  const dirty = !!draft && (!equal(draft, baseline) || !!tagInput.trim())
  const active = notes.filter(n => !n.archived)
  const tags = [...new Set(active.flatMap(n => n.tags))].sort((a, b) => a.localeCompare(b))
  const nav = [
    { id: 'all', label: 'All notes', icon: 'notes', count: active.length },
    { id: 'pinned', label: 'Pinned', icon: 'pin', count: active.filter(n => n.pinned).length },
    { id: 'archive', label: 'Archive', icon: 'archive', count: notes.filter(n => n.archived).length },
  ]
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes.filter(n => (view === 'archive' ? n.archived : !n.archived) &&
      (view !== 'pinned' || n.pinned) && (!view.startsWith('tag:') || n.tags.includes(view.slice(4))) &&
      (!q || [n.title, n.text, ...n.tags].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (sort === 'title' ? titleOf(a).localeCompare(titleOf(b)) : sort === 'oldest' ? stamp(a) - stamp(b) : stamp(b) - stamp(a)))
  }, [notes, query, view, sort])
  const viewTitle = view.startsWith('tag:') ? view.slice(4) : nav.find(n => n.id === view)?.label || 'All notes'
  const current = notes.find(n => n._id === selected)
  const canSave = draft && !!(draft.title.trim() || draft.text.trim()) && dirty && !busy
  const wordCount = draft?.text.trim() ? draft.text.trim().split(/\s+/).length : 0

  useEffect(() => {
    let cancelled = false
    Promise.all([request('/notes'), request('/health')]).then(([data, health]) => {
      if (cancelled) return
      const list = data.map(normalize)
      setNotes(list)
      setMode(health.mode)
      const first = list.filter(n => !n.archived).sort((a,b) => Number(b.pinned)-Number(a.pinned) || stamp(b)-stamp(a))[0]
      if (first) { setSelected(first._id); setDraft(draftOf(first)); setBaseline(draftOf(first)) }
    }).catch(err => { if (!cancelled) setError(err.message + '. Check that the notes server is running.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])
  useEffect(() => { localStorage.setItem('margin-theme', theme) }, [theme])
  useEffect(() => {
    const warn = event => { if (dirty) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    const handle = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (canSave) save() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus() }
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); newNote() }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })

  function allowNavigation() { return !dirty || window.confirm('Discard unsaved changes?') }
  function openNote(note) {
    if (busy || (note._id !== selected && !allowNavigation())) return
    if (note._id !== selected) { setSelected(note._id); setDraft(draftOf(note)); setBaseline(draftOf(note)); setTagInput(''); setNotice(''); setError('') }
    setMobileEditor(true)
  }
  function newNote() {
    if (!mode || busy || !allowNavigation()) return
    setSelected(null); setDraft({ ...EMPTY }); setBaseline({ ...EMPTY }); setTagInput('')
    setView('all'); setQuery(''); setNotice(''); setError(''); setMobileEditor(true)
    setTimeout(() => titleRef.current?.focus(), 0)
  }
  function change(key, value) { setDraft(old => ({ ...old, [key]: value })); setNotice('') }
  function addTag() {
    const value = tagInput.trim()
    if (!value || !draft) return
    if (draft.tags.length >= 8 && !draft.tags.includes(value)) { setError('A note can have up to 8 tags.'); return }
    if (!draft.tags.includes(value)) change('tags', [...draft.tags, value])
    setTagInput(''); setError('')
  }
  async function save() {
    if (!canSave) return
    setBusy(true); setError(''); setNotice('')
    try {
      const pendingTag = tagInput.trim()
      const payload = { ...draft, tags: pendingTag && !draft.tags.includes(pendingTag) ? [...draft.tags, pendingTag] : draft.tags }
      const saved = normalize(await request(selected ? '/notes/' + selected : '/notes', { method: selected ? 'PUT' : 'POST', body: JSON.stringify(payload) }))
      setNotes(prev => selected ? prev.map(n => n._id === selected ? saved : n) : [saved, ...prev])
      setSelected(saved._id); setDraft(draftOf(saved)); setBaseline(draftOf(saved)); setTagInput(''); setNotice('Note saved')
      if (saved.archived && view !== 'archive') setView('archive')
      if (!saved.archived && view === 'archive') setView('all')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  async function removeNote() {
    if (!selected || busy || !window.confirm('Permanently delete this note? This cannot be undone.')) return
    setBusy(true); setError('')
    try {
      await request('/notes/' + selected, { method: 'DELETE' })
      setNotes(prev => prev.filter(n => n._id !== selected)); setSelected(null); setDraft(null); setBaseline(null); setTagInput(''); setMobileEditor(false); setNotice('Note deleted')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function exportNote() {
    if (!draft) return
    const url = URL.createObjectURL(new Blob([titleOf(draft) + '\n\n' + draft.text + (draft.tags.length ? '\n\nTags: ' + draft.tags.join(', ') : '')], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = titleOf(draft).replace(/[^a-z0-9_-]+/gi, '-').slice(0, 80) + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="app" data-theme={theme}>
    <aside className="sidebar">
      <a className="brand" href="/" onClick={e => { e.preventDefault(); setView('all'); setQuery(''); setMobileEditor(false) }}>
        <span className="brand-icon"><Icon name="book" size={23}/></span><span>margin<span className="brand-dot">.</span><small>PERSONAL NOTES</small></span>
      </a>
      <button className="new-button" onClick={newNote} disabled={busy || loading || !mode}><Icon name="plus" size={20}/> New note <span className="new-shortcut">+</span></button>
      <nav aria-label="Note views">
        <div className="nav-heading">WORKSPACE</div>
        {nav.map(item => <button key={item.id} className={'nav-item ' + (view === item.id ? 'active' : '')} onClick={() => { setView(item.id); setMobileEditor(false) }}><Icon name={item.icon}/> <span>{item.label}</span><b>{item.count}</b></button>)}
      </nav>
      <div className="tag-nav"><div className="nav-heading">TAGS <span>{tags.length}</span></div>
        {tags.length ? tags.map((tag, i) => <button key={tag} className={'nav-item tag-link ' + (view === 'tag:' + tag ? 'active' : '')} onClick={() => { setView('tag:' + tag); setMobileEditor(false) }}><span className={'tag-dot tag-color-' + (i % 5)}/><span>{tag}</span></button>) : <p className="muted small">Tags appear as you add them.</p>}
      </div>
      <div className="sidebar-bottom"><div className="status-line"><span className={'status-dot ' + (mode ? '' : 'offline')}/><span>{mode === 'browser-demo' ? 'Browser demo - saved here' : mode === 'demo' ? 'Demo workspace' : mode ? 'Workspace connected' : loading ? 'Connecting...' : 'Server unavailable'}</span></div><button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><Icon name={theme === 'light' ? 'moon' : 'sun'}/>{theme === 'light' ? 'Dark appearance' : 'Light appearance'}</button>{BROWSER_DEMO && <button className="reset-demo" onClick={() => { if (allowNavigation() && window.confirm("Reset the demo to its sample notes?")) { try { resetDemo(); window.location.reload() } catch (err) { setError(err.message) } } }}>Reset demo</button>}<div className="sidebar-credit">Made for the things worth keeping.</div></div>
    </aside>
    <main className={'workspace ' + (mobileEditor ? 'show-editor' : '')}>
      <section className="note-list" aria-label="Notes list">
        <div className="list-header"><div className="eyebrow">YOUR NOTEBOOK</div><div className="list-title"><h1>{viewTitle}</h1><span className="count">{visible.length}</span></div><p>Capture thoughts. Make room for ideas.</p></div>
        <div className="list-tools"><label className="search-box"><Icon name="search"/><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search notes..." aria-label="Search notes"/>{query ? <button title="Clear search" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="x" size={15}/></button> : <kbd>Ctrl K</kbd>}</label>
          <div className="sort-row"><span>{visible.length} {visible.length === 1 ? 'note' : 'notes'}</span><label>Sort <select aria-label="Sort notes" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently edited</option><option value="oldest">Oldest edited</option><option value="title">Title A-Z</option></select></label></div></div>
        <div className="note-items">
          {!mode && !loading && error && <div className="list-connection-error" role="alert">{error}<button className="text-button" onClick={() => window.location.reload()}>Retry connection</button></div>}
          {loading ? <div className="list-empty"><span className="spinner"/> Loading your notes...</div> : visible.length === 0 ? <div className="list-empty"><Icon name={query ? 'search' : 'notes'} size={32}/><strong>{query ? 'No matching notes' : 'Nothing here yet'}</strong><span>{query ? 'Try a different search.' : 'Create a note to get started.'}</span>{!query && mode && <button className="text-button" onClick={newNote}>Create a note <Icon name="arrow" size={14}/></button>}</div> : visible.map(note => <button key={note._id} className={'note-card ' + (selected === note._id ? 'selected' : '')} onClick={() => openNote(note)} aria-pressed={selected === note._id}>
            <div className="card-top"><span>{dateOf(note.updatedAt || note.createdAt)}</span>{note.pinned && <Icon name="pin" size={15}/>}</div><strong>{titleOf(note)}</strong><p>{note.text || 'No additional text.'}</p>
            {!!note.tags.length && <div className="card-tags">{note.tags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}{note.tags.length > 3 && <span>+{note.tags.length - 3}</span>}</div>}
          </button>)}
        </div>
        <footer className="list-footer"><span className="tiny-logo">m.</span><span>A little clarity goes a long way.</span></footer>
      </section>
      <section className="editor" aria-label="Note editor">
        <div className="editor-toolbar"><div className="editor-context"><button className="icon-button mobile-back" onClick={() => setMobileEditor(false)} aria-label="Back to notes"><Icon name="back"/></button><span>NOTEBOOK</span><span className="slash">/</span><span>{draft ? selected ? 'EDIT NOTE' : 'NEW NOTE' : 'WRITING SPACE'}</span></div>
          {draft && <div className="actions"><button className={'icon-button ' + (draft.pinned ? 'toggled' : '')} onClick={() => change('pinned', !draft.pinned)} aria-label={draft.pinned ? 'Unpin note' : 'Pin note'} title={draft.pinned ? 'Unpin note' : 'Pin note'} disabled={busy}><Icon name="pin"/></button><button className={'icon-button ' + (draft.archived ? 'toggled' : '')} onClick={() => change('archived', !draft.archived)} aria-label={draft.archived ? 'Unarchive note' : 'Archive note'} title={draft.archived ? 'Unarchive note' : 'Archive note'} disabled={busy}><Icon name="archive"/></button><button className="icon-button" onClick={exportNote} aria-label="Export note" title="Export as text"><Icon name="download"/></button>{selected && <button className="icon-button danger" onClick={removeNote} disabled={busy} aria-label="Delete note" title="Delete note"><Icon name="trash"/></button>}<button className="save-button" onClick={save} disabled={!canSave}><Icon name="check" size={17}/>{busy ? 'Saving...' : 'Save'}</button></div>}
        </div>
        {error && <div className="alert" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><Icon name="x"/></button></div>}
        {draft ? <div className="paper">
          <div className="paper-meta"><span className="paper-label"><span className="paper-dot"/> {draft.archived ? 'ARCHIVED' : draft.pinned ? 'PINNED NOTE' : 'PERSONAL NOTE'}</span><span>{current ? dateOf(current.updatedAt || current.createdAt) : 'New draft'}</span></div>
          <textarea rows={1} className="note-title" ref={titleRef} placeholder="Untitled note" value={draft.title} onChange={e => change('title', e.target.value.replace(/[\r\n]/g, ' '))} aria-label="Note title" maxLength={120} disabled={busy} onKeyDown={e => { if (e.key === "Enter") e.preventDefault() }} />
          <div className="editor-tags"><Icon name="tag" size={18}/>{draft.tags.map(tag => <span className="editor-tag" key={tag}>{tag}<button onClick={() => change('tags', draft.tags.filter(t => t !== tag))} aria-label={'Remove tag ' + tag} disabled={busy}><Icon name="x" size={12}/></button></span>)}<input placeholder="Add a tag..." value={tagInput} maxLength={24} disabled={busy || draft.tags.length >= 8} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} aria-label="Add tag"/>{tagInput.trim() && <button className="text-button" onClick={addTag}>Add</button>}</div>
          <div className="paper-rule"/>
          <textarea className="note-body" value={draft.text} onChange={e => change('text', e.target.value)} placeholder="Start writing something worth keeping..." aria-label="Note content" maxLength={30000} disabled={busy}/>
          <div className="paper-footer"><span><span className="small-line"/> {wordCount} {wordCount === 1 ? 'word' : 'words'} <span className="separator">·</span> {draft.text.length.toLocaleString()} characters</span><span role="status" className={dirty ? 'unsaved' : ''}>{dirty ? 'Unsaved changes' : notice || (selected ? 'Saved to workspace' : 'Ready to write')}</span></div>
        </div> : <div className="empty-editor"><span className="empty-icon"><Icon name="book" size={34}/></span><div className="eyebrow">A SPACE FOR YOUR THOUGHTS</div><h2>Make it worth remembering.</h2><p>Choose a note from your notebook, or start a new one.</p><button className="save-button" disabled={!mode || loading} onClick={newNote}><Icon name="plus"/> New note</button>{notice && <p role="status">{notice}</p>}</div>}
        <footer className="editor-footer"><span>Margin <span className="separator">·</span> Your personal workspace</span><span><kbd>Ctrl S</kbd> Save <span className="separator">·</span> <kbd>Ctrl K</kbd> Search</span></footer>
      </section>
    </main>
  </div>
}
export default App
