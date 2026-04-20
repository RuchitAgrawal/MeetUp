const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { getRoomHistory, flushRoomHistory } = require('./db');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = 3001;
const rooms = {};

// Background Worker: flush active rooms to SQLite every 30 seconds
setInterval(() => {
  for (const [roomId, roomData] of Object.entries(rooms)) {
    flushRoomHistory(roomId, roomData.strokes);
  }
}, 30000);

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', ({ roomId, user }) => {
    socket.join(roomId);
    
    if (!rooms[roomId]) {
      // First time a user brings this room into memory, hydrate from SQLite
      const existingStrokes = getRoomHistory(roomId);
      rooms[roomId] = { users: {}, strokes: existingStrokes };
    }
    
    rooms[roomId].users[socket.id] = user;
    
    socket.emit('initial-state', {
      strokes: rooms[roomId].strokes,
      users: rooms[roomId].users
    });
    
    socket.to(roomId).emit('user-joined', { socketId: socket.id, user });
  });

  socket.on('draw-stroke', ({ roomId, stroke }) => {
    // Tag the stroke with the owner's socketId so we can perform isolated UNDOs
    stroke.ownerId = socket.id;
    if (rooms[roomId]) {
      rooms[roomId].strokes.push(stroke);
      socket.to(roomId).emit('new-stroke', stroke);
    }
  });

  // Undo Mechanism
  socket.on('undo-stroke', (roomId) => {
    if (rooms[roomId]) {
      const strokes = rooms[roomId].strokes;
      // Search backwards through strokes to find the last one drawn by this specific user
      for (let i = strokes.length - 1; i >= 0; i--) {
        if (strokes[i].ownerId === socket.id) {
          strokes.splice(i, 1);
          break; // only undo ONE stroke
        }
      }
      // Re-broadcast the entire board state to ensure everyone is instantly synced
      io.to(roomId).emit('board-sync', strokes);
    }
  });

  // Explicit leave (Leave button in UI) — mirrors disconnecting cleanup for a single room
  socket.on('leave-room', (roomId) => {
    if (rooms[roomId] && rooms[roomId].users[socket.id]) {
      delete rooms[roomId].users[socket.id];
      socket.to(roomId).emit('user-left', socket.id);
      socket.leave(roomId);

      if (Object.keys(rooms[roomId].users).length === 0) {
        flushRoomHistory(roomId, rooms[roomId].strokes);
        delete rooms[roomId];
      }
    }
  });

  socket.on('cursor-move', ({ roomId, cursor }) => {
    socket.to(roomId).volatile.emit('cursor-move', { socketId: socket.id, ...cursor });
  });

  socket.on('sync-viewport', ({ roomId, camera }) => {
    socket.to(roomId).emit('viewport-synced', camera);
  });

  socket.on('clear-board', (roomId) => {
    if (rooms[roomId]) {
      rooms[roomId].strokes = [];
      io.to(roomId).emit('board-cleared');
      // Immediately flush to disk
      flushRoomHistory(roomId, []);
    }
  });

  socket.on('disconnecting', () => {
    for (const roomId of socket.rooms) {
      if (rooms[roomId] && rooms[roomId].users[socket.id]) {
        delete rooms[roomId].users[socket.id];
        
        socket.to(roomId).emit('user-left', socket.id);
        
        // Clean up empty rooms from MEMORY to save server RAM
        // The SQLite database safely holds the backup!
        if (Object.keys(rooms[roomId].users).length === 0) {
          flushRoomHistory(roomId, rooms[roomId].strokes);
          delete rooms[roomId];
        }
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`CollabBoard Backend running on http://localhost:${PORT}`);
});
