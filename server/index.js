import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { seedDatabase } from './db.js';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import timelineRoutes from './routes/timeline.js';
import projectsRoutes from './routes/projects.js';
import profileRoutes from './routes/profile.js';

const app = express();
const PORT = process.env.PORT || 3001;

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is required.');
  process.exit(1);
}

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/timeline', timelineRoutes);
app.use('/api/profile', profileRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'WhatDevSaid API', timestamp: new Date().toISOString() });
});

// Return JSON on unhandled server errors (including invalid JSON bodies)
app.use((err, req, res, _next) => {
  void _next;
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  console.error('Unhandled API error:', err);
  res.status(err?.status || 500).json({ error: 'Internal server error' });
});

// Seed on startup
seedDatabase();

app.listen(PORT, () => {
  console.log(`\n✨ WhatDevSaid API running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
  console.log(`\n   Demo accounts:`);
  console.log(`   🔧 Dev:    dev@whatdevsaid.io / dev123`);
  console.log(`   👤 Client: client@whatdevsaid.io / client123\n`);
});

export default app;
