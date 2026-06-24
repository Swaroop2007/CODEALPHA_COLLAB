const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Project = require('../models/Project');

// Map userId -> Set of socket IDs
const userSockets = new Map();
// Map projectId -> Set of userIds
const projectRooms = new Map();

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('name avatar');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`🔌 ${socket.user.name} connected [${socket.id}]`);

    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
    socket.emit('notification:count', { count: unreadCount });

    socket.on('project:join', async (projectId) => {
      const project = await Project.findOne({
        _id: projectId,
        'members.user': userId,
      }).select('name');
      if (!project) return;

      socket.join(`project:${projectId}`);
      if (!projectRooms.has(projectId)) projectRooms.set(projectId, new Set());
      projectRooms.get(projectId).add(userId);

      socket.to(`project:${projectId}`).emit('user:online', {
        userId,
        name: socket.user.name,
        avatar: socket.user.avatar,
      });
    });

    socket.on('project:leave', (projectId) => {
      socket.leave(`project:${projectId}`);
      projectRooms.get(projectId)?.delete(userId);
    });

    socket.on('task:move', (data) => {
      socket.to(`project:${data.projectId}`).emit('task:moved', {
        ...data,
        movedBy: { id: userId, name: socket.user.name },
      });
    });

    socket.on('task:update', (data) => {
      socket.to(`project:${data.projectId}`).emit('task:updated', data);
    });

    socket.on('comment:new', (data) => {
      socket.to(`project:${data.projectId}`).emit('comment:added', {
        ...data,
        author: {
          id: userId,
          name: socket.user.name,
          avatar: socket.user.avatar,
        },
      });
    });

    socket.on('typing:start', (data) => {
      socket.to(`project:${data.projectId}`).emit('user:typing', {
        taskId: data.taskId,
        user: {
          id: userId,
          name: socket.user.name,
          avatar: socket.user.avatar,
        },
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(`project:${data.projectId}`).emit('user:stopped-typing', {
        taskId: data.taskId,
        userId,
      });
    });

    socket.on('disconnect', () => {
      userSockets.get(userId)?.delete(socket.id);
      if (userSockets.get(userId)?.size === 0) userSockets.delete(userId);
      console.log(`🔌 ${socket.user.name} disconnected`);
    });
  });

  return { userSockets };
};

const emitToUser = (io, userId, event, data) => {
  const sockets = userSockets.get(userId);
  if (sockets) {
    sockets.forEach((socketId) => io.to(socketId).emit(event, data));
  }
};

module.exports = { setupSocket, emitToUser };
