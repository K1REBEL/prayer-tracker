const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data directory exists for Docker persistence volume
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)){
    fs.mkdirSync(dataDir);
}

// Initialize SQLite database
const db = new Database(path.join(dataDir, 'tracker.db'));

// Create table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS star_logs (
   username TEXT,
   log_date TEXT,
   attempt_slot INTEGER,
   state TEXT,
   PRIMARY KEY (username, log_date, attempt_slot)
  )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// CORRECTED API ROUTES FOR USER PROFILES
// ==========================================

// API: Get logs for a specific user (optionally filtered by start/end date range)
app.get('/api/logs', (req, res) => {
  const { start, end, username } = req.query;
  
  if (!username) {
    return res.status(400).json({ error: "Username parameter is required" });
  }

  try {
    let rows;
    if (start && end) {
      const stmt = db.prepare('SELECT * FROM star_logs WHERE username = ? AND log_date BETWEEN ? AND ? ORDER BY log_date DESC');
      rows = stmt.all(username, start, end);
    } else if (start) {
      const stmt = db.prepare('SELECT * FROM star_logs WHERE username = ? AND log_date >= ? ORDER BY log_date DESC');
      rows = stmt.all(username, start);
    } else if (end) {
      const stmt = db.prepare('SELECT * FROM star_logs WHERE username = ? AND log_date <= ? ORDER BY log_date DESC');
      rows = stmt.all(username, end);
    } else {
      const stmt = db.prepare('SELECT * FROM star_logs WHERE username = ? ORDER BY log_date DESC');
      rows = stmt.all(username);
    }
    
    // Return the rows (will naturally be an empty array [] if the user is new!)
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Update or Insert a star state for a specific user
app.post('/api/logs', (req, res) => {
  const { username, log_date, attempt_slot, state } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: "Username payload is required" });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO star_logs (username, log_date, attempt_slot, state)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(username, log_date, attempt_slot) DO UPDATE SET state = excluded.state
    `);
    stmt.run(username, log_date, attempt_slot, state);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});