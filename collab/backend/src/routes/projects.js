const express = require('express');
const router = express.Router();
const { authenticate, requireProjectAccess } = require('../middleware/auth');
const {
  getProjects, getProject, createProject, updateProject, deleteProject,
  addMember, removeMember
} = require('../controllers/projectController');

router.use(authenticate);

router.get('/', getProjects);
router.post('/', createProject);
router.get('/:projectId', requireProjectAccess, getProject);
router.put('/:projectId', requireProjectAccess, updateProject);
router.delete('/:projectId', deleteProject);
router.post('/:projectId/members', requireProjectAccess, addMember);
router.delete('/:projectId/members/:userId', requireProjectAccess, removeMember);

module.exports = router;
