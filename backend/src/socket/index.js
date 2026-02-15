import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { Room } from '../models/Room.js';
import { User } from '../models/User.js';

const roomStates = new Map(); // roomCode -> { code, language, version }

export function attachSocketHandlers(io) {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.userId).select('username displayName avatar').lean();
      if (!user) return next(new Error('User not found'));
      socket.userId = decoded.userId.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.emit('auth_ok', { user: socket.user });

    socket.on('join_room', async (payload) => {
      const { roomCode, mode, role } = payload || {};
      if (!roomCode) return socket.emit('error', { message: 'roomCode required' });
      try {
        const room = await Room.findOne({ roomCode });
        if (!room) return socket.emit('error', { message: 'Room not found' });
        const roomName = `room:${roomCode}`;
        await socket.join(roomName);
        const participant = room.participants.find(p => p.userId.toString() === socket.userId);
        if (participant) {
          participant.socketId = socket.id;
          await room.save();
        }
        const state = roomStates.get(roomCode) || { code: '', language: 'javascript', version: 0 };
        roomStates.set(roomCode, state);
        socket.roomCode = roomCode;
        socket.emit('room_joined', {
          room: room.toObject(),
          participants: room.participants,
          code: state.code,
          language: state.language,
        });
        socket.to(roomName).emit('user_joined', {
          user: socket.user,
          participant: room.participants.find(p => p.userId.toString() === socket.userId),
        });
      } catch (err) {
        socket.emit('error', { message: err.message || 'Join failed' });
      }
    });

    socket.on('leave_room', async (payload) => {
      const roomCode = payload?.roomCode || socket.roomCode;
      if (!roomCode) return;
      const roomName = `room:${roomCode}`;
      socket.leave(roomName);
      try {
        const room = await Room.findOne({ roomCode });
        if (room) {
          room.participants = room.participants.filter(p => p.userId.toString() !== socket.userId);
          await room.save();
          socket.to(roomName).emit('user_left', { userId: socket.userId, participant: null });
        }
      } catch (_) {}
      socket.roomCode = null;
    });

    socket.on('code_update', (payload) => {
      const { roomCode, delta, version } = payload || {};
      if (!roomCode || !socket.roomCode || roomCode !== socket.roomCode) return;
      const state = roomStates.get(roomCode);
      if (state) {
        state.version = (state.version || 0) + 1;
        if (delta !== undefined) state.code = typeof delta === 'string' ? delta : (state.code + (delta.text || ''));
      }
      socket.to(`room:${roomCode}`).emit('code_update', {
        userId: socket.userId,
        delta: payload.delta,
        version: state?.version,
      });
    });

    socket.on('code_full', (payload) => {
      const { roomCode, code, language } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode) return;
      const state = roomStates.get(roomCode);
      if (state) {
        state.code = code ?? state.code;
        state.language = language ?? state.language;
        state.version = (state.version || 0) + 1;
      }
      socket.to(`room:${roomCode}`).emit('code_full', {
        userId: socket.userId,
        code: code ?? state?.code,
        language: language ?? state?.language,
      });
    });

    socket.on('language_change', (payload) => {
      const { roomCode, language } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode) return;
      const state = roomStates.get(roomCode);
      if (state) state.language = language;
      socket.to(`room:${roomCode}`).emit('language_change', { language });
    });

    socket.on('chat_message', (payload) => {
      const { roomCode, text } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode || !text) return;
      socket.to(`room:${roomCode}`).emit('chat_message', {
        userId: socket.userId,
        username: socket.user?.username,
        text,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('presence', (payload) => {
      const { roomCode, cursor, selection } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode) return;
      socket.to(`room:${roomCode}`).emit('presence_update', {
        userId: socket.userId,
        cursor,
        selection,
      });
    });

    // WebRTC signaling
    socket.on('webrtc_offer', (payload) => {
      const { roomCode, targetUserId, offer } = payload || {};
      if (!roomCode || !targetUserId || !offer) return;
      io.to(`room:${roomCode}`).emit('webrtc_offer', { fromUserId: socket.userId, offer });
    });
    socket.on('webrtc_answer', (payload) => {
      const { roomCode, targetUserId, answer } = payload || {};
      if (!roomCode || !targetUserId || !answer) return;
      io.to(`room:${roomCode}`).emit('webrtc_answer', { fromUserId: socket.userId, answer });
    });
    socket.on('webrtc_ice', (payload) => {
      const { roomCode, targetUserId, candidate } = payload || {};
      if (!roomCode || !candidate) return;
      io.to(`room:${roomCode}`).emit('webrtc_ice', { fromUserId: socket.userId, candidate });
    });
    socket.on('webrtc_leave', (payload) => {
      const roomCode = payload?.roomCode || socket.roomCode;
      if (roomCode) socket.to(`room:${roomCode}`).emit('webrtc_leave', { userId: socket.userId });
    });

    // Mock interview: hint request (candidate)
    socket.on('hint_request', (payload) => {
      const { roomCode, problemId } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode) return;
      socket.to(`room:${roomCode}`).emit('hint_request', { candidateId: socket.userId });
    });
    socket.on('hint_send', (payload) => {
      const { roomCode, problemId, hint } = payload || {};
      if (!roomCode || roomCode !== socket.roomCode) return;
      socket.to(`room:${roomCode}`).emit('hint_receive', { hint });
    });

    socket.on('disconnect', async () => {
      const roomCode = socket.roomCode;
      if (roomCode) {
        const roomName = `room:${roomCode}`;
        try {
          const room = await Room.findOne({ roomCode });
          if (room) {
            room.participants = room.participants.filter(p => p.userId.toString() !== socket.userId);
            await room.save();
            socket.to(roomName).emit('user_left', { userId: socket.userId });
          }
        } catch (_) {}
        socket.to(roomName).emit('webrtc_leave', { userId: socket.userId });
      }
    });
  });
}
