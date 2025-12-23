const request = require('supertest');
const app = require('../src/app');
const { sequelize, User, Post, Comment } = require('../src/models');

let userToken;
let adminToken;
let createdPostId;
let createdCommentId;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret';
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Auth, Posts, and Comments API', () => {
  test('registers a normal user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'user1',
      email: 'user1@example.com',
      password: 'password123',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.email).toBe('user1@example.com');
    expect(res.body.role).toBe('user');
  });

  test('registers an admin user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'admin',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.role).toBe('admin');
  });

  test('logs in normal user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'user1@example.com',
      password: 'password123',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    userToken = res.body.token;
  });

  test('logs in admin user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'password123',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    adminToken = res.body.token;
  });

  test('creates a post as normal user', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'My first post', content: 'Hello world' });

    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('My first post');
    createdPostId = res.body.id;
  });

  test('lists posts', async () => {
    const res = await request(app).get('/api/posts');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('creates a comment on the post', async () => {
    const res = await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ postId: createdPostId, content: 'Nice post!' });

    expect(res.statusCode).toBe(201);
    expect(res.body.content).toBe('Nice post!');
    createdCommentId = res.body.id;
  });

  test('lists comments filtered by post_id', async () => {
    const res = await request(app).get(`/api/comments?post_id=${createdPostId}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].postId).toBe(createdPostId);
  });

  test('prevents non-owner from deleting post unless admin (ownership/role check)', async () => {
    // Create another user and log in
    await request(app).post('/api/auth/register').send({
      username: 'user2',
      email: 'user2@example.com',
      password: 'password123',
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'user2@example.com',
      password: 'password123',
    });
    const otherToken = loginRes.body.token;

    // Other user should not be able to delete the post
    const forbiddenRes = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenRes.statusCode).toBe(403);

    // Admin can delete any post
    const adminRes = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.statusCode).toBe(204);
  });
});


