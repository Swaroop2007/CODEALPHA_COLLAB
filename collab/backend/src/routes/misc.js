const express = require('express');
const commentRouter = express.Router();
const notifRouter = express.Router();
const userRouter = express.Router();

const { authenticate } = require('../middleware/auth');
const { updateComment, deleteComment } = require('../controllers/commentController');
const { getNotifications, markRead, markAllRead, deleteNotification } = require('../controllers/notificationController');
const { getUsers, getUser, updateMe, changePassword } = require('../controllers/userController');

// Comments
commentRouter.use(authenticate);
commentRouter.put('/:commentId', updateComment);
commentRouter.delete('/:commentId', deleteComment);

// Notifications
notifRouter.use(authenticate);
notifRouter.get('/', getNotifications);
notifRouter.patch('/read-all', markAllRead);
notifRouter.patch('/:notificationId/read', markRead);
notifRouter.delete('/:notificationId', deleteNotification);

// Users
userRouter.use(authenticate);
userRouter.get('/', getUsers);
userRouter.get('/me', (req, res) => res.json({ user: req.user }));
userRouter.put('/me', updateMe);
userRouter.put('/me/password', changePassword);
userRouter.get('/:userId', getUser);

module.exports = { commentRouter, notifRouter, userRouter };
