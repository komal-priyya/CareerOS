import { useCallback, useEffect, useMemo, useState } from 'react';
import './Goals.css';

const API = 'http://localhost:5000/api';
const emptyForm = { title: '', target: '1', deadline: '', project: '', resourceLinks: [''], resourceFiles: [], existingResources: [], removeResourceIds: [] };
const formatDate = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No deadline';
const dateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [goalResponse, taskResponse, projectResponse] = await Promise.all([
        fetch(`${API}/goals`, { credentials: 'include' }),
        fetch(`${API}/tasks/getallTasks`, { credentials: 'include' }),
        fetch(`${API}/projects`, { credentials: 'include' }),
      ]);
      const [goalData, taskData, projectData] = await Promise.all([goalResponse.json(), taskResponse.json(), projectResponse.json()]);
      if (!goalResponse.ok) throw new Error(goalData.message || 'Unable to load goals');
      if (!taskResponse.ok) throw new Error(taskData.message || 'Unable to load tasks');
      if (!projectResponse.ok) throw new Error(projectData.message || 'Unable to load projects');
      setGoals(goalData.data || []);
      setTasks(taskData.data || []);
      setProjects((projectData.data || []).filter((project) => project.canEdit));
    } catch (loadError) {
      setError(loadError.message || 'Unable to load your goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const goalTasks = useMemo(() => {
    const result = new Map();
    tasks.forEach((task) => {
      const id = typeof task.goal === 'object' ? task.goal?._id : task.goal;
      if (!id) return;
      const group = result.get(id) || [];
      group.push(task);
      result.set(id, group);
    });
    return result;
  }, [tasks]);

  const saveGoal = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const payload = new globalThis.FormData();
      payload.append('title', form.title);
      payload.append('target', String(Number(form.target)));
      payload.append('deadline', form.deadline);
      payload.append('project', form.project || '');
      payload.append('resourceLinks', JSON.stringify(form.resourceLinks.filter((url) => url.trim())));
      payload.append('removeResourceIds', JSON.stringify(form.removeResourceIds));
      form.resourceFiles.forEach((file) => payload.append('resourceFiles', file));
      const response = await fetch(editing ? `${API}/goals/${editing._id}` : `${API}/goals`, {
        method: editing ? 'PATCH' : 'POST', credentials: 'include',
        body: payload,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to save goal');
      if (editing) setGoals((current) => current.map((goal) => goal._id === editing._id ? data.data : goal));
      else setGoals((current) => [...current, data.data].sort((a, b) => new Date(a.deadline) - new Date(b.deadline)));
      setNotice(editing ? 'Goal updated.' : 'Goal added.');
      setForm(emptyForm); setEditing(null); setShowForm(false);
    } catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  };

  const startEdit = (goal) => {
    setEditing(goal); setForm({ title: goal.title, target: String(goal.target), deadline: dateInput(goal.deadline), project: goal.project?._id || goal.project || '', resourceLinks: goal.resources?.filter((item) => item.type === 'link').map((item) => item.url) || [''], resourceFiles: [], existingResources: goal.resources?.filter((item) => item.type === 'file') || [], removeResourceIds: [] }); setShowForm(true); setError('');
  };

  const removeGoal = async (goal) => {
    if (!window.confirm(`Delete “${goal.title}”? Its tasks will be kept and unlinked.`)) return;
    setError(''); setNotice('');
    try {
      const response = await fetch(`${API}/goals/${goal._id}`, { method: 'DELETE', credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to delete goal');
      setGoals((current) => current.filter((item) => item._id !== goal._id));
      setTasks((current) => current.map((task) => (typeof task.goal === 'object' ? task.goal?._id : task.goal) === goal._id ? { ...task, goal: null } : task));
      setNotice('Goal deleted. Its tasks are still in your task list.');
    } catch (removeError) { setError(removeError.message); }
  };

  const setTaskGoal = async (task, goalId) => {
    setError(''); setNotice('');
    try {
      const response = await fetch(`${API}/tasks/${task._id}`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: goalId || null }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to update task');
      setTasks((current) => current.map((item) => item._id === task._id ? data.data : item));
      setNotice(goalId ? 'Task linked to goal.' : 'Task unlinked from goal.');
    } catch (taskError) { setError(taskError.message); }
  };

  const activeGoals = goals.filter((goal) => goal.status === 'active');
  const completedGoals = goals.filter((goal) => goal.status === 'completed');
  const pausedGoals = goals.filter((goal) => goal.status === 'paused');
  const activeTasks = tasks.filter((task) => task.status !== 'completed' && task.status !== 'cancelled');

  const renderGoal = (goal) => {
    const linked = goalTasks.get(goal._id) || [];
    const done = linked.filter((task) => task.status === 'completed').length;
    const percent = Math.min(100, Math.round((done / Math.max(1, goal.target)) * 100));
    const remainingDays = Math.ceil((new Date(goal.deadline).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    const pace = goal.status === 'completed' || percent >= 100 ? 'Achieved' : remainingDays < 0 ? 'Past target date' : 'In progress';
    return <article className="goal-card" key={goal._id}>
      <div className="goal-card-head">
        <div className="goal-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></svg></div>
        <div className="goal-card-title"><h2>{goal.title}</h2><p><span className={`goal-status-pill ${pace === 'Achieved' ? 'is-achieved' : ''}`}>{pace}</span><span className="goal-deadline">Due {formatDate(goal.deadline)}</span></p></div>
        <div className="goal-actions"><button type="button" onClick={() => startEdit(goal)} aria-label={`Edit ${goal.title}`}>Edit</button><button type="button" className="goal-delete" onClick={() => removeGoal(goal)} aria-label={`Delete ${goal.title}`}>Delete</button></div>
      </div>
      <div className="goal-progress-label"><strong>{goal.target} {goal.target === 1 ? 'milestone' : 'milestones'}</strong><span>{done} completed · {linked.length} linked tasks</span></div>
      <div className="goal-progress-track" role="progressbar" aria-label={`${goal.title} progress`} aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${percent}%` }} /></div>
      <div className="goal-progress-bottom"><span>{percent}% complete</span><span>{Math.max(0, goal.target - done)} to go</span></div>
      {goal.resources?.length > 0 && <div className="goal-resources">
        {goal.resources.map((resource) => <a key={resource._id || resource.url || resource.path} href={resource.type === 'link' ? resource.url : `http://localhost:5000${resource.path}`} target="_blank" rel="noreferrer">↗ {resource.type === 'link' ? resource.name || resource.url : resource.name || 'Open document'}</a>)}
      </div>}
      <div className="goal-linked-tasks">
        <div className="goal-linked-head"><h3>Tasks for this goal</h3><span>{linked.length}</span></div>
        {linked.length ? <ul>{linked.map((task) => <li key={task._id}><span className={`goal-task-check ${task.status === 'completed' ? 'is-done' : ''}`}>{task.status === 'completed' ? '✓' : '○'}</span><span className="goal-task-title">{task.title}</span><span className="goal-task-state">{task.status === 'completed' ? 'Done' : task.status === 'in-progress' ? 'In progress' : 'To do'}</span><button type="button" onClick={() => setTaskGoal(task, '')} aria-label={`Unlink ${task.title}`}>Unlink</button></li>)}</ul> : <p className="goal-no-tasks">No tasks linked yet. Link one below.</p>}
        {activeTasks.length > 0 && <label className="goal-link-select"><span>Link a task</span><select value="" onChange={(event) => { const task = activeTasks.find((item) => item._id === event.target.value); if (task) setTaskGoal(task, goal._id); }}><option value="">Choose a task…</option>{activeTasks.filter((task) => (typeof task.goal === 'object' ? task.goal?._id : task.goal) !== goal._id).map((task) => <option key={task._id} value={task._id}>{task.title}{task.goal ? ' · linked to another goal' : ''}</option>)}</select></label>}
      </div>
    </article>;
  };

  return <main className="goals-page">
    <div className="goals-heading"><div><span className="goals-eyebrow">YOUR DIRECTION</span><h1>Goals</h1><p>Give your year a direction, then connect the work that moves you forward.</p></div><button type="button" className="goal-add-button" onClick={() => { setEditing(null); setForm(emptyForm); setShowForm((value) => !value); setError(''); }}>{showForm ? 'Close' : '+ Add a goal'}</button></div>
    {error && <p className="goal-message goal-message-error" role="alert">{error}</p>}
    {notice && <p className="goal-message goal-message-success" role="status">{notice}</p>}
    {showForm && <section className="goal-form-card"><div><h2>{editing ? 'Edit goal' : 'Set a new goal'}</h2><p>Keep the target clear and give yourself a date to work toward.</p></div><form className="goal-form" onSubmit={saveGoal}><label>Goal title<input autoFocus maxLength="120" placeholder="e.g. Become internship-ready" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label><div className="goal-form-row"><label>Target milestones<input type="number" min="1" step="1" value={form.target} onChange={(event) => setForm({ ...form, target: event.target.value })} required /></label><label>Target date<input type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} required /></label></div><label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">No project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select></label><fieldset className="goal-resource-fields"><legend>Resources <span>(optional)</span></legend><div className="goal-resource-list">{form.resourceLinks.map((url, index) => <div className="goal-resource-row" key={`link-${index}`}><input type="url" placeholder="https://example.com" aria-label={`Resource link ${index + 1}`} value={url} onChange={(event) => setForm({ ...form, resourceLinks: form.resourceLinks.map((item, itemIndex) => itemIndex === index ? event.target.value : item) })} />{form.resourceLinks.length > 1 && <button type="button" onClick={() => setForm({ ...form, resourceLinks: form.resourceLinks.filter((_, itemIndex) => itemIndex !== index) })}>Remove</button>}</div>)}</div><button className="goal-add-resource" type="button" onClick={() => setForm({ ...form, resourceLinks: [...form.resourceLinks, ''] })}>+ Add another link</button>{form.existingResources.map((resource) => <div className="goal-resource-row" key={resource._id}><a href={`http://localhost:5000${resource.path}`} target="_blank" rel="noreferrer">{resource.name || 'Current document'}</a><button type="button" onClick={() => { setForm({ ...form, existingResources: form.existingResources.filter((item) => item._id !== resource._id), removeResourceIds: [...form.removeResourceIds, resource._id] }); }}>Remove</button></div>)}<label>Documents<input type="file" multiple accept=".pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif" onChange={(event) => setForm({ ...form, resourceFiles: [...form.resourceFiles, ...Array.from(event.target.files || [])] })} /></label>{form.resourceFiles.map((file, index) => <div className="goal-resource-row" key={`${file.name}-${index}`}><span>{file.name}</span><button type="button" onClick={() => setForm({ ...form, resourceFiles: form.resourceFiles.filter((_, fileIndex) => fileIndex !== index) })}>Remove</button></div>)}<small>PDF, Word, Excel, PowerPoint, text, or image · up to 10 MB per file</small></fieldset><div className="goal-form-actions"><button type="button" className="goal-cancel" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</button><button type="submit" className="goal-add-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create goal'}</button></div></form></section>}
    {loading ? <section className="goal-empty"><span>◌</span><h2>Loading your goals…</h2></section> : <>
      <section className="goal-overview" aria-label="Goal overview"><div className="goal-overview-copy"><span className="goals-eyebrow">YEAR AT A GLANCE</span><h2>Small steps add up.</h2><p>{activeGoals.length ? `You have ${activeGoals.length} active ${activeGoals.length === 1 ? 'goal' : 'goals'} to keep moving forward.` : 'Set a goal to give your next steps a little more direction.'}</p></div><div className="goal-overview-stats"><div><strong>{goals.length}</strong><span>Total goals</span></div><div><strong>{activeGoals.length}</strong><span>In progress</span></div><div><strong>{completedGoals.length}</strong><span>Completed</span></div></div><div className="goal-spark" aria-hidden="true">↗</div></section>
      {goals.length === 0 ? <section className="goal-empty"><span>✳</span><h2>A year of progress starts with one goal</h2><p>Add a meaningful target, set a deadline, then connect tasks as you plan your week.</p><button type="button" className="goal-add-button" onClick={() => setShowForm(true)}>Create your first goal</button></section> : <>
        {activeGoals.length > 0 && <section className="goals-section"><div className="goals-section-heading"><div><h2>Active goals</h2><p>Your priorities for the year</p></div><span>{activeGoals.length} active</span></div><div className="goals-grid">{activeGoals.map(renderGoal)}</div></section>}
        {(completedGoals.length > 0 || pausedGoals.length > 0) && <section className="goals-section goals-quiet-section"><div className="goals-section-heading"><div><h2>On hold &amp; achieved</h2><p>Goals you have paused or completed</p></div></div><div className="goals-grid">{[...completedGoals, ...pausedGoals].map(renderGoal)}</div></section>}
      </>}
      {activeTasks.length > 0 && goals.length > 0 && <section className="goals-section goal-unlinked-section"><div className="goals-section-heading"><div><h2>Tasks looking for a goal</h2><p>Connect the next steps you have already planned</p></div><span>{activeTasks.filter((task) => !task.goal).length} unlinked</span></div><div className="goal-unlinked-list">{activeTasks.filter((task) => !task.goal).slice(0, 8).map((task) => <div key={task._id}><span className="goal-task-check">○</span><span>{task.title}</span><select aria-label={`Link ${task.title} to a goal`} defaultValue="" onChange={(event) => setTaskGoal(task, event.target.value)}><option value="">Link to goal…</option>{goals.filter((goal) => goal.status === 'active').map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}</select></div>)}</div></section>}
    </>}
  </main>;
}
