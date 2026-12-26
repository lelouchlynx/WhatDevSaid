import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'data', 'whatdevsaid.db');

// Ensure data directory exists
import fs from 'fs';
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// === Schema ===
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('dev', 'client')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS project_members (
    project_id INTEGER REFERENCES projects(id),
    user_id INTEGER REFERENCES users(id),
    PRIMARY KEY (project_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER REFERENCES projects(id),
    task_key TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in-progress', 'done', 'archived')),
    tags TEXT DEFAULT '[]',
    commit_log TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS timeline_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER REFERENCES tasks(id),
    project_id INTEGER REFERENCES projects(id),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL,
    client_feedback TEXT,
    raw_content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS developer_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    headline TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    skills TEXT DEFAULT '[]',
    hourly_rate TEXT DEFAULT '',
    availability TEXT DEFAULT 'available' CHECK(availability IN ('available','busy','unavailable')),
    github_url TEXT DEFAULT '',
    portfolio_url TEXT DEFAULT '',
    contact_email TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Setup migration for existing DB
try {
  db.exec('ALTER TABLE timeline_events ADD COLUMN raw_content TEXT');
} catch {
  // Column likely already exists
}

// Migration: ensure developer_profiles table exists for existing DBs
try {
  db.exec(`CREATE TABLE IF NOT EXISTS developer_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    headline TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    skills TEXT DEFAULT '[]',
    hourly_rate TEXT DEFAULT '',
    availability TEXT DEFAULT 'available' CHECK(availability IN ('available','busy','unavailable')),
    github_url TEXT DEFAULT '',
    portfolio_url TEXT DEFAULT '',
    contact_email TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
} catch {
  // Table likely already exists
}

// === Seed Data ===
export function seedDatabase() {
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('dev@whatdevsaid.io');
  if (existingUser) return; // Already seeded

  console.log('🌱 Seeding database...');

  // Create demo users
  const devHash = bcrypt.hashSync('dev123', 10);
  const clientHash = bcrypt.hashSync('client123', 10);

  const insertUser = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  const devUser = insertUser.run('Alex Rivera', 'dev@whatdevsaid.io', devHash, 'dev');
  const clientUser = insertUser.run('Jordan Lee', 'client@whatdevsaid.io', clientHash, 'client');

  // Create demo project
  const insertProject = db.prepare('INSERT INTO projects (name, created_by) VALUES (?, ?)');
  const project = insertProject.run('E-Commerce Platform Rebuild', devUser.lastInsertRowid);
  const projectId = project.lastInsertRowid;

  // Assign both users to the project
  const insertMember = db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)');
  insertMember.run(projectId, devUser.lastInsertRowid);
  insertMember.run(projectId, clientUser.lastInsertRowid);

  // Create demo tasks
  const insertTask = db.prepare('INSERT INTO tasks (project_id, task_key, title, status, tags) VALUES (?, ?, ?, ?, ?)');
  
  insertTask.run(projectId, 'WDS-001', 'Refactor AuthController to use JWT stateless auth payload', 'in-progress',
    JSON.stringify([{ type: 'security', label: 'Security' }, { type: 'p1', label: 'P1' }]));
  
  insertTask.run(projectId, 'WDS-002', 'Implement Redis caching for user sessions', 'todo',
    JSON.stringify([{ type: 'backend', label: 'Backend' }]));
  
  const doneTask = insertTask.run(projectId, 'WDS-003', 'Setup CI/CD pipeline in GitHub Actions config', 'done',
    JSON.stringify([{ type: 'devops', label: 'DevOps' }]));

  // Create a seed timeline event for the done task
  const insertEvent = db.prepare('INSERT INTO timeline_events (task_id, project_id, title, content, status, client_feedback, raw_content) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertEvent.run(doneTask.lastInsertRowid, projectId,
    'Automated Deployment Setup',
    'We configured the system to automatically publish new updates as soon as they are ready. This means faster updates for your users in the future.',
    'done',
    'Amazing work! Love it.',
    'Setup CI/CD pipeline in GitHub Actions config'
  );

  // Seed developer profile
  const insertProfile = db.prepare(`INSERT OR IGNORE INTO developer_profiles 
    (user_id, headline, bio, skills, hourly_rate, availability, github_url, portfolio_url, contact_email, avatar_url) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  insertProfile.run(
    devUser.lastInsertRowid,
    'Full-Stack Engineer | React & Node.js',
    'Passionate about building clean, scalable web applications. 5+ years of experience shipping production-grade SaaS products across the modern JavaScript ecosystem.',
    JSON.stringify(['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS']),
    '$85/hr',
    'available',
    'https://github.com/alexrivera',
    'https://alexrivera.dev',
    'alex@whatdevsaid.io',
    '/dev-avatar.png'
  );

  console.log('✅ Database seeded with demo data.');
}

export default db;
