const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// Create database file in backend folder
const dbPath = path.join(__dirname, "factory.db");

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Database connection error:", err);
  } else {
    console.log("Connected to SQLite database.");
  }
});

// Create tables
db.serialize(() => {
  // Workers table
  db.run(`
    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    )
  `);

  // Workstations table
  db.run(`
    CREATE TABLE IF NOT EXISTS workstations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    )
  `);

  // Events table
  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      worker_id TEXT NOT NULL,
      workstation_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      confidence REAL,
      count INTEGER,
      FOREIGN KEY(worker_id) REFERENCES workers(id),
      FOREIGN KEY(workstation_id) REFERENCES workstations(id),
      UNIQUE(worker_id, workstation_id, timestamp, event_type)
    )
  `);
});

module.exports = db;