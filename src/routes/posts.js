const express = require('express');
const { body, validationResult } = require('express-validator');
const { Post, User, Comment } = require('../models');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

// Create Post
router.post(
  '/',
  auth,
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('content').notEmpty().withMessage('Content is required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { title, content } = req.body;
      const post = await Post.create({
        title,
        content,
        authorId: req.user.id,
      });
      res.status(201).json(post);
    } catch (err) {
      next(err);
    }
  }
);

// Read Posts with dynamic controls: pagination, search, filter by author
router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;
    const { q, author_id } = req.query;

    const where = {};
    if (author_id) {
      where.authorId = author_id;
    }
    if (q) {
      where.title = { [require('../models').Sequelize.Op.like]: `%${q}%` };
    }

    const { count, rows } = await Post.findAndCountAll({
      where,
      include: [
        { model: User, as: 'author', attributes: ['id,', 'username', 'email'] },
        { model: Comment, as: 'comments' },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    res.json({
      data: rows,
      meta: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Read Single Post
router.get('/:id', async (req, res, next) => {
  try {
    const post = await Post.findByPk(req.params.id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'email'] },
        { model: Comment, as: 'comments' },
      ],
    });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    res.json(post);
  } catch (err) {
    next(err);
  }
});

// Update Post
router.put(
  '/:id',
  auth,
  [
    body('title').optional().notEmpty().withMessage('Title cannot be empty'),
    body('content').optional().notEmpty().withMessage('Content cannot be empty'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const post = await Post.findByPk(req.params.id);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (post.authorId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to update this post' });
      }

      const { title, content } = req.body;
      if (title !== undefined) post.title = title;
      if (content !== undefined) post.content = content;
      await post.save();

      res.json(post);
    } catch (err) {
      next(err);
    }
  }
);

// Delete Post
// Owner can delete their own post; admin can delete any post
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findByPk(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.authorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    await post.destroy();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;


