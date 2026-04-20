const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'collabboard.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for high-performance concurrent reads/writes
db.pragma('journal_mode = WAL');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS history (
    room_id TEXT,
    stroke_data TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (room_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id)
  );
`);

function getRoomHistory(roomId) {
  const row = db.prepare('SELECT stroke_data FROM history WHERE room_id = ?').get(roomId);
  if (row) {
    try {
      return JSON.parse(row.stroke_data);
    } catch (e) {
      console.error('Error parsing stroke history from DB', e);
      return [];
    }
  }
  return [];
}

function flushRoomHistory(roomId, strokes) {
  try {
    // Ensure room exists
    db.prepare('INSERT OR IGNORE INTO rooms (id) VALUES (?)').run(roomId);
    
    // Upsert history mapping
    const upsert = db.prepare(`
      INSERT INTO history (room_id, stroke_data, updated_at) 
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(room_id) DO UPDATE SET 
        stroke_data = excluded.stroke_data,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    upsert.run(roomId, JSON.stringify(strokes));
  } catch (error) {
    console.error(`Failed to flush room ${roomId} to DB`, error);
  }
}

module.exports = {
  getRoomHistory,
  flushRoomHistory
};
