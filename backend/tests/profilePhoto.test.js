const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../src/models/UserModel');
const { profile, uploadProfilePhoto } = require('../src/controllers/authController');

const response = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } });

test('profile image path survives the actual Mongoose schema', async () => {
  const user = new User({ name: 'Photo Test', email: 'photo@example.com', password: 'hashed', profilePicture: '/uploads/photo.jpg' });
  await user.validate();
  assert.equal(user.toObject().profilePicture, '/uploads/photo.jpg');
});

test('upload response and subsequent profile use the saved schema field', async () => {
  const originalUpdate = User.findByIdAndUpdate;
  const originalFind = User.findById;
  let stored;
  try {
    User.findByIdAndUpdate = (_id, update) => ({ select: async () => {
      stored = new User({ name: 'Photo Test', email: 'photo@example.com', password: 'hashed', ...update.$set });
      return stored;
    } });
    User.findById = () => ({ select: async () => stored });
    const uploaded = response();
    await uploadProfilePhoto({ user: { id: 'test' }, file: { filename: 'photo.jpg' } }, uploaded);
    assert.equal(uploaded.statusCode, 200);
    assert.equal(uploaded.body.data.profilePicture, '/uploads/photo.jpg');
    const loaded = response();
    await profile({ user: { id: 'test' } }, loaded);
    assert.equal(loaded.body.data.profilePicture, '/uploads/photo.jpg');
  } finally { User.findByIdAndUpdate = originalUpdate; User.findById = originalFind; }
});

test('profile supports legacy profilePhoto records', async () => {
  const original = User.findById;
  try {
    User.findById = () => ({ select: async () => new User({ name: 'Legacy', profilePhoto: '/uploads/old.jpg' }) });
    const loaded = response();
    await profile({ user: { id: 'test' } }, loaded);
    assert.equal(loaded.body.data.profilePicture, '/uploads/old.jpg');
  } finally { User.findById = original; }
});
