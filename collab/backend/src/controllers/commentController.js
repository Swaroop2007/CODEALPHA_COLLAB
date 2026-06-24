const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

const getComments = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const comments = await Comment.find({ task: taskId })
      .populate('user', 'name avatar')
      .sort({ createdAt: 1 });
    res.json({ comments });
  } catch (err) {
    next(err);
  }
};

const createComment = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Comment content is required' });

    const comment = new Comment({
      task: taskId,
      user: req.user.id,
      content: content.trim(),
    });

    await comment.save();
    await comment.populate('user', 'name avatar');

    // Notify task assignee and creator (not the commenter)
    const task = await Task.findById(taskId);
    if (task) {
      const toNotify = [...new Set([
        task.assignee?.toString(),
        task.createdBy?.toString()
      ].filter(id => id && id !== req.user.id))];

      for (const uid of toNotify) {
        await Notification.create({
          user: uid,
          type: 'comment_added',
          message: `${req.user.name} commented on "${task.title}"`,
          relatedId: taskId,
        });
      }
    }

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
};

const updateComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' });

    const comment = await Comment.findOneAndUpdate(
      { _id: commentId, user: req.user.id },
      { content: content.trim() },
      { new: true }
    ).populate('user', 'name avatar');

    if (!comment) return res.status(403).json({ error: 'Not authorized or comment not found' });
    res.json({ comment });
  } catch (err) {
    next(err);
  }
};

const deleteComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const comment = await Comment.findOneAndDelete({
      _id: commentId,
      user: req.user.id,
    });

    if (!comment) return res.status(403).json({ error: 'Not authorized or comment not found' });
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getComments, createComment, updateComment, deleteComment };
