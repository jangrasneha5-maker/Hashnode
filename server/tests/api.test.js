const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-automated-suite-only';
process.env.JWT_EXPIRES_IN = '1h';

const TEST_DB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/hashnode_test_suite';

const app = require('../app');
const User = require('../models/User');
const Post = require('../models/Post');
const Tag = require('../models/Tag');

const clearDatabase = async () => {
  await Promise.all([User.deleteMany({}), Post.deleteMany({}), Tag.deleteMany({})]);
};

const registerUser = async (overrides = {}) => {
  const payload = {
    name: overrides.name || 'Alice Developer',
    email: overrides.email || 'alice@example.com',
    password: overrides.password || 'StrongPass123!',
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, payload };
};

describe('Hashnode REST API — Authentication, Security, CRUD, Tags & Profiles', () => {
  beforeAll(async () => {
    await mongoose.connect(TEST_DB_URI);
  });

  afterAll(async () => {
    await clearDatabase();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  describe('Health Check', () => {
    it('GET /api/health returns 200 ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('Authentication & JWT Security', () => {
    it('registers a new user, hashes password in MongoDB, and never exposes password hash', async () => {
      const { res, payload } = await registerUser();
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe(payload.email);
      expect(res.body.user.password).toBeUndefined();

      const stored = await User.findOne({ email: payload.email }).select('+password');
      expect(stored.password).not.toBe(payload.password);
      expect(stored.password.startsWith('$2')).toBe(true);
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await registerUser({ email: 'dup@example.com' });
      const { res } = await registerUser({ email: 'DUP@Example.com' });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('validates registration fields (invalid email, short password, missing name)', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'not-an-email',
        password: 'password123',
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'valid@example.com',
        password: '123',
      });
      expect(shortPass.status).toBe(400);

      const noName = await request(app).post('/api/auth/register').send({
        name: ' ',
        email: 'valid@example.com',
        password: 'password123',
      });
      expect(noName.status).toBe(400);
    });

    it('logs in with valid credentials and rejects invalid credentials', async () => {
      await registerUser({ email: 'login@example.com', password: 'CorrectPassword1' });

      const okRes = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'CorrectPassword1',
      });
      expect(okRes.status).toBe(200);
      expect(okRes.body.token).toBeTruthy();
      expect(okRes.body.user.password).toBeUndefined();

      const badRes = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword',
      });
      expect(badRes.status).toBe(401);

      const missingRes = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'AnyPassword',
      });
      expect(missingRes.status).toBe(401);
    });

    it('GET /api/auth/me validates Bearer token and rejects missing, invalid, and expired tokens', async () => {
      const { res: regRes } = await registerUser();
      const validToken = regRes.body.token;
      const userId = regRes.body.user._id;

      const okRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.user.email).toBe('alice@example.com');
      expect(okRes.body.user.password).toBeUndefined();

      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const invalidToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.real.jwt');
      expect(invalidToken.status).toBe(401);

      const expiredToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: -10 });
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.message.toLowerCase()).toContain('expired');
    });
  });

  describe('Tags Management', () => {
    it('allows authenticated tag creation, prevents duplicates, and blocks unauthenticated creation', async () => {
      const unauth = await request(app).post('/api/tags').send({ name: 'JavaScript' });
      expect(unauth.status).toBe(401);

      const { res: regRes } = await registerUser();
      const token = regRes.body.token;

      const created = await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: '  JavaScript  ' });
      expect(created.status).toBe(201);
      expect(created.body.tag.name).toBe('javascript');
      expect(created.body.tag.slug).toBe('javascript');

      const dup = await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'javascript' });
      expect(dup.status).toBe(409);
    });

    it('counts ONLY published posts per tag and excludes drafts from tag feeds', async () => {
      const { res: regRes } = await registerUser();
      const token = regRes.body.token;

      await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'React' });

      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Published React Guide',
          content: '# Published React\nComplete guide to hooks and context state.',
          tags: ['react'],
          status: 'published',
        });

      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Secret Draft React Notes',
          content: '# Draft Notes\nDo not leak this draft into public tag views.',
          tags: ['react'],
          status: 'draft',
        });

      const tagsRes = await request(app).get('/api/tags');
      expect(tagsRes.status).toBe(200);
      expect(tagsRes.body.tags[0].postCount).toBe(1);

      const tagPostsRes = await request(app).get('/api/tags/react/posts');
      expect(tagPostsRes.status).toBe(200);
      expect(tagPostsRes.body.posts).toHaveLength(1);
      expect(tagPostsRes.body.posts[0].title).toBe('Published React Guide');
    });
  });

  describe('Workflow 1: Register -> Login -> Create Draft -> Edit Draft -> Publish -> Public Feed', () => {
    it('executes full authoring lifecycle and isolates drafts strictly', async () => {
      await registerUser({ name: 'Author One', email: 'author1@example.com', password: 'Password123!' });
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'author1@example.com',
        password: 'Password123!',
      });
      const token = loginRes.body.token;

      await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'NodeJS' });

      // Create draft
      const draftRes = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Draft Express Architecture',
          content: 'Initial draft markdown content with enough characters.',
          tags: ['nodejs'],
          status: 'draft',
        });
      expect(draftRes.status).toBe(201);
      const postId = draftRes.body.post._id;
      const draftSlug = draftRes.body.post.slug;
      expect(draftRes.body.post.status).toBe('draft');
      expect(draftRes.body.post.publishedAt).toBeNull();

      // Draft MUST be hidden from public feed, search, slug route, and public profile
      const feedWhileDraft = await request(app).get('/api/posts');
      expect(feedWhileDraft.body.posts).toHaveLength(0);

      const searchWhileDraft = await request(app).get('/api/posts?search=Express');
      expect(searchWhileDraft.body.posts).toHaveLength(0);

      const slugWhileDraft = await request(app).get(`/api/posts/${draftSlug}`);
      expect(slugWhileDraft.status).toBe(404);

      const profileWhileDraft = await request(app).get(`/api/users/${loginRes.body.user._id}`);
      expect(profileWhileDraft.body.posts).toHaveLength(0);

      // Owner can see it in /mine and /id/:id
      const mineRes = await request(app)
        .get('/api/posts/mine')
        .set('Authorization', `Bearer ${token}`);
      expect(mineRes.status).toBe(200);
      expect(mineRes.body.stats).toEqual({ total: 1, published: 0, drafts: 1 });

      const byIdRes = await request(app)
        .get(`/api/posts/id/${postId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(byIdRes.status).toBe(200);
      expect(byIdRes.body.post._id).toBe(postId);

      // Edit title and publish
      const publishRes = await request(app)
        .put(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Published Express Architecture',
          content: '# Final Article\nUpdated content ready for readers.',
          status: 'published',
        });
      expect(publishRes.status).toBe(200);
      expect(publishRes.body.post.status).toBe('published');
      expect(publishRes.body.post.publishedAt).toBeTruthy();
      expect(publishRes.body.post.slug).toBe('published-express-architecture');

      // Now visible publicly via feed, search, slug, and profile
      const publicSlugRes = await request(app).get(`/api/posts/${publishRes.body.post.slug}`);
      expect(publicSlugRes.status).toBe(200);
      expect(publicSlugRes.body.post.title).toBe('Published Express Architecture');

      const publicSearchRes = await request(app).get('/api/posts?search=Express');
      expect(publicSearchRes.body.posts).toHaveLength(1);

      const publicTagFilter = await request(app).get('/api/posts?tag=nodejs');
      expect(publicTagFilter.body.posts).toHaveLength(1);

      const publicProfileRes = await request(app).get(`/api/users/${loginRes.body.user._id}`);
      expect(publicProfileRes.body.posts).toHaveLength(1);
    });
  });

  describe('Workflow 2: Cross-User Ownership Enforcement (CRITICAL)', () => {
    it('prevents User B from reading (by id), editing, or deleting User A posts', async () => {
      const { res: userARes } = await registerUser({ email: 'usera@example.com' });
      const { res: userBRes } = await registerUser({ name: 'Bob', email: 'userb@example.com' });
      const tokenA = userARes.body.token;
      const tokenB = userBRes.body.token;

      await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ name: 'Security' });

      const postRes = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'User A Confidential Article',
          content: 'Sensitive draft content belonging strictly to User A.',
          tags: ['security'],
          status: 'draft',
          // Attempt spoofing author ID
          author: userBRes.body.user._id,
        });
      expect(postRes.status).toBe(201);
      expect(postRes.body.post.author._id).toBe(userARes.body.user._id);
      const postId = postRes.body.post._id;

      // User B tries GET /api/posts/id/:id
      const getByIdB = await request(app)
        .get(`/api/posts/id/${postId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(getByIdB.status).toBe(403);

      // User B tries PUT /api/posts/:id
      const editB = await request(app)
        .put(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ title: 'Hacked Title' });
      expect(editB.status).toBe(403);

      // User B tries DELETE /api/posts/:id
      const deleteB = await request(app)
        .delete(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(deleteB.status).toBe(403);

      // Verify post untouched and still owned by A
      const stillThere = await Post.findById(postId);
      expect(stillThere).toBeTruthy();
      expect(stillThere.title).toBe('User A Confidential Article');

      // Owner A can delete successfully
      const deleteA = await request(app)
        .delete(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(deleteA.status).toBe(200);
      expect(await Post.findById(postId)).toBeNull();
    });
  });

  describe('Input Validation, Slug Collisions & URL Safety', () => {
    it('handles slug collisions, rejects unsafe cover/avatar URLs, and handles invalid ObjectIds', async () => {
      const { res: regRes } = await registerUser();
      const token = regRes.body.token;

      await request(app)
        .post('/api/tags')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'JavaScript' });

      const first = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Same Title',
          content: 'First post content with enough characters.',
          tags: ['javascript'],
          status: 'published',
        });
      const second = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Same Title',
          content: 'Second post content with enough characters.',
          tags: ['javascript'],
          status: 'published',
        });

      expect(first.body.post.slug).toBe('same-title');
      expect(second.body.post.slug).toBe('same-title-2');

      const badCover = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'XSS Cover Attempt',
          content: 'Attempting javascript URL in coverImage.',
          coverImage: 'javascript:alert(1)',
          tags: ['javascript'],
          status: 'draft',
        });
      expect(badCover.status).toBe(400);

      const badAvatar = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${token}`)
        .send({ avatarUrl: 'data:text/html,<script>alert(1)</script>' });
      expect(badAvatar.status).toBe(400);

      const badObjectId = await request(app)
        .put('/api/posts/not-a-valid-id')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated' });
      expect(badObjectId.status).toBe(400);

      const missingUser = await request(app).get('/api/users/507f1f77bcf86cd799439011');
      expect(missingUser.status).toBe(404);
    });

    it('updates own profile safely without exposing email on public profile', async () => {
      const { res: regRes } = await registerUser({ email: 'private@example.com' });
      const token = regRes.body.token;
      const userId = regRes.body.user._id;

      const updateRes = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Updated Name',
          bio: 'MERN Stack Developer',
          avatarUrl: 'https://example.com/avatar.png',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.user.name).toBe('Updated Name');
      expect(updateRes.body.user.bio).toBe('MERN Stack Developer');

      const pubRes = await request(app).get(`/api/users/${userId}`);
      expect(pubRes.status).toBe(200);
      expect(pubRes.body.user.name).toBe('Updated Name');
      expect(pubRes.body.user.email).toBeUndefined();
      expect(pubRes.body.user.password).toBeUndefined();
    });
  });
});
