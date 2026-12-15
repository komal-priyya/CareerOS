require('dotenv').config();
const crypto = require('crypto');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../src/models/UserModel');
const Session = require('../src/models/PracticeSession');
const Resource = require('../src/models/KnowledgeResource');

async function main() {
  const email = `interview-smoke-${crypto.randomUUID()}@example.invalid`;
  let user;
  try {
    await mongoose.connect(process.env.MONGO_URI);
    user = await User.create({ name: 'Interview Smoke Test', email, password: crypto.randomUUID() });
    const cookie = `token=${jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY)}`;
    const call = async (path, method = 'GET', body) => {
      const response = await fetch(`http://localhost:5000/api/interview-practice${path}`, { method, headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const data = await response.json();
      if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${data.message}`);
      return data;
    };
    const started = await call('/sessions/start', 'POST', { topic: 'React', source: 'bank', interviewType: 'technical', difficulty: 'beginner', durationMinutes: 10, count: 3 });
    if (started.session.answers.length !== 3) throw new Error('Expected three practice questions');
    if (started.session.answers.some((item) => item.sourceType !== 'bank' || !item.sourceUrl || item.reviewPoints.length < 3)) throw new Error('Bank source or review guide was not saved');
    const id = started.session._id;
    await call(`/sessions/${id}`, 'PATCH', { index: 0, currentIndex: 1, answer: 'A component renders UI from props and state.' });
    const paused = await call(`/sessions/${id}/pause`, 'POST');
    if (paused.session.status !== 'paused') throw new Error('Pause failed');
    const resumed = await call(`/sessions/${id}/resume`, 'POST');
    if (resumed.session.status !== 'in_progress') throw new Error('Resume failed');
    const completed = await call(`/sessions/${id}/complete`, 'POST');
    if (completed.session.status !== 'completed' || completed.session.answers[0].answer !== 'A component renders UI from props and state.') throw new Error('Session completion or saved answer failed');
    console.log('Interview practice smoke test passed');

    const examples = [
      ['A closure', 'is a function bundled with access to its lexical environment.'],
      ['An HTTP method', 'is a token that indicates the purpose of an HTTP request.'],
      ['A React component', 'is a reusable piece of the user interface.'],
    ];
    const document = examples.map(([term, definition]) => `${term} ${definition}`).join('\n\n');
    const fileName = 'sample-interview-definitions.txt';
    const form = new FormData();
    form.set('topic', 'Web fundamentals');
    form.set('file', new Blob([document], { type: 'text/plain' }), fileName);
    const knowledge = 'http://localhost:5000/api/knowledge';
    const upload = await fetch(`${knowledge}/upload`, { method: 'POST', headers: { Cookie: cookie }, body: form });
    const uploaded = await upload.json();
    assert.equal(upload.status, 201, uploaded.message);
    const resourceId = uploaded.resource._id;
    const list = await fetch(`${knowledge}/practice-files`, { headers: { Cookie: cookie } });
    assert.equal(list.status, 200);
    assert.ok((await list.json()).files.some((file) => file._id === resourceId && file.fileName === fileName));
    const { session } = await call('/sessions/start', 'POST', {
      source: 'documents', resourceId, topic: 'Web fundamentals',
      interviewType: 'technical', difficulty: 'beginner', durationMinutes: 10, count: 3,
    });
    const checkAnswers = (answers) => {
      assert.equal(answers.length, examples.length);
      for (const [index, [term, definition]] of examples.entries()) {
        const item = answers[index];
        assert.ok(item.question.includes(`___ ${definition}`), item.question);
        assert.deepEqual(item.reviewPoints, [term]);
        assert.equal(item.excerpt, `${term} ${definition}`);
        assert.equal(item.sourceTitle, fileName);
        assert.equal(item.resourceId, resourceId);
      }
    };
    checkAnswers(session.answers);
    for (const [index, [term]] of examples.entries()) {
      await call(`/sessions/${session._id}`, 'PATCH', {
        index, currentIndex: Math.min(index + 1, examples.length - 1), answer: term,
      });
    }
    await call(`/sessions/${session._id}/complete`, 'POST');
    const history = await call('/sessions');
    const saved = history.sessions.find((item) => item._id === session._id);
    assert.equal(saved.status, 'completed');
    checkAnswers(saved.answers);
    assert.deepEqual(saved.answers.map((item) => item.answer), examples.map(([term]) => term));
    console.log(`Document practice smoke test passed. Verified answers: ${examples.map(([term]) => term).join(', ')}`);
  } finally {
    if (user) {
      await Session.deleteMany({ user: user._id });
      await Resource.deleteMany({ user: user._id });
      await User.deleteOne({ _id: user._id });
    }
    await mongoose.disconnect();
  }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
