import { useCallback, useEffect, useState } from 'react';
import './Goals.css';
import './Projects.css';

const API = 'http://localhost:5000/api';
const fileTypes = '.pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif';
const emptyForm = () => ({ title: '', description: '', status: 'planning', links: [''], files: [], removeIds: [], tasks: [], goals: [] });
const relationIds = (items = []) => items.map((item) => String(item?._id || item));

export default function Projects() {
  const [projects, setProjects] = useState([]); const [tasks, setTasks] = useState([]); const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(emptyForm); const [editing, setEditing] = useState(null); const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [shareProject, setShareProject] = useState(''); const [shareEmail, setShareEmail] = useState(''); const [suggestionResult, setSuggestionResult] = useState({ email: '', project: '', users: [] });
  const suggestions = shareEmail.trim().length >= 2 && suggestionResult.email === shareEmail && suggestionResult.project === shareProject ? suggestionResult.users : [];
  const load = useCallback(() => {
    return Promise.all([fetch(`${API}/projects`, { credentials: 'include' }), fetch(`${API}/tasks/getallTasks`, { credentials: 'include' }), fetch(`${API}/goals`, { credentials: 'include' })]).then(async ([projectResponse, taskResponse, goalResponse]) => {
      const [projectData, taskData, goalData] = await Promise.all([projectResponse.json(), taskResponse.json(), goalResponse.json()]);
      if (!projectResponse.ok || !taskResponse.ok || !goalResponse.ok) throw new Error('Unable to load project data');
      setProjects(projectData.data || []); setTasks(taskData.data || []); setGoals(goalData.data || []);
    }).catch((error) => setError(error.message)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (shareEmail.trim().length < 2 || !shareProject) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`${API}/projects/users/search?q=${encodeURIComponent(shareEmail)}`, { credentials: 'include' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to search users');
        if (!cancelled) setSuggestionResult({ email: shareEmail, project: shareProject, users: data.data || [] });
      } catch {
        if (!cancelled) setSuggestionResult({ email: shareEmail, project: shareProject, users: [] });
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [shareEmail, shareProject]);
  const save = async (event) => {
    event.preventDefault(); if (saving) return; setSaving(true); setError(''); setNotice('');
    try {
      const body = new FormData(); body.append('title', form.title); body.append('description', form.description); body.append('status', form.status);
      body.append('resourceLinks', JSON.stringify(form.links.filter((url) => url.trim()))); body.append('removeResourceIds', JSON.stringify(form.removeIds));
      body.append('tasks', JSON.stringify(form.tasks)); body.append('goals', JSON.stringify(form.goals)); form.files.forEach((file) => body.append('resourceFiles', file));
      const response = await fetch(editing ? `${API}/projects/${editing._id}` : `${API}/projects`, { method: editing ? 'PATCH' : 'POST', credentials: 'include', body });
      const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Unable to save project');
      setLoading(true); await load(); setNotice(editing ? 'Project updated.' : 'Project created.'); setForm(emptyForm()); setEditing(null); setShowForm(false);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  const edit = (project) => { setEditing(project); setForm({ ...emptyForm(), title: project.title, description: project.description || '', status: project.status, links: project.resources.filter((r) => r.type === 'link').map((r) => r.url).concat([]), tasks: relationIds(project.tasks), goals: relationIds(project.goals), existingFiles: project.resources.filter((r) => r.type === 'file') }); if (!project.resources.some((r) => r.type === 'link')) setForm((f) => ({ ...f, links: [''] })); setShowForm(true); setError(''); };
  const remove = async (project) => { if (!window.confirm(`Delete “${project.title}”?`)) return; try { const r = await fetch(`${API}/projects/${project._id}`, { method: 'DELETE', credentials: 'include' }); const d = await r.json(); if (!r.ok) throw new Error(d.message); setLoading(true); await load(); setNotice('Project deleted.'); } catch (e) { setError(e.message); } };
  const share = async (project, email = shareEmail) => { try { const r = await fetch(`${API}/projects/${project._id}/share`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); const d = await r.json(); if (!r.ok) throw new Error(d.message); setProjects((items) => items.map((item) => item._id === project._id ? d.data : item)); setShareEmail(''); setShareProject(''); setNotice(`Shared with ${email}.`); } catch (e) { setError(e.message); } };
  const unshare = async (project, user) => { try { const r = await fetch(`${API}/projects/${project._id}/share/${user._id}`, { method: 'DELETE', credentials: 'include' }); const d = await r.json(); if (!r.ok) throw new Error(d.message); setProjects((items) => items.map((item) => item._id === project._id ? d.data : item)); } catch (e) { setError(e.message); } };
  const toggle = (field, id) => setForm((current) => ({ ...current, [field]: current[field].includes(id) ? current[field].filter((value) => value !== id) : [...current[field], id] }));
  const taskDone = (p) => (p.tasks || []).filter((task) => task.status === 'completed').length;
  const progress = (p) => p.tasks?.length ? Math.round(taskDone(p) / p.tasks.length * 100) : (p.status === 'completed' ? 100 : 0);
  const resourceHref = (r) => r.type === 'link' ? r.url : `http://localhost:5000${r.path}`;

  return <main className="goals-page projects-page">
    <div className="goals-heading"><div><span className="goals-eyebrow">IDEAS INTO IMPACT</span><h1>Projects</h1><p>Connect the work, goals, and resources behind what you’re building.</p></div><button type="button" className="goal-add-button" onClick={() => { setEditing(null); setForm(emptyForm()); setShowForm((v) => !v); }}>{showForm ? 'Close' : '+ Add project'}</button></div>
    {error && <p className="goal-message goal-message-error" role="alert">{error}</p>}{notice && <p className="goal-message goal-message-success" role="status">{notice}</p>}
    {showForm && <section className="goal-form-card"><div><h2>{editing ? 'Edit project' : 'Start a project'}</h2><p>Give the project a name, then connect related work.</p></div><form className="goal-form" onSubmit={save}>
      <label>Project name<input autoFocus maxLength="120" required placeholder="e.g. Personal portfolio" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
      <label>Description<textarea rows="3" placeholder="What are you building?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="planning">Planning</option><option value="in-progress">In progress</option><option value="completed">Completed</option><option value="paused">Paused</option></select></label>
      <div className="project-pickers"><fieldset><legend>Link tasks <span>(optional)</span></legend>{tasks.length ? tasks.map((task) => <label key={task._id}><input type="checkbox" checked={form.tasks.includes(task._id)} onChange={() => toggle('tasks', task._id)} />{task.title}<small>{task.status.replace('-', ' ')}</small></label>) : <p>Create tasks first to connect them here.</p>}</fieldset><fieldset><legend>Link goals <span>(optional)</span></legend>{goals.length ? goals.map((goal) => <label key={goal._id}><input type="checkbox" checked={form.goals.includes(goal._id)} onChange={() => toggle('goals', goal._id)} />{goal.title}</label>) : <p>Create goals first to connect them here.</p>}</fieldset></div>
      <fieldset className="goal-resource-fields"><legend>Resources <span>(optional)</span></legend>{form.links.map((link, i) => <div className="project-resource-row" key={`link-${i}`}><input type="url" aria-label={`Project link ${i + 1}`} placeholder="https://example.com" value={link} onChange={(e) => setForm({ ...form, links: form.links.map((v, j) => j === i ? e.target.value : v) })} />{form.links.length > 1 && <button type="button" onClick={() => setForm({ ...form, links: form.links.filter((_, j) => j !== i) })}>Remove</button>}</div>)}<button type="button" className="goal-add-resource" onClick={() => setForm({ ...form, links: [...form.links, ''] })}>+ Add another link</button>
        {(form.existingFiles || []).map((file) => <div className="project-resource-row" key={file._id}><a href={resourceHref(file)} target="_blank" rel="noreferrer">{file.name}</a><button type="button" onClick={() => setForm({ ...form, existingFiles: form.existingFiles.filter((v) => v._id !== file._id), removeIds: [...form.removeIds, file._id] })}>Remove</button></div>)}
        <label>Documents<input type="file" multiple accept={fileTypes} onChange={(e) => setForm({ ...form, files: [...form.files, ...Array.from(e.target.files || [])] })} /></label>{form.files.map((file, i) => <div className="project-resource-row" key={`${file.name}-${i}`}><span>{file.name}</span><button type="button" onClick={() => setForm({ ...form, files: form.files.filter((_, j) => j !== i) })}>Remove</button></div>)}<small>PDF, Word, Excel, PowerPoint, text, or image · up to 10 MB each</small>
      </fieldset><div className="goal-form-actions"><button type="button" className="goal-cancel" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</button><button className="goal-add-button" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create project'}</button></div>
    </form></section>}
    {loading ? <p>Loading projects…</p> : projects.length === 0 ? <section className="goal-empty"><span>▱</span><h2>Nothing here yet</h2><p>Create your first project, link tasks and goals, and track progress as you go.</p></section> : <div className="projects-grid">{projects.map((project) => { const isOwner = Boolean(project.user?.email); const pct = progress(project); return <article className="project-card" key={project._id}>
      <div className="project-card-head"><span className="project-card-icon">▱</span><div><h2>{project.title}</h2><span className={`project-status project-status-${project.status}`}>{project.status.replace('-', ' ')}</span></div>{isOwner && <div className="goal-actions"><button type="button" onClick={() => edit(project)}>Edit</button><button type="button" className="goal-delete" onClick={() => remove(project)}>Delete</button></div>}</div>
      {project.description && <p className="project-description">{project.description}</p>}<div className="project-progress"><div><strong>{pct}%</strong><span>{project.tasks?.length ? `${taskDone(project)} of ${project.tasks.length} tasks complete` : 'Based on project status'}</span></div><div className="goal-progress-track" role="progressbar" aria-label={`${project.title} progress`} aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${pct}%` }} /></div></div>
      {!!project.tasks?.length && <section className="project-linked"><h3>Tasks <span>{project.tasks.length}</span></h3>{project.tasks.map((task) => <div key={task._id}><span className={task.status === 'completed' ? 'project-check done' : 'project-check'}>{task.status === 'completed' ? '✓' : '○'}</span><span>{task.title}</span><small>{task.status.replace('-', ' ')}</small></div>)}</section>}
      {!!project.goals?.length && <section className="project-linked"><h3>Goals <span>{project.goals.length}</span></h3>{project.goals.map((goal) => <div key={goal._id}><span className="project-check">◎</span><span>{goal.title}</span><small>{goal.status}</small></div>)}</section>}
      {!!project.resources?.length && <div className="goal-resources">{project.resources.map((resource) => <a key={resource._id || resource.url || resource.path} href={resourceHref(resource)} target="_blank" rel="noreferrer">{resource.type === 'link' ? '↗' : '▤'} {resource.name || resource.url}</a>)}</div>}
      <section className="project-share"><div className="project-share-heading"><h3>Shared with</h3><span>{project.sharedWith?.length || 0}</span></div>{project.sharedWith?.map((person) => <div className="project-person" key={person._id}><span>{person.name} <small>{person.email}</small></span>{isOwner && <button type="button" onClick={() => unshare(project, person)}>Remove</button>}</div>)}{isOwner && <div className="project-share-form"><input type="email" placeholder="Find a registered user by email" value={shareProject === project._id ? shareEmail : ''} onFocus={() => setShareProject(project._id)} onChange={(e) => { setShareProject(project._id); setShareEmail(e.target.value); }} /><button type="button" onClick={() => share(project)} disabled={!shareEmail.includes('@')}>Share</button>{shareProject === project._id && suggestions.length > 0 && <div className="project-user-suggestions">{suggestions.map((user) => <button type="button" key={user._id} onClick={() => share(project, user.email)}><strong>{user.name}</strong><span>{user.email}</span></button>)}</div>}</div>}{!isOwner && <small>Shared by {project.user?.name || 'a collaborator'}</small>}</section>
    </article>; })}</div>}
  </main>;
}
