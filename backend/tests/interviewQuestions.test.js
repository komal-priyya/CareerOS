const test = require('node:test');
const assert = require('node:assert/strict');
const Resource = require('../src/models/KnowledgeResource');
const { buildQuestions } = require('../src/services/interviewQuestions');

test('uploaded document questions use exact answers from the selected owned file', async (t) => {
  const resourceId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439000';
  const definition = 'A closure is a function bundled with access to its lexical environment.';
  const findOne = t.mock.method(Resource, 'findOne', () => ({ select: () => ({
    lean: async () => ({
      _id: resourceId,
      fileName: 'JavaScript notes.md',
      content: `# Closures\n${definition}\n\nAliasing is another name for the same example.\n\nRenaming is another name for the same example.\n\nIt is a statement that requires more context.`,
    }),
  }) }));
  const result = await buildQuestions({ userId, resourceId, source: 'documents', count: 3 });
  assert.deepEqual(findOne.mock.calls[0].arguments[0], { _id: resourceId, user: userId, type: 'file' });
  assert.equal(result.questions.length, 1);
  assert.equal(result.fewerThanRequested, true);
  assert.deepEqual(result.questions[0].reviewPoints, ['A closure']);
  assert.equal(result.questions[0].excerpt, definition);
  assert.equal(result.questions[0].sourceTitle, 'JavaScript notes.md');
  assert.ok(result.questions[0].question.includes('___ is a function'));

  findOne.mock.mockImplementation(() => ({ select: () => ({ lean: async () => null }) }));
  const missing = await buildQuestions({ userId, resourceId, source: 'documents', count: 3 });
  assert.deepEqual(missing.questions, []);
});

test('bank questions have distinct IDs, source links, and review points', async () => {
  const result = await buildQuestions({ topic: 'React', source: 'bank', type: 'technical', difficulty: 'beginner', count: 3 });
  assert.equal(result.questions.length, 3);
  assert.equal(new Set(result.questions.map((item) => item.questionId)).size, 3);
  assert.ok(result.questions.every((item) => item.sourceType === 'bank' && item.sourceUrl.startsWith('https://react.dev/') && item.reviewPoints.length >= 3));
});

test('bank does not invent questions for unsupported topics', async () => {
  const result = await buildQuestions({ topic: 'Kubernetes', source: 'bank', type: 'technical', difficulty: 'advanced', count: 3 });
  assert.equal(result.questions.length, 0);
});

test('questions use matching source passages and varied prompts', async () => {
  const originalFind = Resource.find;
  Resource.find = () => ({ select: () => ({ lean: async () => [
    { _id: '507f1f77bcf86cd799439011', title: 'Database indexing', topic: 'databases', type: 'note', content: 'A database index speeds up reads by storing keys in a searchable structure.\n\nIndexes improve lookup performance but add write overhead and storage cost.' },
    { _id: '507f1f77bcf86cd799439012', title: 'Cooking basics', topic: 'food', type: 'note', content: 'Ingredients need preparation before a recipe is started. This passage is irrelevant to database interviews.' },
  ] }) });
  try {
    const result = await buildQuestions({ userId: '507f1f77bcf86cd799439000', topic: 'databases', source: 'knowledge', type: 'technical', difficulty: 'advanced', count: 3 });
    assert.ok(result.questions.length > 0);
    assert.ok(result.questions.every((item) => item.sourceTitle === 'Database indexing'));
    assert.ok(result.questions[0].excerpt.includes('database index'));
    assert.notEqual(result.questions[0].question, result.questions[1].question);
  } finally { Resource.find = originalFind; }
});

test('general practice works without network or knowledge resources', async () => {
  const result = await buildQuestions({ userId: '507f1f77bcf86cd799439000', topic: 'React', source: 'general', type: 'technical', difficulty: 'beginner', count: 5 });
  assert.equal(result.questions.length, 5);
  assert.ok(result.questions.every((item) => item.sourceType === 'general' && !item.sourceUrl));
  assert.equal(new Set(result.questions.map((item) => item.question)).size, 5);
});

test('internet search uses broad web results and keeps direct source URLs', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => ({ web: { results: [
    { title: 'React documentation', url: 'https://react.dev/learn', description: 'React is a software library for user interfaces.' },
    { title: 'Reactance physics', url: 'https://physics.example/reactance', description: 'Reactance is a physics property unrelated to the React library.' },
  ] } }) });
  try {
    const result = await buildQuestions({ userId: '507f1f77bcf86cd799439000', topic: 'React', source: 'internet', type: 'technical', difficulty: 'intermediate', count: 3 });
    assert.equal(result.questions.length, 1);
    assert.equal(result.questions.filter((item) => item.sourceType === 'internet').length, 1);
    assert.equal(result.questions[0].sourceUrl, 'https://react.dev/learn');
    assert.equal(result.fewerThanRequested, true);
  } finally { global.fetch = originalFetch; }
});

