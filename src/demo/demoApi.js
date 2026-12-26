import { generateDemoClientTitle, translateDemoForClient } from './demoTranslator';

export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const STORAGE_KEY = 'wds_demo_db_v1';
const DEMO_PASSWORDS = {
  'dev@whatdevsaid.io': 'dev123',
  'client@whatdevsaid.io': 'client123',
};

function toSqliteTimestamp(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function createInitialDb() {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  const t1Created = toSqliteTimestamp(new Date(now - 3 * day));
  const t2Created = toSqliteTimestamp(new Date(now - 2 * day));
  const t3Created = toSqliteTimestamp(new Date(now - 1 * day));
  const e1Created = toSqliteTimestamp(new Date(now - 45 * min));
  const e2Created = toSqliteTimestamp(new Date(now - 2 * hr));
  const e3Created = toSqliteTimestamp(new Date(now - 1 * day));

  return {
    nextIds: {
      users: 3,
      projects: 2,
      tasks: 4,
      timeline: 4,
    },
    users: [
      {
        id: 1,
        name: 'Alex Rivera',
        email: 'dev@whatdevsaid.io',
        password: DEMO_PASSWORDS['dev@whatdevsaid.io'],
        role: 'dev',
        created_at: t1Created,
      },
      {
        id: 2,
        name: 'Jordan Lee',
        email: 'client@whatdevsaid.io',
        password: DEMO_PASSWORDS['client@whatdevsaid.io'],
        role: 'client',
        created_at: t1Created,
      },
    ],
    projects: [
      {
        id: 1,
        name: 'E-Commerce Platform Rebuild',
        created_by: 1,
        created_at: t1Created,
      },
    ],
    project_members: [
      { project_id: 1, user_id: 1 },
      { project_id: 1, user_id: 2 },
    ],
    tasks: [
      {
        id: 1,
        project_id: 1,
        task_key: 'WDS-001',
        title: 'Refactor AuthController to use JWT stateless auth payload',
        status: 'in-progress',
        tags: [
          { type: 'security', label: 'Security' },
          { type: 'p1', label: 'P1' },
        ],
        commit_log: [],
        created_at: t1Created,
        updated_at: e1Created,
      },
      {
        id: 2,
        project_id: 1,
        task_key: 'WDS-002',
        title: 'Implement Redis caching for user sessions',
        status: 'todo',
        tags: [{ type: 'backend', label: 'Backend' }],
        commit_log: [],
        created_at: t2Created,
        updated_at: t2Created,
      },
      {
        id: 3,
        project_id: 1,
        task_key: 'WDS-003',
        title: 'Setup CI/CD pipeline in GitHub Actions config',
        status: 'done',
        tags: [{ type: 'devops', label: 'DevOps' }],
        commit_log: [],
        created_at: t3Created,
        updated_at: e2Created,
      },
    ],
    timeline_events: [
      {
        id: 1,
        task_id: 1,
        project_id: 1,
        title: 'Login Security Update',
        content:
          'Upgraded security and user login reliability so signing in stays fast and safe. This work is actively underway, and we will share another update as soon as it wraps up.',
        status: 'in-progress',
        client_feedback: [],
        raw_content: 'Refactor AuthController to use JWT stateless auth payload',
        created_at: e1Created,
      },
      {
        id: 2,
        task_id: 2,
        project_id: 1,
        title: 'Speed Optimization',
        content:
          'Optimized how the platform handles data behind the scenes so pages load noticeably faster. This item is scheduled on the roadmap and lined up for upcoming work.',
        status: 'todo',
        client_feedback: [],
        raw_content: 'Implement Redis caching for user sessions',
        created_at: e3Created,
      },
      {
        id: 3,
        task_id: 3,
        project_id: 1,
        title: 'Automated Deployment Setup',
        content:
          'We configured the system to automatically publish new updates as soon as they are ready. This means faster updates for your users in the future.',
        status: 'done',
        client_feedback: [
          {
            userId: 2,
            userName: 'Jordan Lee',
            text: 'Amazing work! Love how easy it is to follow progress now.',
            createdAt: new Date(now - 90 * min).toISOString(),
          },
          {
            userId: 1,
            userName: 'Alex Rivera',
            text: 'Thanks Jordan! Next up is finishing the login reliability upgrade.',
            createdAt: new Date(now - 60 * min).toISOString(),
          },
        ],
        raw_content: 'Setup CI/CD pipeline in GitHub Actions config',
        created_at: e2Created,
      },
    ],
    developer_profiles: [
      {
        user_id: 1,
        headline: 'Full-Stack Engineer | React & Node.js',
        bio: 'Passionate about building clean, scalable web applications. 5+ years of experience shipping production-grade SaaS products across the modern JavaScript ecosystem.',
        skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
        hourly_rate: '$85/hr',
        availability: 'available',
        github_url: 'https://github.com/alexrivera',
        portfolio_url: 'https://alexrivera.dev',
        contact_email: 'alex@whatdevsaid.io',
        avatar_url: '/dev-avatar.png',
        updated_at: t1Created,
      },
    ],
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.projects)) {
        return parsed;
      }
    }
  } catch {
    // Re-seed if localStorage data is corrupted
  }
  const seeded = createInitialDb();
  saveDb(seeded);
  return seeded;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDemoData() {
  const seeded = createInitialDb();
  saveDb(seeded);
  return seeded;
}

