const express = require('express');
const { body, validationResult } = require('express-validator');
const { Comment, Post, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

// Create Comment
router.post(
  '/',
  auth,
  [
    body('postId').isInt().withMessage('postId is required and must be an integer'),
    body('content').notEmpty().withMessage('Content is required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { postId, content } = req.body;
      const post = await Post.findByPk(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const comment = await Comment.create({
        postId,
        content,
        authorId: req.user.id,
      });
      res.status(201).json(comment);
    } catch (err) {
      next(err);
    }
  }
);

// Read Comments with dynamic controls: pagination and filter by post_id
router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.post_id) {
      where.postId = req.query.post_id;
    }

    const { count, rows } = await Comment.findAndCountAll({
      where,
      include: [
        { model: User, as: 'author', attributes: ['id', 'username'] },
        { model: Post, as: 'post', attributes: ['id', 'title'] },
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

// Read Single Comment
router.get('/:id', async (req, res, next) => {
  try {
    const comment = await Comment.findByPk(req.params.id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'username'] },
        { model: Post, as: 'post', attributes: ['id', 'title'] },
      ],
    });
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    res.json(comment);
  } catch (err) {
    next(err);
  }
});

// Update Comment
router.put(
  '/:id',
  auth,
  [body('content').notEmpty().withMessage('Content is required')],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const comment = await Comment.findByPk(req.params.id);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      if (comment.authorId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to update this comment' });
      }

      comment.content = req.body.content;
      await comment.save();
      res.json(comment);
    } catch (err) {
      next(err);
    }
  }
);

// Delete Comment
// Owner can delete their own comment; admin can delete any comment
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.authorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    await comment.destroy();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;


