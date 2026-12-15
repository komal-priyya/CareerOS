import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CreateTaskForm from '../components/CreateTaskForm';
import './Calendar.css';

const API = 'http://localhost:5000/api';
const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const itemDate = value => value ? String(value).slice(0, 10) : '';
const idOf = value => value?._id || value;

function CalendarFormDialog({ title, onClose, saving, children }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={dialogRef} className="calendar-create calendar-form-dialog" aria-labelledby="calendar-form-title" onCancel={event => { event.preventDefault(); if (!saving) onClose(); }}>
    <div className="calendar-create-heading"><h2 id="calendar-form-title">{title}</h2><button type="button" className="account-secondary" disabled={saving} onClick={onClose}>Close</button></div>
    {children}
  </dialog>;
}

export default function Calendar() {
  const [selected, setSelected] = useState(() => dateKey(new Date()));
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', target: 1, project: '' });
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await Promise.all(['/tasks/getallTasks', '/goals', '/projects'].map(async path => {
        const response = await fetch(`${API}${path}`, { credentials: 'include' });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || 'Unable to load calendar');
        return body.data || [];
      }));
      setTasks(data[0]); setGoals(data[1]); setProjects(data[2]);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(() => { load(); }, 0); return () => clearTimeout(timer); }, [load]);

  const events = useMemo(() => {
    const result = new Map();
    const add = (item, type, date, projectNames = []) => {
      if (!date) return;
      const key = `${type}-${item._id}`;
      const existing = result.get(key);
      result.set(key, { ...item, type, date: itemDate(date), projectNames: [...new Set([...(existing?.projectNames || []), ...projectNames])] });
    };
    tasks.forEach(task => add(task, 'Task', task.dueDate, projects.filter(p => idOf(task.project) === p._id || p.tasks?.some(t => idOf(t) === task._id)).map(p => p.title)));
    goals.forEach(goal => add(goal, 'Goal', goal.deadline, projects.filter(p => idOf(goal.project) === p._id || p.goals?.some(g => idOf(g) === goal._id)).map(p => p.title)));
    projects.forEach(project => {
      project.tasks?.filter(t => t && typeof t === 'object').forEach(task => add(task, 'Task', task.dueDate, [project.title]));
      project.goals?.filter(g => g && typeof g === 'object').forEach(goal => add(goal, 'Goal', goal.deadline, [project.title]));
    });
    return [...result.values()];
  }, [tasks, goals, projects]);
  const byDate = useMemo(() => {
    const map = new Map();
    events.forEach(event => map.set(event.date, [...(map.get(event.date) || []), event]));
    return map;
  }, [events]);
  const dayEvents = byDate.get(selected) || [];
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1));
  const selectedLabel = new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const chooseDay = date => { setSelected(dateKey(date)); setMode(''); setNotice(''); };
  const openForm = value => { setMode(value); setForm({ title: '', target: 1, project: '' }); setNotice(''); };
  const saveGoal = async event => {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try {
      const payload = new FormData();
      Object.entries({ ...form, title: form.title.trim(), deadline: selected }).forEach(([key, value]) => payload.append(key, value));
      const response = await fetch(`${API}/goals`, { method: 'POST', credentials: 'include', body: payload });
      const body = await response.json(); if (!response.ok) throw new Error(body.message || 'Unable to create goal');
      setMode(''); setNotice('Goal added.'); await load();
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  return <div className="calendar-page">
    <div className="career-page-heading"><div><h1>Calendar</h1><p>Make space for the work that matters.</p></div><button className="account-secondary" onClick={() => { const today = new Date(); chooseDay(today); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); }}>Today</button></div>
    {error && <p className="account-error" role="alert">{error} <button onClick={load}>Retry</button></p>}
    {notice && <p className="calendar-notice" role="status">{notice}</p>}
    <div className="calendar-layout">
      <section className="calendar-board" aria-label="Monthly calendar" aria-busy={loading}>
        <div className="calendar-month"><h2 aria-live="polite">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><div><button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div></div>
        <div className="calendar-weekdays" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">{cells.map(date => {
          const key = dateKey(date); const items = byDate.get(key) || [];
          return <button key={key} className={`calendar-day ${date.getMonth() !== month.getMonth() ? 'outside' : ''} ${key === selected ? 'selected' : ''} ${key === dateKey(new Date()) ? 'today' : ''}`} aria-pressed={key === selected} aria-label={`${date.toLocaleDateString(undefined, { dateStyle: 'full' })}, ${items.length} items`} onClick={() => chooseDay(date)}><span className="calendar-number">{date.getDate()}</span><span className="calendar-event-preview">{items.slice(0, 2).map(item => <span className={`calendar-chip ${item.type.toLowerCase()}`} key={`${item.type}-${item._id}`}>{item.title}</span>)}{items.length > 2 && <small>+{items.length - 2} more</small>}</span><span className="calendar-dot-count">{items.length > 0 ? `${items.length} •` : ''}</span></button>;
        })}</div>
        <p className="calendar-legend"><span>● Tasks</span><span>● Goals</span> Project work is included on its due date.</p>
      </section>
      <section className="calendar-agenda" aria-label="Selected date details"><span className="auth-eyebrow">YOUR DAY</span><h2>{selectedLabel}</h2><div className="calendar-add"><button className="account-primary" disabled={loading} onClick={() => openForm('task')}>+ Task</button><button className="account-secondary" disabled={loading} onClick={() => openForm('goal')}>+ Goal</button></div>
        <p className="calendar-help">Link a task or goal to a project when adding it.</p>
        {loading ? <p role="status">Loading your calendar…</p> : <><p className="calendar-count">{dayEvents.length} scheduled {dayEvents.length === 1 ? 'item' : 'items'}</p>{dayEvents.length ? <ul className="calendar-agenda-list">{dayEvents.map(item => <li key={`${item.type}-${item._id}`}><span className={`calendar-kind ${item.type.toLowerCase()}`}>{item.projectNames.length ? `Project ${item.type.toLowerCase()}` : item.type}</span><h3><Link to={item.type === 'Goal' ? '/goals' : '/tasks'}>{item.title}</Link></h3><small>{item.status}{item.priority ? ` · ${item.priority} priority` : ''}</small>{item.projectNames.map(name => <p key={name}>▱ {name}</p>)}</li>)}</ul> : <div className="calendar-empty"><span>☀</span><h3>A little breathing room</h3><p>No tasks or goals due this day. Add something you want to move forward.</p></div>}</>}
      </section>
    </div>
    {mode && <CalendarFormDialog title={`Add ${mode} for ${selectedLabel}`} saving={saving} onClose={() => setMode('')}>{mode === 'task' ? <CreateTaskForm key={selected} defaultDueDate={selected} onCancel={() => setMode('')} onTaskCreated={async () => { setMode(''); setNotice('Task added.'); await load(); }} /> : <form className="account-form" onSubmit={saveGoal}><label htmlFor="calendar-goal-title">Goal title<input id="calendar-goal-title" required maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label><label htmlFor="calendar-target">Target milestones<input id="calendar-target" type="number" min="1" required value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} /></label><label htmlFor="calendar-project">Project (optional)<select id="calendar-project" value={form.project} onChange={e => setForm({ ...form, project: e.target.value })}><option value="">No project</option>{projects.filter(p => p.canEdit).map(p => <option key={p._id} value={p._id}>{p.title}</option>)}</select></label><button className="account-primary" disabled={saving}>{saving ? 'Adding…' : 'Add goal'}</button></form>}</CalendarFormDialog>}
  </div>;
}
