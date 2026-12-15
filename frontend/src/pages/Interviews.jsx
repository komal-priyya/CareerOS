import { useEffect, useRef, useState } from 'react';

const API = 'http://localhost:5000/api/interview-practice';
const PRACTICE_FILES = 'http://localhost:5000/api/knowledge/practice-files';
const blankVideo = { title: '', url: '', topic: '', notes: '' };
const initialSettings = { topic: 'React', source: 'bank', interviewType: 'technical', difficulty: 'intermediate', durationMinutes: 20, count: 3, resourceId: '' };
const request = async (url, options) => { const response = await fetch(url, { credentials: 'include', ...options }); const data = await response.json(); if (!response.ok) { const error = new Error(data.message || 'Request failed'); error.data = data; throw error; } return data; };
const jsonOptions = (method, value) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
const draftKey = 'careerOS-interview-draft';

export default function Interviews() {
  const [tab, setTab] = useState('practice');
  const [settings, setSettings] = useState(initialSettings);
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState('');
  const documentPractice = ['documents', 'gemini-documents'].includes(settings.source);
  const [active, setActive] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [videos, setVideos] = useState([]);
  const [video, setVideo] = useState(blankVideo);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [now, setNow] = useState(0);
  const saveTimer = useRef(null);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    if (!documentPractice) return;
    let cancelled = false;
    request(PRACTICE_FILES).then(({ files }) => {
      if (!cancelled) { setFiles(files); setFileError(''); }
    }).catch((error) => {
      if (!cancelled) setFileError(error.message);
    });
    return () => { cancelled = true; };
  }, [documentPractice]);

  useEffect(() => {
    Promise.allSettled([request(`${API}/videos`), request(`${API}/sessions`), request(`${API}/sessions/current`)]).then(([videoResult, sessionResult, currentResult]) => {
      if (videoResult.status === 'fulfilled') setVideos(videoResult.value.videos);
      if (sessionResult.status === 'fulfilled') {
        const list = sessionResult.value.sessions;
        setSessions(list);
        const unfinished = currentResult.status === 'fulfilled' ? currentResult.value.session : list.find((item) => item.status === 'in_progress' || item.status === 'paused');
        if (unfinished) {
          try {
            const draft = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
            if (draft?.sessionId === unfinished._id && unfinished.answers[draft.index]) unfinished.answers[draft.index].answer = draft.answer;
          } catch { /* A corrupt local draft cannot block the server copy. */ }
          setActive(unfinished); setNow(Date.now());
        }
      }
      if (videoResult.status === 'rejected' || sessionResult.status === 'rejected' || currentResult.status === 'rejected') setError('Some practice data could not be loaded.');
    });
    return () => clearTimeout(saveTimer.current);
  }, []);
  useEffect(() => { if (active?.status !== 'in_progress') return undefined; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [active]);

  const saveAnswer = async (session, index, answer, currentIndex = index) => {
    setSaveState('Saving...');
    saveQueue.current = saveQueue.current.catch(() => {}).then(() => request(`${API}/sessions/${session._id}`, jsonOptions('PATCH', { index, answer, currentIndex })));
    await saveQueue.current;
    const draft = sessionStorage.getItem(draftKey);
    let newerDraft = false;
    if (draft) {
      try { const parsed = JSON.parse(draft); if (parsed.sessionId === session._id && parsed.index === index && parsed.answer === answer) sessionStorage.removeItem(draftKey); else newerDraft = true; }
      catch { sessionStorage.removeItem(draftKey); }
    }
    setSaveState(newerDraft ? 'Unsaved changes' : 'Saved');
  };
  const start = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const data = await request(`${API}/sessions/start`, jsonOptions('POST', settings));
      setActive(data.session); setSessions((previous) => [data.session, ...previous]); setNow(Date.now()); setShowGuide(false);
      if (settings.source === 'general') setMessage('General practice started. These questions have no verified reference answers.');
      else if (settings.source.startsWith('gemini-')) setMessage('Gemini generated this practice set. Check its evidence against the source; it is not independently verified.');
      else if (data.fewerThanRequested || (settings.source === 'bank' && data.session.answers.length < settings.count)) setMessage(`Found ${data.session.answers.length} question${data.session.answers.length === 1 ? '' : 's'} for this topic. Only available questions were included.`);
    } catch (err) { if (err.data?.session) setActive(err.data.session); setError(err.message); } finally { setBusy(false); }
  };
  const changeAnswer = (value) => {
    if (!active) return;
    const index = active.currentIndex;
    const updated = { ...active, answers: active.answers.map((item, position) => position === index ? { ...item, answer: value } : item) };
    setActive(updated); setSaveState('Unsaved changes');
    sessionStorage.setItem(draftKey, JSON.stringify({ sessionId: active._id, index, answer: value }));
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveAnswer(updated, index, value).catch(() => { setSaveState('Save failed'); setError('Could not autosave. Your answer is kept in this browser tab.'); }), 800);
  };
  const move = async (nextIndex) => {
    if (!active || nextIndex < 0 || nextIndex >= active.answers.length) return;
    clearTimeout(saveTimer.current); setBusy(true); setError('');
    try {
      await saveAnswer(active, active.currentIndex, active.answers[active.currentIndex].answer || '', nextIndex);
      setActive({ ...active, currentIndex: nextIndex }); setShowGuide(false);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const finish = async () => {
    if (!active) return;
    clearTimeout(saveTimer.current); setBusy(true); setError('');
    try {
      await saveAnswer(active, active.currentIndex, active.answers[active.currentIndex].answer || '');
      const data = await request(`${API}/sessions/${active._id}/complete`, { method: 'POST' });
      setSessions((previous) => previous.map((item) => item._id === data.session._id ? data.session : item));
      setActive(null); sessionStorage.removeItem(draftKey); setMessage('Session completed. Review your answers and source passages in History.');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const pause = async () => {
    if (!active) return;
    clearTimeout(saveTimer.current); setBusy(true); setError('');
    try {
      await saveAnswer(active, active.currentIndex, active.answers[active.currentIndex].answer || '');
      const data = await request(`${API}/sessions/${active._id}/pause`, { method: 'POST' });
      setActive(data.session); setSessions((previous) => previous.map((item) => item._id === data.session._id ? data.session : item));
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const resume = async () => {
    if (!active) return;
    setBusy(true); setError('');
    try {
      const data = await request(`${API}/sessions/${active._id}/resume`, { method: 'POST' });
      setActive(data.session); setSessions((previous) => previous.map((item) => item._id === data.session._id ? data.session : item)); setNow(Date.now());
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const saveVideo = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { const data = await request(`${API}/videos`, jsonOptions('POST', video)); setVideos((previous) => [data.video, ...previous]); setVideo(blankVideo); setMessage('Video link saved.'); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const removeVideo = async (item) => {
    if (!window.confirm(`Remove ${item.title}?`)) return;
    try { await request(`${API}/videos/${item._id}`, { method: 'DELETE' }); setVideos((previous) => previous.filter((videoItem) => videoItem._id !== item._id)); }
    catch (err) { setError(err.message); }
  };

  const completed = sessions.filter((item) => item.status !== 'in_progress');
  const current = active?.answers[active.currentIndex];
  const remaining = active ? Math.max(0, active.durationMinutes * 60 - (active.elapsedSeconds || 0) - (active.status === 'in_progress' && now ? Math.floor((now - new Date(active.resumedAt || active.createdAt).getTime()) / 1000) : 0)) : 0;
  const clock = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
  return <div className="practice-page"><div className="career-page-heading"><div><h1>Interview Practice</h1><p>Practice one question at a time. Review your answer against the source; correctness is not verified automatically.</p></div></div>
    <div className="practice-tabs" role="tablist" aria-label="Interview practice sections">{[['practice', 'Practice'], ['videos', `Saved videos (${videos.length})`], ['history', `History (${completed.length})`]].map(([value, label]) => <button type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} key={value} onClick={() => { setTab(value); setError(''); setMessage(''); }}>{label}</button>)}</div>
    {error && <p role="alert" className="practice-error">{error}</p>}{message && <p role="status" className="practice-success">{message}</p>}
    {tab === 'practice' && (active?.status === 'paused' ? <section className="practice-card practice-session"><h2>Session paused</h2><p className="practice-muted">{active.topic} · Question {active.currentIndex + 1} of {active.answers.length} · {clock} remaining</p><button type="button" className="practice-primary" disabled={busy} onClick={resume}>{busy ? 'Resuming...' : 'Resume practice'}</button></section> : active && current ? <section className="practice-card practice-session"><div className="practice-session-top"><div><span className="practice-badge">{active.interviewType} · {active.difficulty}</span><h2>{active.topic}</h2><p className="practice-muted">Question {active.currentIndex + 1} of {active.answers.length} · {saveState || 'Answers save automatically'}</p></div><div className="practice-clock" aria-label="Time remaining">{clock}</div></div><div className="practice-progress"><span style={{ width: `${((active.currentIndex + 1) / active.answers.length) * 100}%` }} /></div><div className="question-meta"><span className="practice-badge">{current.sourceType === 'gemini' ? (current.sourceTitle.includes('Google Search') ? 'Gemini + Google Search' : 'Gemini generated') : current.sourceType === 'bank' ? 'Question bank' : current.sourceType === 'knowledge' ? 'My Knowledge Hub' : current.sourceType === 'internet' ? 'Internet' : 'General practice'}</span><span>{current.sourceTitle}</span></div><h3 className="practice-question">{current.question}</h3>{active.source !== "documents" && current.excerpt && <details className="practice-source"><summary>Review source passage</summary><p>{current.excerpt}</p></details>}{current.sourceUrl && <a className="practice-link" href={current.sourceUrl} target="_blank" rel="noopener noreferrer">Read source ↗</a>}<label className="practice-answer">Your answer<textarea rows="8" maxLength="10000" disabled={busy} value={current.answer || ''} onChange={(event) => changeAnswer(event.target.value)} placeholder={active.source === "documents" ? "Enter the missing term" : "Structure your answer and include a concrete example..."} /></label>{current.reviewPoints?.length > 0 && <div className="practice-guide"><button type="button" disabled={!current.answer?.trim()} onClick={() => setShowGuide(!showGuide)}>{showGuide ? "Hide answer guide" : "Compare with answer guide"}</button>{showGuide && <div><h4>{active.source === "documents" ? "Answer from the document" : "Points to check in your answer"}</h4><ul>{current.reviewPoints.map((point) => <li key={point}>{point}</li>)}</ul>{active.source === "documents" && <blockquote>{current.excerpt}</blockquote>}</div>}</div>}<div className="practice-session-actions"><button type="button" disabled={busy || active.currentIndex === 0} onClick={() => move(active.currentIndex - 1)}>← Previous</button><button type="button" disabled={busy} onClick={() => changeAnswer('')}>Retry answer</button><button type="button" disabled={busy || active.currentIndex === active.answers.length - 1} onClick={() => move(active.currentIndex + 1)}>Skip / Next →</button><button type="button" disabled={busy} onClick={pause}>Pause</button><button type="button" disabled={busy} className="practice-primary" onClick={finish}>{busy ? 'Saving...' : 'Finish session'}</button></div>{remaining === 0 && <p className="practice-muted">Time is up. You can still finish your answers or complete the session.</p>}</section> : <div><section className="practice-card"><h2>Start a practice session</h2><p className="practice-muted">Set the role or topic, question style, and target duration.</p><form onSubmit={start} className="practice-form">{!documentPractice && <label>Role or topic<input required minLength="2" maxLength="100" placeholder="e.g. React, JavaScript, HTTP" value={settings.topic} onChange={(event) => setSettings({ ...settings, topic: event.target.value })} /></label>}<label>Question source<select value={settings.source} onChange={(event) => setSettings({ ...settings, source: event.target.value, resourceId: "", interviewType: ["bank", "documents", "gemini-documents", "gemini-general"].includes(event.target.value) ? "technical" : settings.interviewType })}><option value="documents">Document practice (rule based)</option><option value="gemini-documents">Gemini + selected document</option><option value="bank">Reviewed question bank</option><option value="gemini-general">Gemini generated (reviewed topics)</option><option value="gemini-internet">Gemini + Google Search</option><option value="gemini-both">Gemini Search + my Knowledge Hub</option><option value="both">Internet + my Knowledge Hub (Wikipedia)</option><option value="knowledge">My Knowledge Hub</option><option value="internet">Internet</option><option value="general">General practice (offline)</option></select></label>{documentPractice && <label>Document<select required value={settings.resourceId || ''} onChange={(event) => {
      const file = files.find((item) => item._id === event.target.value);
      setSettings({ ...settings, resourceId: event.target.value, topic: file?.topic?.length >= 2 ? file.topic : 'Document practice', difficulty: 'beginner' });
    }}><option value="">Choose a Knowledge Hub file</option>{files.map((file) => <option key={file._id} value={file._id}>{file.title} ({file.fileName})</option>)}</select>{fileError && <span role="alert">{fileError}</span>}</label>}{!documentPractice && <><label>Interview type<select value={settings.interviewType} onChange={(event) => setSettings({ ...settings, interviewType: event.target.value, source: event.target.value === "behavioral" && settings.source === "bank" ? "general" : settings.source })}><option value="technical">Technical</option><option value="behavioral">Behavioral</option></select></label><label>Difficulty<select value={settings.difficulty} onChange={(event) => setSettings({ ...settings, difficulty: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label></>}<label>Target duration<select value={settings.durationMinutes} onChange={(event) => setSettings({ ...settings, durationMinutes: Number(event.target.value) })}><option value="10">10 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option></select></label><label>Number of questions<input type="number" min="1" max="100" required value={settings.count} onChange={(event) => setSettings({ ...settings, count: Math.max(1, Math.min(100, Number(event.target.value) || 1)) })} /><small>Choose any count from 1 to 100 per session.</small></label><button className="practice-primary" disabled={busy}>{busy ? 'Preparing...' : 'Start practice'}</button></form></section></div>)}
    {tab === 'videos' && <div className="practice-layout"><form onSubmit={saveVideo} className="practice-card practice-form"><h2>Save a video</h2><p className="practice-muted">Keep a YouTube or Instagram interview video link for later.</p><label>Title<input required maxLength="160" value={video.title} onChange={(event) => setVideo({ ...video, title: event.target.value })} /></label><label>Video link<input required type="url" placeholder="https://youtube.com/..." value={video.url} onChange={(event) => setVideo({ ...video, url: event.target.value })} /></label><label>Topic<input maxLength="100" value={video.topic} onChange={(event) => setVideo({ ...video, topic: event.target.value })} /></label><label>Why I saved it<textarea rows="3" maxLength="2000" value={video.notes} onChange={(event) => setVideo({ ...video, notes: event.target.value })} /></label><button className="practice-primary" disabled={busy}>{busy ? 'Saving...' : 'Save video link'}</button></form><section className="practice-card"><h2>Saved videos</h2>{videos.length ? <div className="resource-list">{videos.map((item) => <article key={item._id}><div><h3>{item.title}</h3><p>{item.topic}</p>{item.notes && <small>{item.notes}</small>}<a href={item.url} target="_blank" rel="noopener noreferrer">Watch video ↗</a></div><button type="button" onClick={() => removeVideo(item)}>Remove</button></article>)}</div> : <p className="practice-muted">No saved videos yet.</p>}</section></div>}
    {tab === 'history' && <section className="practice-card"><h2>Practice history</h2>{completed.length ? <div className="session-list">{completed.map((session) => <details key={session._id}><summary><strong>{session.topic}</strong><span>{new Date(session.completedAt || session.createdAt).toLocaleDateString('en-IN')} · {session.answers.length} questions</span></summary>{session.answers.map((item, index) => <div className="session-answer" key={index}><h3>{item.question}</h3><p>{item.answer || 'Skipped.'}</p>{item.excerpt && <small>Source passage: {item.excerpt}</small>}{item.reviewPoints?.length > 0 && <div className="practice-guide"><strong>Answer guide</strong><ul>{item.reviewPoints.map((point) => <li key={point}>{point}</li>)}</ul></div>}<small>Source: {item.sourceUrl ? <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceTitle} ↗</a> : item.sourceTitle}</small></div>)}</details>)}</div> : <p className="practice-muted">No completed practice sessions yet.</p>}</section>}
  </div>;
}






