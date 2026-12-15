import { useEffect, useRef, useState } from 'react';
import './KnowledgeHub.css';

const API = 'http://localhost:5000/api/knowledge';
const empty = { title: '', topic: '', type: 'note', content: '', url: '' };

export default function KnowledgeHub() {
  const [resources, setResources] = useState([]);
  const [form, setForm] = useState(empty);
  const [activeForm, setActiveForm] = useState(null);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', topic: '', content: '', url: '' });
  const [updating, setUpdating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadTopic, setUploadTopic] = useState('');
  const fileInput = useRef(null);
  useEffect(() => { fetch(API, { credentials: 'include' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message); setResources(data.resources); }).catch((err) => setError(err.message || 'Unable to load resources')); }, []);
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const response = await fetch(API, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      setResources((previous) => [data.resource, ...previous]); setForm(empty); setActiveForm(null);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  const uploadFile = async (event) => {
    event.preventDefault(); setUploading(true); setError('');
    try {
      if (!file) throw new Error('Choose a file to upload');
      const payload = new FormData();
      payload.append('title', uploadTitle.trim());
      payload.append('topic', uploadTopic.trim());
      payload.append('file', file);
      const response = await fetch(`${API}/upload`, { method: 'POST', credentials: 'include', body: payload });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      setResources((previous) => [data.resource, ...previous]);
      setUploadTitle(''); setUploadTopic(''); setFile(null); setActiveForm(null);
      if (fileInput.current) fileInput.current.value = '';
    } catch (err) { setError(err.message); } finally { setUploading(false); }
  };
  const remove = async (resource) => {
    if (!window.confirm(`Remove ${resource.title}?`)) return;
    try { const response = await fetch(`${API}/${resource._id}`, { method: 'DELETE', credentials: 'include' }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setResources((previous) => previous.filter((item) => item._id !== resource._id)); if (preview?._id === resource._id) setPreview(null); }
    catch (err) { setError(err.message); }
  };
  const startEdit = (resource) => {
    setEditing(resource);
    setEditForm({ title: resource.title, topic: resource.topic, content: resource.content || '', url: resource.url || '' });
    setError('');
  };
  const update = async (event) => {
    event.preventDefault(); setUpdating(true); setError('');
    try {
      const response = await fetch(`${API}/${editing._id}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      setResources((previous) => previous.map((item) => item._id === editing._id ? data.resource : item));
      if (preview?._id === editing._id) setPreview(data.resource);
      setEditing(null);
    } catch (err) { setError(err.message); } finally { setUpdating(false); }
  };
  const shown = resources.filter((resource) => `${resource.title} ${resource.topic} ${resource.content}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="knowledge-page"><div className="career-page-heading"><div><h1>Knowledge Hub</h1><p>Save notes, links and documents to revisit during interview practice.</p></div></div>
    {error && <p role="alert" className="practice-error">{error}</p>}
    <div className="knowledge-create-actions">
      <button type="button" className="practice-primary" aria-expanded={activeForm === 'file'} aria-controls="knowledge-file-form" onClick={() => setActiveForm(activeForm === 'file' ? null : 'file')}>Create file upload</button>
      <button type="button" className="practice-primary" aria-expanded={activeForm === 'resource'} aria-controls="knowledge-resource-form" onClick={() => setActiveForm(activeForm === 'resource' ? null : 'resource')}>Create note or link</button>
    </div>
    {activeForm === 'file' && <form id="knowledge-file-form" onSubmit={uploadFile} className="practice-card knowledge-form knowledge-upload"><div><h2>Upload a file</h2><p className="practice-muted">Add a document to your Knowledge Hub for interview practice.</p></div><div className="practice-grid"><label>Document title<input required maxLength="160" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} /></label><label>Topic<input required maxLength="100" placeholder="e.g. React, system design" value={uploadTopic} onChange={(e) => setUploadTopic(e.target.value)} /></label><label>Choose file<input ref={fileInput} required type="file" accept=".txt,.md,.csv,.pdf,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label></div><p className="practice-muted">TXT, MD, CSV, PDF or DOCX · 5 MB maximum</p><button type="submit" disabled={uploading} className="practice-primary">{uploading ? 'Uploading...' : 'Upload file'}</button><button type="button" disabled={uploading} onClick={() => setActiveForm(null)}>Cancel</button></form>}
    {activeForm === 'resource' && <form id="knowledge-resource-form" onSubmit={submit} className="practice-card knowledge-form"><h2>Add a note or link</h2><div className="practice-grid"><label>Title<input required maxLength="160" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label><label>Topic<input required maxLength="100" placeholder="e.g. React, system design" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /></label><label>Type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="note">Note</option><option value="link">Link</option></select></label></div>
      {form.type === 'link' && <label>Resource URL<input required type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></label>}
      <label>{form.type === 'note' ? 'Note content' : 'Your notes about this link (used for practice questions)'}<textarea required={form.type === 'note'} rows="5" maxLength="20000" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></label>
      <button disabled={saving} className="practice-primary">{saving ? 'Saving...' : 'Save resource'}</button><button type="button" disabled={saving} onClick={() => setActiveForm(null)}>Cancel</button></form>}
    <section className="practice-card"><div className="practice-section-head"><h2>My resources ({resources.length})</h2><input aria-label="Search resources" placeholder="Search resources..." value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      {shown.length ? <div className="resource-list">{shown.map((resource) => <article key={resource._id}><div><span className="practice-badge">{resource.type}</span>{resource.type === 'file' ? <button type="button" className="resource-open" onClick={() => setPreview(resource)}>{resource.title} ↗</button> : <h3>{resource.title}</h3>}<p>{resource.topic}</p><small>{resource.content ? `${resource.content.slice(0, 200)}${resource.content.length > 200 ? '…' : ''}` : ''}</small>{resource.type === 'link' && <a href={resource.url} target="_blank" rel="noopener noreferrer">Open link ↗</a>}{resource.type === 'file' && <a href={`${API}/${resource._id}/file`}>Download original ↧</a>}</div><div className="resource-actions"><button type="button" onClick={() => startEdit(resource)}>Edit</button><button type="button" onClick={() => remove(resource)}>Remove</button></div></article>)}</div> : <p className="practice-muted">No matching resources yet.</p>}</section>
    {editing && <div className="knowledge-preview-backdrop" onClick={() => setEditing(null)}><section className="knowledge-preview knowledge-edit" role="dialog" aria-modal="true" aria-labelledby="knowledge-edit-title" onClick={(event) => event.stopPropagation()}><div className="knowledge-preview-head"><div><span className="practice-badge">{editing.type}</span><h2 id="knowledge-edit-title">Edit resource</h2></div><button type="button" aria-label="Close editor" onClick={() => setEditing(null)}>✕</button></div><form onSubmit={update} className="practice-form"><label>Title<input required maxLength="160" value={editForm.title} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} /></label><label>Topic<input required maxLength="100" value={editForm.topic} onChange={(event) => setEditForm({ ...editForm, topic: event.target.value })} /></label>{editing.type === 'link' && <label>Resource URL<input required type="url" value={editForm.url} onChange={(event) => setEditForm({ ...editForm, url: event.target.value })} /></label>}{editing.type !== 'file' && <label>{editing.type === 'note' ? 'Note content' : 'Your notes about this link'}<textarea required={editing.type === 'note'} rows="6" maxLength="20000" value={editForm.content} onChange={(event) => setEditForm({ ...editForm, content: event.target.value })} /></label>}{editing.type === 'file' && <p className="practice-muted">The original file stays the same. You can update its title and topic here.</p>}{error && <p role="alert" className="practice-error">{error}</p>}<div className="knowledge-preview-actions"><button type="button" onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="practice-primary" disabled={updating}>{updating ? 'Updating...' : 'Update resource'}</button></div></form></section></div>}
    {preview && <div className="knowledge-preview-backdrop" onClick={() => setPreview(null)}><section className="knowledge-preview" role="dialog" aria-modal="true" aria-labelledby="knowledge-preview-title" onClick={(event) => event.stopPropagation()}><div className="knowledge-preview-head"><div><span className="practice-badge">Document</span><h2 id="knowledge-preview-title">{preview.title}</h2><p>{preview.fileName} · {preview.topic}</p></div><button type="button" aria-label="Close document preview" onClick={() => setPreview(null)}>✕</button></div>{preview.fileName?.toLowerCase().endsWith('.pdf') ? <iframe className="knowledge-preview-pdf" title={`${preview.title} PDF`} src={`${API}/${preview._id}/file?view=1`} /> : <div className="knowledge-preview-content">{preview.content || 'No text preview is available for this document.'}</div>}<div className="knowledge-preview-actions"><a href={`${API}/${preview._id}/file`}>Download original ↧</a><button type="button" onClick={() => setPreview(null)}>Close</button></div></section></div>}
  </div>;
}
