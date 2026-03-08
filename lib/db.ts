import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'wurth.db');

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initDb(db);
  }
  return db;
}

function initDb(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team TEXT NOT NULL CHECK(team IN ('torino','genoa')),
      opponent TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      venue TEXT NOT NULL,
      is_home INTEGER NOT NULL DEFAULT 1,
      competition TEXT NOT NULL DEFAULT 'Serie A',
      season TEXT NOT NULL DEFAULT '2025/26',
      score_home INTEGER,
      score_away INTEGER,
      is_played INTEGER NOT NULL DEFAULT 0,
      total_tickets INTEGER NOT NULL DEFAULT 4,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL REFERENCES matches(id),
      -- Venditore
      seller_name TEXT NOT NULL,
      seller_surname TEXT NOT NULL,
      seller_email TEXT NOT NULL,
      seller_code TEXT NOT NULL,
      -- Cliente (il codice dell'account cliente Wurth)
      client_code TEXT NOT NULL,
      -- Destinatario biglietto
      recipient_name TEXT NOT NULL,
      recipient_surname TEXT NOT NULL,
      recipient_city TEXT NOT NULL,
      recipient_province TEXT NOT NULL,
      recipient_birth_municipality TEXT NOT NULL,
      -- Stato
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      admin_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_requests_match ON requests(match_id);
    CREATE INDEX IF NOT EXISTS idx_requests_client_code ON requests(client_code);
    CREATE INDEX IF NOT EXISTS idx_requests_seller ON requests(seller_email);
  `);

  // Insert default admin password if not set
  const existing = db.prepare('SELECT value FROM admin_settings WHERE key = ?').get('admin_password');
  if (!existing) {
    // Default password: wurth2025
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('wurth2025', 10);
    db.prepare('INSERT INTO admin_settings (key, value) VALUES (?, ?)').run('admin_password', hash);
  }

  // Seed matches for 2025/26 season if empty
  const matchCount = (db.prepare('SELECT COUNT(*) as c FROM matches').get() as { c: number }).c;
  if (matchCount === 0) {
    seedMatches(db);
  }
}

function seedMatches(db: Database.Database) {
  const insert = db.prepare(`
    INSERT INTO matches (team, opponent, date, time, venue, is_home, competition, is_played, score_home, score_away, total_tickets)
    VALUES (@team, @opponent, @date, @time, @venue, @is_home, @competition, @is_played, @score_home, @score_away, @total_tickets)
  `);

  const insertMany = db.transaction((matches: object[]) => {
    for (const m of matches) insert.run(m);
  });

  const torinoMatches = [
    // Played
    { team: 'torino', opponent: 'Juventus', date: '2025-11-09', time: '18:00', venue: 'Stadio Olimpico Grande Torino', is_home: 0, competition: 'Serie A', is_played: 1, score_home: 2, score_away: 0, total_tickets: 4 },
    { team: 'torino', opponent: 'Inter', date: '2025-11-24', time: '20:45', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 0, score_away: 1, total_tickets: 4 },
    { team: 'torino', opponent: 'Napoli', date: '2025-12-08', time: '15:00', venue: 'Stadio Diego Armando Maradona', is_home: 0, competition: 'Serie A', is_played: 1, score_home: 1, score_away: 1, total_tickets: 4 },
    { team: 'torino', opponent: 'Lazio', date: '2025-12-21', time: '18:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 2, score_away: 2, total_tickets: 4 },
    { team: 'torino', opponent: 'Milan', date: '2026-01-11', time: '20:45', venue: 'Stadio San Siro', is_home: 0, competition: 'Serie A', is_played: 1, score_home: 2, score_away: 1, total_tickets: 4 },
    { team: 'torino', opponent: 'Bologna', date: '2026-01-25', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 3, score_away: 0, total_tickets: 4 },
    { team: 'torino', opponent: 'Roma', date: '2026-02-08', time: '18:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 1, score_away: 0, total_tickets: 4 },
    // Upcoming
    { team: 'torino', opponent: 'Atalanta', date: '2026-03-15', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Fiorentina', date: '2026-03-29', time: '18:00', venue: 'Stadio Artemio Franchi', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Parma', date: '2026-04-05', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Lecce', date: '2026-04-19', time: '15:00', venue: 'Stadio Via del Mare', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Udinese', date: '2026-04-26', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Como', date: '2026-05-03', time: '15:00', venue: 'Stadio Sinigaglia', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Venezia', date: '2026-05-10', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Cagliari', date: '2026-05-17', time: '20:45', venue: 'Unipol Domus', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'torino', opponent: 'Monza', date: '2026-05-24', time: '15:00', venue: 'Stadio Olimpico Grande Torino', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
  ];

  const genoaMatches = [
    // Played
    { team: 'genoa', opponent: 'Milan', date: '2025-11-02', time: '18:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 0, score_away: 3, total_tickets: 4 },
    { team: 'genoa', opponent: 'Juventus', date: '2025-11-23', time: '18:00', venue: 'Stadio Allianz', is_home: 0, competition: 'Serie A', is_played: 1, score_home: 3, score_away: 0, total_tickets: 4 },
    { team: 'genoa', opponent: 'Inter', date: '2025-12-06', time: '15:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 0, score_away: 2, total_tickets: 4 },
    { team: 'genoa', opponent: 'Napoli', date: '2025-12-20', time: '20:45', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 1, score_away: 3, total_tickets: 4 },
    { team: 'genoa', opponent: 'Lazio', date: '2026-01-10', time: '15:00', venue: 'Stadio Olimpico', is_home: 0, competition: 'Serie A', is_played: 1, score_home: 2, score_away: 2, total_tickets: 4 },
    { team: 'genoa', opponent: 'Torino', date: '2026-01-19', time: '18:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 1, score_away: 0, total_tickets: 4 },
    { team: 'genoa', opponent: 'Roma', date: '2026-02-01', time: '15:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 1, score_home: 2, score_away: 1, total_tickets: 4 },
    // Upcoming
    { team: 'genoa', opponent: 'Atalanta', date: '2026-03-14', time: '20:45', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Fiorentina', date: '2026-03-22', time: '15:00', venue: 'Stadio Artemio Franchi', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Bologna', date: '2026-04-04', time: '18:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Udinese', date: '2026-04-12', time: '15:00', venue: 'Dacia Arena', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Venezia', date: '2026-04-19', time: '15:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Parma', date: '2026-05-02', time: '15:00', venue: 'Stadio Ennio Tardini', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Lecce', date: '2026-05-10', time: '15:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Como', date: '2026-05-17', time: '15:00', venue: 'Stadio Luigi Ferraris', is_home: 1, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
    { team: 'genoa', opponent: 'Cagliari', date: '2026-05-24', time: '15:00', venue: 'Unipol Domus', is_home: 0, competition: 'Serie A', is_played: 0, score_home: null, score_away: null, total_tickets: 4 },
  ];

  insertMany([...torinoMatches, ...genoaMatches]);
}
