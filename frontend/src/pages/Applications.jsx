import "./Applications.css";
import { useCallback, useEffect, useMemo, useState } from "react";

const API = "http://localhost:5000/api/applications";
const STAGES = ["Saved", "Applied", "Online Assessment", "Interview", "Offer", "Rejected", "Withdrawn"];
const emptyForm = { company: "", role: "", appliedDate: new Date().toISOString().slice(0, 10), currentStage: "Applied", jobLink: "", notes: "", nextAction: "", deadline: "" };
const dateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";
const stageClass = (stage) => `status-${stage === "Online Assessment" ? "screening" : stage.toLowerCase()}`;
const deadlineClass = (value) => {
  if (!value) return "deadline--none";
  const days = Math.ceil((new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  return days < 0 ? "deadline--overdue" : days <= 3 ? "deadline--soon" : "";
};

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All stages");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(API, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load applications");
      setApplications(data.applications || []);
      setError("");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => applications.filter((item) => (filter === "All stages" || item.currentStage === filter) && `${item.company} ${item.role}`.toLowerCase().includes(search.toLowerCase())), [applications, filter, search]);
  const save = async (event) => {
    event.preventDefault(); setError("");
    try {
      const response = await fetch(editingId ? `${API}/${editingId}` : API, { method: editingId ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save application");
      setForm(emptyForm); setEditingId(null); setShowForm(false); await load();
    } catch (e) { setError(e.message); }
  };
  const edit = (item) => { setEditingId(item._id); setForm({ company: item.company || "", role: item.role || "", appliedDate: dateInput(item.appliedDate), currentStage: item.currentStage || "Applied", jobLink: item.jobLink || "", notes: item.notes || "", nextAction: item.nextAction || "", deadline: dateInput(item.deadline) }); setShowForm(true); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async (item) => {
    if (!window.confirm(`Delete your ${item.role} application at ${item.company}?`)) return;
    try { const response = await fetch(`${API}/${item._id}`, { method: "DELETE", credentials: "include" }); if (!response.ok) throw new Error("Could not delete application"); await load(); }
    catch (e) { setError(e.message); }
  };
  const changeStage = async (item, currentStage) => {
    try { const response = await fetch(`${API}/${item._id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentStage }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setApplications((items) => items.map((entry) => entry._id === item._id ? data.application : entry)); }
    catch (e) { setError(e.message || "Could not update stage"); }
  };
  const importSaved = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("careeros:saved-opportunities") || "[]");
      const known = new Set(applications.map((item) => `${item.company.toLowerCase()}|${item.role.toLowerCase()}`));
      const next = saved.find((item) => !known.has(`${(item.organization || "").toLowerCase()}|${(item.title || "").toLowerCase()}`));
      if (!next) { setError(saved.length ? "All saved listings are already in your tracker." : "You have no saved listings to add yet."); return; }
      setForm({ ...emptyForm, company: next.organization || "", role: next.title || "", currentStage: "Saved", jobLink: next.applicationUrl || next.sourceUrl || "" }); setShowForm(true); setError("");
    } catch { setError("Could not read saved listings."); }
  };

  return <div className="applications-page">
    <header className="career-page-heading"><div><h1>Applications</h1><p>Keep every role you’ve applied to, next step, and deadline in one place.</p></div><div className="application-heading-actions"><button type="button" className="application-secondary" onClick={importSaved}>＋ From saved</button><button type="button" className="application-primary" onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm((value) => !value); }}>＋ Add application</button></div></header>
    {error && <p className="dashboard-error" role="alert">{error}</p>}
    {showForm && <form className="application-form" onSubmit={save}><div className="application-form-heading"><div><span className="application-eyebrow">{editingId ? "Update your record" : "New opportunity"}</span><h2>{editingId ? "Edit application" : "Add an application"}</h2></div><button type="button" aria-label="Close form" onClick={() => { setShowForm(false); setEditingId(null); }}>×</button></div><div className="application-form-grid">
      <label>Company *<input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. Acme" /></label><label>Role *<input required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Product designer" /></label>
      <label>Applied date<input type="date" value={form.appliedDate} onChange={(e) => setForm({ ...form, appliedDate: e.target.value })} /></label><label>Current stage<select value={form.currentStage} onChange={(e) => setForm({ ...form, currentStage: e.target.value })}>{STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
      <label>Job link<input type="url" value={form.jobLink} onChange={(e) => setForm({ ...form, jobLink: e.target.value })} placeholder="https://…" /></label><label>Next action deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
      <label className="application-wide">Next action<input value={form.nextAction} onChange={(e) => setForm({ ...form, nextAction: e.target.value })} placeholder="e.g. Follow up with recruiter" /></label><label className="application-wide">Notes<textarea rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Interview details, contact, or reminders" /></label>
    </div><div className="application-form-actions"><button className="application-primary" type="submit">{editingId ? "Save changes" : "Save application"}</button><button className="application-secondary" type="button" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button></div></form>}
    <section className="application-board"><div className="application-toolbar"><div><span className="application-eyebrow">Your pipeline</span><h2>Application tracker <span className="application-count">{applications.length}</span></h2></div><div className="application-filters"><label className="sr-only" htmlFor="application-search">Search applications</label><input id="application-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company or role" /><label className="sr-only" htmlFor="application-stage-filter">Filter by stage</label><select id="application-stage-filter" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All stages</option>{STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></div></div>
      {loading ? <p className="application-message">Loading your applications…</p> : visible.length === 0 ? <div className="application-empty"><span aria-hidden="true">▤</span><h3>{applications.length ? "No applications match" : "Your tracker starts here"}</h3><p>{applications.length ? "Try a different search or stage filter." : "Add a role when you apply, then update its stage and next action as you hear back."}</p>{!applications.length && <button className="application-primary" type="button" onClick={() => setShowForm(true)}>＋ Add your first application</button>}</div> : <div className="application-card-grid">{visible.map((item) => <article className={`app-card ${stageClass(item.currentStage)}`} key={item._id}>
        <header className="app-card__head"><span className="app-card__logo" aria-hidden="true">{item.company.trim().charAt(0).toUpperCase()}</span><div className="app-card__title"><h3>{item.role}</h3><p>{item.company}</p></div><label className="app-card__status"><span className="app-card__status-dot" /><select aria-label={`Stage for ${item.role} at ${item.company}`} value={item.currentStage} onChange={(e) => changeStage(item, e.target.value)}>{STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></label></header>
        <dl className="app-card__meta"><div><dt>Applied</dt><dd>{item.appliedDate ? new Date(item.appliedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : <span className="muted">—</span>}</dd></div><div><dt>Deadline</dt><dd className={deadlineClass(item.deadline)}>{item.deadline ? new Date(item.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "No deadline"}</dd></div><div className="app-card__next"><dt>Next action</dt><dd>{item.nextAction || <span className="muted">No action set</span>}</dd></div></dl>
        <footer className="app-card__foot">{item.notes ? <details><summary>Notes</summary><p>{item.notes}</p></details> : <span />}{item.jobLink && <a className="app-card__link" href={item.jobLink} target="_blank" rel="noreferrer">View job ↗</a>}<div className="application-row-actions"><button type="button" onClick={() => edit(item)}>Edit</button><button type="button" onClick={() => remove(item)}>Delete</button></div></footer>
      </article>)}</div>}
    </section>
  </div>;
}

