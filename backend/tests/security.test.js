const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../src/models/UserModel');
const AuditLog = require('../src/models/AuditLog');
const authorizeRoles = require('../src/middlewares/authorizeRoles');
const generateToken = require('../src/utils/generateToken');
const app = require('../server');

test('security integration preserves the workspace and account features', async (t) => {
  const previousSecret = process.env.JWT_SECRET_KEY;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.JWT_SECRET_KEY = 'test-only-secret-for-security-integration';
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET_KEY; else process.env.JWT_SECRET_KEY = previousSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousNodeEnv;
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, options = {}) => fetch(`${base}${path}`, options);
  const json = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const userId = '507f1f77bcf86cd799439000';
  const cookie = `token=${jwt.sign({ id: userId }, process.env.JWT_SECRET_KEY)}`;
  const logs = [];
  t.mock.method(AuditLog, 'create', async entry => { logs.push(entry); return entry; });

  await t.test('security headers and all main workspace routes remain mounted', async () => {
    const health = await call('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('cross-origin-resource-policy'), 'cross-origin');
    for (const route of ['tasks/getallTasks', 'opportunities', 'applications', 'interviews', 'interview-practice/sessions', 'knowledge', 'journal', 'goals', 'projects']) {
      const result = await call(`/api/${route}`);
      assert.equal(result.status, 401, route);
    }
    assert.equal((await call('/api/mentor/ask', json({ question: 'test' }))).status, 401);
    for (const path of ['/api/auth/profile', '/api/auth/profile/photo']) {
      assert.equal((await call(path, { method: 'PATCH' })).status, 401);
    }
    assert.equal((await call('/api/auth/logout', { method: 'POST' })).status, 200);
  });

  await t.test('role middleware rejects anonymous and student access; allows admins', async () => {
    const guard = authorizeRoles('admin');
    const response = { status(code) { this.code = code; return this; }, json() {} };
    guard({}, response, () => assert.fail('anonymous access'));
    assert.equal(response.code, 401);
    t.mock.method(User, 'findById', () => ({ select: async () => ({ _id: userId, role: 'student' }) }));
    assert.equal((await call('/api/auth/admin-test', { headers: { Cookie: cookie } })).status, 403);
    User.findById.mock.mockImplementation(() => ({ select: async () => ({ _id: userId, role: 'admin' }) }));
    assert.equal((await call('/api/auth/admin-test', { headers: { Cookie: cookie } })).status, 200);
    User.findById.mock.restore();
  });

  await t.test('registration fixes the role and records an audit without exposing credentials', async () => {
    t.mock.method(User, 'findOne', async () => null);
    const create = t.mock.method(User, 'create', async data => ({ _id: userId, ...data }));
    const result = await call('/api/auth/register', json({ name: 'Test User', email: ' TEST@example.com ', password: 'ValidPass1!', role: 'admin' }));
    assert.equal(result.status, 201);
    const data = await result.json();
    assert.equal(data.data.role, 'student');
    assert.equal(data.data.password, undefined);
    const created = create.mock.calls[0].arguments[0];
    assert.equal(created.email, 'test@example.com');
    assert.equal(await bcrypt.compare('ValidPass1!', created.password), true);
    assert.equal(logs.at(-1).action, 'USER_REGISTERED');
    assert.equal(logs.at(-1).status, 'success');
    assert.equal(logs.at(-1).password, undefined);
    User.findOne.mock.restore();
    create.mock.restore();
  });

  await t.test('login loads the hidden password, audits success and failure, and hides account existence', async () => {
    const password = await bcrypt.hash('ValidPass1!', 4);
    let account = { _id: userId, email: 'test@example.com', password };
    t.mock.method(User, 'findOne', () => ({ select: async selection => { assert.equal(selection, '+password'); return account; } }));
    assert.equal((await call('/api/auth/login', json({ email: account.email, password: 'ValidPass1!' }))).status, 200);
    assert.equal(logs.at(-1).status, 'success');
    const wrong = await call('/api/auth/login', json({ email: account.email, password: 'wrong' }));
    assert.equal(wrong.status, 401);
    const wrongBody = await wrong.json();
    assert.equal(logs.at(-1).status, 'failure');
    account = null;
    const missing = await call('/api/auth/login', json({ email: 'missing@example.com', password: 'wrong' }));
    assert.equal(missing.status, 401);
    assert.deepEqual(await missing.json(), wrongBody);
    assert.equal(logs.at(-1).userId, null);
    User.findOne.mock.restore();
  });

  await t.test('an audit storage failure does not break a valid login', async () => {
    const password = await bcrypt.hash('ValidPass1!', 4);
    t.mock.method(User, 'findOne', () => ({ select: async () => ({ _id: userId, email: 'test@example.com', password }) }));
    AuditLog.create.mock.mockImplementation(async () => { throw new Error('storage unavailable'); });
    const result = await call('/api/auth/login', json({ email: 'test@example.com', password: 'ValidPass1!' }));
    assert.equal(result.status, 200);
    assert.ok(result.headers.get('set-cookie'));
    User.findOne.mock.restore();
    AuditLog.create.mock.mockImplementation(async entry => { logs.push(entry); return entry; });
  });

  await t.test('production cookies are secure and expire with the JWT', () => {
    process.env.NODE_ENV = 'production';
    let captured;
    generateToken({ _id: userId }, { cookie: (...args) => { captured = args; } });
    assert.equal(captured[2].secure, true);
    assert.equal(captured[2].httpOnly, true);
    assert.equal(captured[2].maxAge, 86400000);
    const claims = jwt.verify(captured[1], process.env.JWT_SECRET_KEY);
    assert.equal(claims.exp - claims.iat, 86400);
  });

  await t.test('login attempts are limited while health and CORS remain accessible', async () => {
    let result;
    for (let i = 0; i < 31; i++) result = await call('/api/auth/login', json({}));
    assert.equal(result.status, 429);
    assert.ok(result.headers.get('access-control-allow-origin'));
    assert.ok(result.headers.get('ratelimit'));
    assert.equal((await call('/api/health')).status, 200);
  });
});
