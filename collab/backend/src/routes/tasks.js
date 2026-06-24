const express = require('express');
const router = express.Router({ mergeParams: true });
const { authenticate, requireProjectAccess } = require('../middleware/auth');
const { getTasks, getTask, createTask, updateTask, moveTask, deleteTask } = require('../controllers/taskController');
const { getComments, createComment } = require('../controllers/commentController');

router.use(authenticate);

// Tasks under a project
router.get('/', requireProjectAccess, getTasks);
router.post('/', requireProjectAccess, createTask);
router.get('/:taskId', getTask);
router.put('/:taskId', updateTask);
router.patch('/:taskId/move', moveTask);
router.delete('/:taskId', deleteTask);

// Comments nested under tasks
router.get('/:taskId/comments', getComments);
router.post('/:taskId/comments', createComment);

module.exports = router;
