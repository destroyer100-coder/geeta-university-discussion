import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { CORS_ORIGINS, JWT_SECRET, NODE_ENV } from './env.js';
import { User } from '../models/User.js';

let ioInstance = null;

export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (NODE_ENV !== 'production' && CORS_ORIGINS.length === 0) {
          return callback(null, true);
        }
        if (CORS_ORIGINS.includes(origin)) return callback(null, true);
        return callback(new Error('Origin is not allowed by CORS.'));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id isDeleted isSuspended');
      if (!user || user.isDeleted || user.isSuspended) {
        return next(new Error('User unavailable'));
      }

      socket.userId = user._id.toString();
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('typing:start', ({ toUserId } = {}) => {
      if (typeof toUserId === 'string' && toUserId) {
        ioInstance.to(`user:${toUserId}`).emit('typing:start', { fromUserId: socket.userId });
      }
    });

    socket.on('typing:stop', ({ toUserId } = {}) => {
      if (typeof toUserId === 'string' && toUserId) {
        ioInstance.to(`user:${toUserId}`).emit('typing:stop', { fromUserId: socket.userId });
      }
    });
  });

  return ioInstance;
};

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};
