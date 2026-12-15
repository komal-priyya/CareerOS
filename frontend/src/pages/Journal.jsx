import { useCallback, useEffect, useMemo, useState } from "react";
import "./Journal.css";

const API = "http://localhost:5000/api/journal";
const COLORS = ["yellow", "pink", "blue", "green", "purple"];
const blank = { kind: "journal", title: "", content: "", color: "yellow" };
const day = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [mode, setMode] = useState("journal");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch(API, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load your journal");
      setEntries(data.entries || []); setError("");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => entries.filter((entry) => entry.kind === mode && `${entry.title} ${entry.content}`.toLowerCase().includes(query.toLowerCase())), [entries, mode, query]);
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch(editingId ? `${API}/${editingId}` : API, { method: editingId ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save");
      setForm({ ...blank, kind: mode }); setEditingId(null); await load();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  const edit = (entry) => { setMode(entry.kind); setForm({ kind: entry.kind, title: entry.title || "", content: entry.content, color: entry.color || "yellow" }); setEditingId(entry._id); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async (entry) => {
    if (!window.confirm(`Delete this ${entry.kind === "sticky" ? "sticky note" : "journal entry"}?`)) return;
    try { const response = await fetch(`${API}/${entry._id}`, { method: "DELETE", credentials: "include" }); const data = await response.json(); if (!response.ok) throw new Error(data.message || "Unable to delete"); setEntries((items) => items.filter((item) => item._id !== entry._id)); }
    catch (err) { setError(err.message); }
  };

  return <main className="journal-page">
    <header className="journal-hero"><div><span className="journal-kicker">A little space for you</span><h1>Journal</h1><p>Capture your thoughts, reflect on your progress, and pin quick reminders.</p></div><span className="journal-hero-art" aria-hidden="true">✎</span></header>
    {error && <p className="journal-error" role="alert">{error}</p>}
    <div className="journal-layout">
      <form className="journal-editor" onSubmit={submit}>
        <div className="journal-tabs" role="tablist" aria-label="Choose what to write"><button type="button" role="tab" aria-selected={mode === "journal"} className={mode === "journal" ? "active" : ""} onClick={() => { setMode("journal"); setForm({ ...blank, kind: "journal" }); setEditingId(null); }}>✦ Journal entry</button><button type="button" role="tab" aria-selected={mode === "sticky"} className={mode === "sticky" ? "active" : ""} onClick={() => { setMode("sticky"); setForm({ ...blank, kind: "sticky" }); setEditingId(null); }}>▧ Sticky note</button></div>
        <div className="journal-editor-heading"><div><span>{editingId ? "EDITING" : mode === "journal" ? "YOUR JOURNAL" : "QUICK NOTE"}</span><h2>{editingId ? "Update your writing" : mode === "journal" ? "What’s on your mind?" : "Pin a thought"}</h2></div><span aria-hidden="true">{mode === "journal" ? "✧" : "▧"}</span></div>
        {mode === "journal" && <label className="journal-field">Title <span>Optional</span><input maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Give this entry a title" /></label>}
        {mode === "sticky" && <div className="journal-color-picker"><span>Note color</span>{COLORS.map((color) => <button key={color} type="button" aria-label={`${color} sticky note`} aria-pressed={form.color === color} className={`journal-color-dot ${color}${form.color === color ? " selected" : ""}`} onClick={() => setForm({ ...form, color })} />)}</div>}
        <label className="journal-field">{mode === "journal" ? "Your entry" : "Your note"}<textarea required maxLength="20000" rows={mode === "journal" ? 9 : 5} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder={mode === "journal" ? "Write freely. This space is yours…" : "A reminder, idea, or anything you want to keep in view…"} /></label>
        <div className="journal-editor-footer"><small>{form.content.length.toLocaleString()} / 20,000</small><div>{editingId && <button type="button" className="journal-cancel" onClick={() => { setForm({ ...blank, kind: mode }); setEditingId(null); }}>Cancel</button>}<button className="journal-save" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : mode === "journal" ? "Save entry" : "Add sticky note"}</button></div></div>
      </form>
      <section className="journal-collection"><div className="journal-collection-head"><div><span className="journal-kicker">YOUR SPACE</span><h2>{mode === "journal" ? "Past entries" : "Sticky notes"} <span>{filtered.length}</span></h2></div><label className="sr-only" htmlFor="journal-search">Search {mode === "journal" ? "entries" : "notes"}</label><input id="journal-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search…" /></div>
        {loading ? <p className="journal-muted">Loading your writing…</p> : filtered.length === 0 ? <div className="journal-empty"><span aria-hidden="true">{mode === "journal" ? "✧" : "▧"}</span><h3>{query ? "Nothing found" : mode === "journal" ? "Your first page is waiting" : "No sticky notes yet"}</h3><p>{query ? "Try another search." : mode === "journal" ? "Save a journal entry and it will appear here." : "Add quick notes to keep ideas and reminders close."}</p></div> : mode === "journal" ? <div className="journal-entry-list">{filtered.map((entry) => <article className="journal-entry-card" key={entry._id}><div className="journal-entry-date"><span aria-hidden="true">✦</span>{day(entry.updatedAt || entry.createdAt)}</div><h3>{entry.title || "Untitled entry"}</h3><p>{entry.content}</p><div className="journal-entry-actions"><button type="button" onClick={() => edit(entry)}>Edit</button><button type="button" onClick={() => remove(entry)}>Delete</button></div></article>)}</div> : <div className="journal-sticky-grid">{filtered.map((entry) => <article className={`journal-sticky-note ${entry.color || "yellow"}`} key={entry._id}><span className="journal-sticky-pin" aria-hidden="true">●</span><p>{entry.content}</p><small>{day(entry.updatedAt || entry.createdAt)}</small><div className="journal-entry-actions"><button type="button" onClick={() => edit(entry)}>Edit</button><button type="button" onClick={() => remove(entry)}>Delete</button></div></article>)}</div>}
      </section>
    </div>
  </main>;
}