function makeToken(user) {
  const payload = JSON.stringify({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return `demo.${btoa(binary)}`;
}

function parseToken(token) {
  if (!token || !token.startsWith('demo.')) return null;
  try {
    const binary = atob(token.slice(5));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function createApiError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function isSafeUrl(value) {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatRelativeTime(sqliteTimestamp) {
  const created = new Date(`${sqliteTimestamp}Z`).getTime();
  const diffMs = Math.max(0, Date.now() - created);
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'Just Now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return 'Yesterday';
  return `${diffDay} days ago`;
}

function sanitizeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function formatProfile(profile, user) {
  return {
    user_id: user.id,
    name: user.name,
    email: user.email,
    headline: profile?.headline || '',
    bio: profile?.bio || '',
    skills: JSON.stringify(Array.isArray(profile?.skills) ? profile.skills : []),
    hourly_rate: profile?.hourly_rate || '',
    availability: profile?.availability || 'available',
    github_url: profile?.github_url || '',
    portfolio_url: profile?.portfolio_url || '',
    contact_email: profile?.contact_email || user.email,
    avatar_url: profile?.avatar_url || '/dev-avatar.png',
    updated_at: profile?.updated_at || null,
  };
}

function requireUser(db, token) {
  const decoded = parseToken(token);
  if (!decoded) {
    throw createApiError(401, 'Invalid or expired token.');
  }
  const user = db.users.find((u) => u.id === decoded.id);
  if (!user) {
    throw createApiError(403, 'Invalid or expired token.');
  }
  return user;
}

function requireMembership(db, userId, projectId) {
  const ok = db.project_members.some(
    (m) => m.project_id === projectId && m.user_id === userId
  );
  if (!ok) {
    throw createApiError(403, 'You do not have access to this project');
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function demoApiFetch(endpoint, options = {}, token = null) {
  const method = (options.method || 'GET').toUpperCase();
  const url = new URL(endpoint, 'http://demo.local');
  const pathname = url.pathname;
  let body = {};

  if (options.body) {
    try {
      body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
    } catch {
      throw createApiError(400, 'Invalid JSON request body.');
    }
  }

  const db = loadDb();

  // === Auth ===
  if (method === 'POST' && pathname === '/auth/login') {
    await delay(100);
    const normalizedEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = body.password;
    if (!normalizedEmail || !password) {
      throw createApiError(400, 'Email and password are required');
    }
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || user.password !== password) {
      throw createApiError(401, 'Invalid email or password');
    }
    return { token: makeToken(user), user: sanitizeUser(user) };
  }

  if (method === 'POST' && pathname === '/auth/register') {
    await delay(120);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = body.password;
    const role = body.role;

    if (!name || !email || !password || !role) {
      throw createApiError(400, 'All fields are required: name, email, password, role');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw createApiError(400, 'Password must be at least 6 characters');
    }
    if (!['dev', 'client'].includes(role)) {
      throw createApiError(400, 'Role must be "dev" or "client"');
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw createApiError(409, 'Email already registered');
    }

    const user = {
      id: db.nextIds.users++,
      name,
      email,
      password,
      role,
      created_at: toSqliteTimestamp(new Date()),
    };
    db.users.push(user);

    // Enroll new demo visitors in the starter project so the workspace is immediately populated
    if (db.projects.some((p) => p.id === 1)) {
      db.project_members.push({ project_id: 1, user_id: user.id });
    }

    saveDb(db);
    return { token: makeToken(user), user: sanitizeUser(user) };
  }

  if (method === 'GET' && pathname === '/auth/me') {
    const user = requireUser(db, token);
    return { user: { ...sanitizeUser(user), created_at: user.created_at } };
  }

  // All remaining routes require auth
  const user = requireUser(db, token);

  // === Projects ===
  if (method === 'GET' && pathname === '/projects') {
    const memberProjectIds = new Set(
      db.project_members.filter((m) => m.user_id === user.id).map((m) => m.project_id)
    );
    const projects = db.projects
      .filter((p) => memberProjectIds.has(p.id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { projects };
  }

  if (method === 'POST' && pathname === '/projects') {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) throw createApiError(400, 'Project name is required');

    const project = {
      id: db.nextIds.projects++,
      name,
      created_by: user.id,
      created_at: toSqliteTimestamp(new Date()),
    };
    db.projects.push(project);
    db.project_members.push({ project_id: project.id, user_id: user.id });
    saveDb(db);
    return { project };
  }

  const membersMatch = pathname.match(/^\/projects\/(\d+)\/members$/);
  if (membersMatch) {
    const projectId = Number(membersMatch[1]);
    requireMembership(db, user.id, projectId);

    if (method === 'GET') {
      const ids = new Set(
        db.project_members.filter((m) => m.project_id === projectId).map((m) => m.user_id)
      );
      const members = db.users.filter((u) => ids.has(u.id)).map(sanitizeUser);
      return { members };
    }

    if (method === 'POST') {
      if (user.role !== 'dev') {
        throw createApiError(403, "Access denied. Requires 'dev' role.");
      }
      const rawEmails = Array.isArray(body.emails)
        ? body.emails
        : body.email
          ? [body.email]
          : [];
      const emailsToInvite = [
        ...new Set(rawEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)),
      ];
      if (!emailsToInvite.length) {
        throw createApiError(400, 'At least one email is required');
      }

      const added = [];
      const notFound = [];
      for (const email of emailsToInvite) {
        const found = db.users.find((u) => u.email.toLowerCase() === email);
        if (found) {
          if (!db.project_members.some((m) => m.project_id === projectId && m.user_id === found.id)) {
            db.project_members.push({ project_id: projectId, user_id: found.id });
          }
          added.push({ id: found.id, name: found.name, email: found.email });
        } else {
          notFound.push(email);
        }
      }
      saveDb(db);
      return {
        message: added.length > 0 ? 'Members processed' : 'No new members added',
        added,
        notFound,
      };
    }
  }

  const memberDeleteMatch = pathname.match(/^\/projects\/(\d+)\/members\/(\d+)$/);
  if (method === 'DELETE' && memberDeleteMatch) {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const projectId = Number(memberDeleteMatch[1]);
    const targetUserId = Number(memberDeleteMatch[2]);
    requireMembership(db, user.id, projectId);

    const project = db.projects.find((p) => p.id === projectId);
    if (!project) throw createApiError(404, 'Project not found');
    if (project.created_by === targetUserId) {
      throw createApiError(403, 'Cannot remove the project owner');
    }

    db.project_members = db.project_members.filter(
      (m) => !(m.project_id === projectId && m.user_id === targetUserId)
    );
    saveDb(db);
    return { message: 'Member removed successfully' };
  }

  // === Tasks ===
  if (method === 'GET' && pathname === '/tasks') {
    const projectId = Number(url.searchParams.get('projectId'));
    if (!projectId) throw createApiError(400, 'projectId query parameter is required');
    requireMembership(db, user.id, projectId);

    const tasks = db.tasks
      .filter((t) => t.project_id === projectId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { tasks };
  }

  if (method === 'POST' && pathname === '/tasks') {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const projectId = Number(body.projectId);
    if (!title) throw createApiError(400, 'Task title is required');
    if (!projectId) throw createApiError(400, 'projectId is required');
    requireMembership(db, user.id, projectId);

    await delay(180);
    const nowTs = toSqliteTimestamp(new Date());
    const taskId = db.nextIds.tasks++;
    const task = {
      id: taskId,
      project_id: projectId,
      task_key: `WDS-${String(taskId).padStart(3, '0')}`,
      title,
      status: 'todo',
      tags: Array.isArray(body.tags) ? body.tags : [],
      commit_log: [],
      created_at: nowTs,
      updated_at: nowTs,
    };
    db.tasks.push(task);

    db.timeline_events.push({
      id: db.nextIds.timeline++,
      task_id: taskId,
      project_id: projectId,
      title: generateDemoClientTitle(title),
      content: translateDemoForClient(title, 'todo'),
      status: 'todo',
      client_feedback: [],
      raw_content: title,
      created_at: nowTs,
    });

    saveDb(db);
    return { task };
  }

  const taskStatusMatch = pathname.match(/^\/tasks\/(\d+)\/status$/);
  if (method === 'PATCH' && taskStatusMatch) {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const taskId = Number(taskStatusMatch[1]);
    const status = body.status;
    if (!['todo', 'in-progress', 'done', 'archived'].includes(status)) {
      throw createApiError(400, 'Invalid status. Must be: todo, in-progress, done, archived');
    }

    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) throw createApiError(404, 'Task not found');
    requireMembership(db, user.id, task.project_id);

    const nowTs = toSqliteTimestamp(new Date());
    task.status = status;
    task.updated_at = nowTs;

    if (status === 'archived') {
      const ev = db.timeline_events.find((e) => e.task_id === taskId);
      if (ev) ev.status = 'archived';
    } else {
      await delay(180);
      const clientTitle = generateDemoClientTitle(task.title);
      const clientContent = translateDemoForClient(task.title, status);
      const ev = db.timeline_events.find((e) => e.task_id === taskId);
      if (ev) {
        ev.title = clientTitle;
        ev.content = clientContent;
        ev.status = status;
        ev.raw_content = task.title;
        ev.created_at = nowTs;
      } else {
        db.timeline_events.push({
          id: db.nextIds.timeline++,
          task_id: taskId,
          project_id: task.project_id,
          title: clientTitle,
          content: clientContent,
          status,
          client_feedback: [],
          raw_content: task.title,
          created_at: nowTs,
        });
      }
    }

    saveDb(db);
    return { task };
  }

  const taskPermDeleteMatch = pathname.match(/^\/tasks\/(\d+)\/permanent$/);
  if (method === 'DELETE' && taskPermDeleteMatch) {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const taskId = Number(taskPermDeleteMatch[1]);
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) throw createApiError(404, 'Task not found');
    requireMembership(db, user.id, task.project_id);

    db.timeline_events = db.timeline_events.filter((e) => e.task_id !== taskId);
    db.tasks = db.tasks.filter((t) => t.id !== taskId);
    saveDb(db);
    return { success: true };
  }

  const taskArchiveMatch = pathname.match(/^\/tasks\/(\d+)$/);
  if (method === 'DELETE' && taskArchiveMatch) {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const taskId = Number(taskArchiveMatch[1]);
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) throw createApiError(404, 'Task not found');
    requireMembership(db, user.id, task.project_id);

    task.status = 'archived';
    task.updated_at = toSqliteTimestamp(new Date());
    const ev = db.timeline_events.find((e) => e.task_id === taskId);
    if (ev) ev.status = 'archived';
    saveDb(db);
    return { success: true, status: 'archived' };
  }

  // === Timeline ===
  if (method === 'GET' && pathname === '/timeline') {
    const projectId = Number(url.searchParams.get('projectId'));
    if (!projectId) throw createApiError(400, 'projectId is required');
    requireMembership(db, user.id, projectId);

    const events = db.timeline_events
      .filter((e) => e.project_id === projectId && e.status !== 'archived')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((e) => ({
        ...e,
        time: formatRelativeTime(e.created_at),
        client_feedback: Array.isArray(e.client_feedback) ? e.client_feedback : [],
      }));
    return { events };
  }

  const feedbackMatch = pathname.match(/^\/timeline\/(\d+)\/feedback$/);
  if (method === 'PATCH' && feedbackMatch) {
    const eventId = Number(feedbackMatch[1]);
    const text = typeof body.feedback === 'string' ? body.feedback.trim() : '';
    if (!text) throw createApiError(400, 'feedback is required');

    const ev = db.timeline_events.find((e) => e.id === eventId);
    if (!ev) throw createApiError(404, 'Event not found');
    requireMembership(db, user.id, ev.project_id);

    if (!Array.isArray(ev.client_feedback)) ev.client_feedback = [];
    ev.client_feedback.push({
      userId: user.id,
      userName: user.name,
      text,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    return { event: { ...ev, time: formatRelativeTime(ev.created_at) } };
  }

  // === Developer Profiles ===
  if (method === 'GET' && pathname === '/profile/me') {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const profile = db.developer_profiles.find((p) => p.user_id === user.id);
    return { profile: formatProfile(profile, user) };
  }

  if (method === 'PUT' && pathname === '/profile/me') {
    if (user.role !== 'dev') {
      throw createApiError(403, "Access denied. Requires 'dev' role.");
    }
    const {
      headline,
      bio,
      skills,
      hourly_rate,
      availability,
      github_url,
      portfolio_url,
      contact_email,
      avatar_url,
    } = body;

    if (availability && !['available', 'busy', 'unavailable'].includes(availability)) {
      throw createApiError(400, 'Availability must be "available", "busy", or "unavailable"');
    }
    if (skills && !Array.isArray(skills)) {
      throw createApiError(400, 'Skills must be an array of strings');
    }
    if (!isSafeUrl(github_url) || !isSafeUrl(portfolio_url) || !isSafeUrl(avatar_url)) {
      throw createApiError(400, 'URLs must start with http://, https://, or /');
    }

    const updated = {
      user_id: user.id,
      headline: headline || '',
      bio: bio || '',
      skills: Array.isArray(skills) ? skills : [],
      hourly_rate: hourly_rate || '',
      availability: availability || 'available',
      github_url: github_url || '',
      portfolio_url: portfolio_url || '',
      contact_email: contact_email || '',
      avatar_url: avatar_url || '/dev-avatar.png',
      updated_at: toSqliteTimestamp(new Date()),
    };
    const idx = db.developer_profiles.findIndex((p) => p.user_id === user.id);
    if (idx >= 0) db.developer_profiles[idx] = updated;
    else db.developer_profiles.push(updated);

    saveDb(db);
    return { profile: formatProfile(updated, user) };
  }

  const profileMatch = pathname.match(/^\/profile\/(\d+)$/);
  if (method === 'GET' && profileMatch) {
    const targetUserId = Number(profileMatch[1]);
    const targetUser = db.users.find((u) => u.id === targetUserId);
    if (!targetUser) throw createApiError(404, 'User not found');
    if (targetUser.role !== 'dev') {
      throw createApiError(400, 'Profile is only available for developers');
    }
    const profile = db.developer_profiles.find((p) => p.user_id === targetUserId);
    return { profile: formatProfile(profile, targetUser) };
  }

  throw createApiError(404, `Unknown demo endpoint: ${method} ${pathname}`);
}
