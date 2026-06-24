const Task = require('../models/Task');
const Notification = require('../models/Notification');

const getTasks = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { status, assignee, priority } = req.query;

    let query = { project: projectId };
    if (status) query.status = status;
    if (assignee) query.assignee = assignee;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .sort({ position: 1, createdAt: 1 });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

const getTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId)
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar');

    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Get comments
    const Comment = require('../models/Comment');
    const comments = await Comment.find({ task: taskId })
      .populate('user', 'name avatar')
      .sort({ createdAt: 1 });

    res.json({ task, comments });
  } catch (err) {
    next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, description, status = 'todo', priority = 'medium', assigneeId, dueDate, tags = [] } = req.body;

    if (!title?.trim()) return res.status(400).json({ error: 'Task title is required' });

    // Get max position in this status column
    const maxPos = await Task.findOne({ project: projectId, status })
      .sort({ position: -1 })
      .select('position');

    const task = new Task({
      project: projectId,
      title: title.trim(),
      description,
      status,
      priority,
      assignee: assigneeId || null,
      createdBy: req.user.id,
      dueDate: dueDate || null,
      tags,
      position: (maxPos?.position || -1) + 1,
    });

    await task.save();
    await task.populate('assignee', 'name avatar').populate('createdBy', 'name avatar');

    if (assigneeId && assigneeId !== req.user.id) {
      await Notification.create({
        user: assigneeId,
        type: 'task_assigned',
        message: `You were assigned "${title}"`,
        relatedId: task._id,
      });
    }

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { title, description, status, priority, assigneeId, dueDate, tags } = req.body;

    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const oldStatus = task.status;
    const oldAssignee = task.assignee?.toString();

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (assigneeId !== undefined) task.assignee = assigneeId || null;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (tags !== undefined) task.tags = tags;

    await task.save();
    await task.populate('assignee', 'name avatar').populate('createdBy', 'name avatar');

    // Notifications for changes
    if (assigneeId && assigneeId !== oldAssignee && assigneeId !== req.user.id) {
      await Notification.create({
        user: assigneeId,
        type: 'task_assigned',
        message: `You were assigned "${task.title}"`,
        relatedId: taskId,
      });
    }
    if (status && status !== oldStatus && oldAssignee && oldAssignee !== req.user.id) {
      await Notification.create({
        user: oldAssignee,
        type: 'task_updated',
        message: `"${task.title}" was moved to ${status.replace('-', ' ')}`,
        relatedId: taskId,
      });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
};

const moveTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { status, position } = req.body;

    const task = await Task.findByIdAndUpdate(
      taskId,
      { status, position },
      { new: true }
    );

    res.json({ message: 'Task moved' });
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const Comment = require('../models/Comment');
    
    await Task.findByIdAndDelete(taskId);
    await Comment.deleteMany({ task: taskId });

    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, moveTask, deleteTask };
