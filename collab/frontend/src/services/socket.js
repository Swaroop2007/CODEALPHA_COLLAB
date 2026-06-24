import { io } from 'socket.io-client';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) return socket;

  socket = io(process.env.REACT_APP_WS_URL || '', {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => console.log('🔌 WebSocket connected'));
  socket.on('disconnect', (reason) => console.log('🔌 WebSocket disconnected:', reason));
  socket.on('connect_error', (err) => console.error('WebSocket error:', err.message));

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export const joinProject = (projectId) => socket?.emit('project:join', projectId);
export const leaveProject = (projectId) => socket?.emit('project:leave', projectId);
export const emitTaskMove = (data) => socket?.emit('task:move', data);
export const emitTaskUpdate = (data) => socket?.emit('task:update', data);
export const emitNewComment = (data) => socket?.emit('comment:new', data);
export const emitTypingStart = (data) => socket?.emit('typing:start', data);
export const emitTypingStop = (data) => socket?.emit('typing:stop', data);
