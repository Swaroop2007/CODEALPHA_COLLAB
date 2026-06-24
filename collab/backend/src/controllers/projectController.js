const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');

const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({
      'members.user': req.user.id
    }).populate('owner', 'name avatar').populate('members.user', 'name avatar');

    const projectsWithStats = await Promise.all(
      projects.map(async (proj) => {
        const tasks = await Task.countDocuments({ project: proj._id });
        const doneTasks = await Task.countDocuments({ project: proj._id, status: 'done' });
        return {
          ...proj.toObject(),
          taskCount: tasks,
          doneCount: doneTasks,
          memberCount: proj.members.length,
        };
      })
    );

    res.json({ projects: projectsWithStats });
  } catch (err) {
    next(err);
  }
};

const getProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const project = await Project.findById(projectId)
      .populate('owner', 'name avatar')
      .populate('members.user', 'name avatar');

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const members = project.members.map(m => ({
      id: m.user._id,
      name: m.user.name,
      avatar: m.user.avatar,
      role: m.role,
    }));

    res.json({ project: { ...project.toObject(), members } });
  } catch (err) {
    next(err);
  }
};

const createProject = async (req, res, next) => {
  try {
    const { name, description, color = '#533AB7', memberIds = [] } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Project name is required' });

    const project = new Project({
      name: name.trim(),
      description,
      color,
      owner: req.user.id,
      members: [
        { user: req.user.id, role: 'owner' },
      ],
    });

    // Add other members
    const uniqueMembers = [...new Set(memberIds)].filter(id => id !== req.user.id);
    for (const userId of uniqueMembers) {
      project.members.push({ user: userId, role: 'member' });
      await Notification.create({
        user: userId,
        type: 'project_invite',
        message: `You were added to project "${name}"`,
        relatedId: project._id,
      });
    }

    await project.save();
    await project.populate('owner', 'name avatar').populate('members.user', 'name avatar');

    const members = project.members.map(m => ({
      id: m.user._id,
      name: m.user.name,
      avatar: m.user.avatar,
      role: m.role,
    }));

    res.status(201).json({ project: { ...project.toObject(), members } });
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { name, description, color } = req.body;

    const project = await Project.findOne({ _id: projectId, owner: req.user.id });
    if (!project) return res.status(403).json({ error: 'Not authorized or project not found' });

    if (name) project.name = name.trim();
    if (description) project.description = description;
    if (color) project.color = color;

    await project.save();
    await project.populate('owner', 'name avatar').populate('members.user', 'name avatar');

    res.json({ project: project.toObject() });
  } catch (err) {
    next(err);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const result = await Project.findOneAndDelete({
      _id: projectId,
      owner: req.user.id,
    });

    if (!result) return res.status(403).json({ error: 'Not authorized or project not found' });

    // Delete all tasks in project
    await Task.deleteMany({ project: projectId });

    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
};

const addMember = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { userId, role = 'member' } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Check if user already a member
    const existing = project.members.find(m => m.user.toString() === userId);
    if (existing) {
      existing.role = role;
    } else {
      project.members.push({ user: userId, role });
    }

    await project.save();

    await Notification.create({
      user: userId,
      type: 'project_invite',
      message: `You were added to project "${project.name}"`,
      relatedId: projectId,
    });

    res.json({ message: 'Member added' });
  } catch (err) {
    next(err);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const { projectId, userId } = req.params;
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    project.members = project.members.filter(m => m.user.toString() !== userId || m.role === 'owner');
    await project.save();

    res.json({ message: 'Member removed' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject, addMember, removeMember };
