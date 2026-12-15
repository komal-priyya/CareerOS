import { useEffect, useRef, useState } from 'react';

const API = 'http://localhost:5000/api';
const HISTORY_KEY = 'careeros:ai-mentor-history';
const USER_KEY = 'careeros:ai-mentor-user';

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null');
    if (Array.isArray(value?.chats)) return value.chats;
    if (Array.isArray(value?.messages) && value.messages.length) return [{ id: `legacy-${Date.now()}`, title: value.messages.find((item) => item.role === 'user')?.text?.slice(0, 48) || 'Previous chat', updatedAt: new Date().toISOString(), messages: value.messages }];
    return [];
  } catch { return []; }
}

function chatTitle(messages) {
  return messages.find((item) => item.role === 'user')?.text?.slice(0, 48) || 'New chat';
}

function saveHistoryForUser(userId, chats) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify({ userId, chats }));
}

export default function AiMentor() {
  const [documents, setDocuments] = useState([]);
  const [userId, setUserId] = useState('');
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    fetch(`${API}/auth/profile`, { credentials: 'include' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load your account');
        const id = data.data?._id || data.data?.id || data.user?._id || data._id || data.id;
        if (!id) throw new Error('Unable to identify your account');
        const storedUser = localStorage.getItem(USER_KEY);
        const stored = readHistory();
        if (storedUser && storedUser !== id) {
          localStorage.setItem(USER_KEY, id);
          setChats([]);
          setActiveChatId(null);
          setMessages([]);
        } else {
          setChats(stored);
          const active = stored[0] || null;
          setActiveChatId(active?.id || null);
          setMessages(active?.messages || []);
        }
        setUserId(id);
      })
      .catch((loadError) => setError(loadError.message));
    fetch(`${API}/knowledge/practice-files`, { credentials: 'include' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load Knowledge Hub files');
        setDocuments(data.files);
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  useEffect(() => {
    if (!userId) return;
    const next = chats.map((chat) => chat.id === activeChatId
      ? { ...chat, title: chatTitle(messages), messages, updatedAt: new Date().toISOString() }
      : chat);
    if (activeChatId && !next.some((chat) => chat.id === activeChatId) && messages.length) {
      next.unshift({ id: activeChatId, title: chatTitle(messages), messages, updatedAt: new Date().toISOString() });
    }
    setChats(next);
    saveHistoryForUser(userId, next);
  }, [messages, userId, activeChatId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  async function ask(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || busy) return;
    setQuestion('');
    setError('');
    setBusy(true);
    const chatId = activeChatId || `chat-${Date.now()}`;
    if (!activeChatId) setActiveChatId(chatId);
    setMessages((previous) => [...previous, { role: 'user', text: prompt }]);
    try {
      const response = await fetch(`${API}/mentor/ask`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: prompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to answer this question');
      setMessages((previous) => [...previous, { role: 'mentor', text: data.answer, sources: data.sources, generated: data.generated, mode: data.mode }]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function startNewChat() {
    if (busy) return;
    setActiveChatId(null);
    setMessages([]);
    setQuestion('');
    setError('');
  }

  function openChat(chat) {
    if (busy) return;
    setActiveChatId(chat.id);
    setMessages(chat.messages || []);
    setQuestion('');
    setError('');
  }

  function removeChat(event, chatId) {
    event.stopPropagation();
    const remaining = chats.filter((chat) => chat.id !== chatId);
    setChats(remaining);
    if (userId) saveHistoryForUser(userId, remaining);
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  }

  return <div className="mentor-page">
    <div className="career-page-heading"><div><h1>AI Mentor</h1><p>Ask questions about your Knowledge Hub documents. GSoC questions also include relevant official resources.</p></div><button type="button" onClick={startNewChat} disabled={busy}>＋ New chat</button></div>
    <div className="mentor-layout"><aside className="mentor-history"><div className="mentor-history-heading"><h2>Chat history</h2><span>{chats.length}</span></div>{chats.length ? <ul>{chats.map((chat) => <li key={chat.id}><button type="button" className={chat.id === activeChatId ? 'active' : ''} onClick={() => openChat(chat)} disabled={busy}><strong>{chat.title}</strong><small>{new Date(chat.updatedAt).toLocaleDateString()}</small></button><button type="button" aria-label={`Delete ${chat.title}`} onClick={(event) => removeChat(event, chat.id)} disabled={busy}>×</button></li>)}</ul> : <p className="practice-muted">Your conversations will appear here.</p>}</aside>
      <section className="mentor-chat" aria-label="Mentor conversation">
        {messages.length === 0 ? <div className="mentor-welcome"><span className="mentor-spark">✧</span>
          <h2>What are you working on?</h2>
          <p>Ask about your notes and uploaded files, or get GSoC guidance with official resources.</p>
          <div className="mentor-suggestions">{['Summarize my study notes', 'How do I start contributing to GSoC?', 'What should I review next?'].map((suggestion) => <button type="button" key={suggestion} onClick={() => setQuestion(suggestion)}>{suggestion}<span>↗</span>
          </button>)}</div></div> : <div className="mentor-messages">{messages.map((message, index) => <article className={`mentor-message ${message.role}`} key={`${message.role}-${index}`}><div className="mentor-avatar">{message.role === 'user' ? 'You' : '✧'}</div><div className="mentor-message-body">
            <strong>{message.role === 'user' ? 'You' : 'AI Mentor'}</strong>{message.role === 'mentor' && <small className="mentor-answer-mode">{message.mode === 'gsoc' ? 'GSoC guidance · Knowledge Hub checked' : message.generated ? 'AI answer based on your documents' : 'Source passages · add OPENAI_API_KEY for generated answers'}</small>}<p>{message.text}</p>{message.sources?.length > 0 && <div className="mentor-sources"><h3>{message.mode === 'gsoc' ? 'Knowledge Hub matches' : 'Sources from your Knowledge Hub'}</h3>{message.sources.map((source, sourceIndex) => <article className="mentor-source" key={`${source.resourceId || source.url}-${source.excerpt || source.title}`}><div><strong>[{sourceIndex + 1}] {source.title}</strong><span>{source.page ? `Page ${source.page}` : source.topic}</span></div>{source.excerpt && <p>{source.excerpt}</p>}{source.fileUrl && <a href={`http://localhost:5000${source.fileUrl}`} target="_blank" rel="noreferrer">{source.page ? `Open page ${source.page} ↗` : 'Open source ↗'}</a>}{source.url && <a href={source.url} target="_blank" rel="noreferrer">Open official resource ↗</a>}
            </article>)}</div>}</div></article>)}{busy && <div className="mentor-loading"><span className="mentor-avatar">✧</span><span>Searching your documents…</span></div>}<div ref={endRef} /></div>}
        {error && <p className="practice-error" role="alert">{error}</p>}
        <form className="mentor-composer" onSubmit={ask}><label className="sr-only" htmlFor="mentor-question">Ask AI Mentor</label><textarea id="mentor-question" rows="2" maxLength="1000" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about your notes and documents..." onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); }
        }} /><button className="practice-primary" type="submit" disabled={busy || !question.trim()} aria-label="Send question">{busy ? '…' : '↑'}</button>
          <small>Enter to send · Shift + Enter for a new line</small></form>
      </section>
      <aside className="mentor-library"><h2>Your Knowledge Hub</h2><p className="practice-muted">The mentor searches these uploaded files.</p>{documents.length ? <ul>{documents.map((document) => <li key={document._id}><span className="mentor-file-icon">▤</span><span><strong>{document.title}</strong><small>{document.fileName} · {document.topic}</small></span></li>)}</ul> : <div className="mentor-no-files"><span>▤</span><p>No uploaded files yet</p><a href="/knowledge_hub">Add files in Knowledge Hub →</a></div>}</aside>
    </div>
  </div>;
}
