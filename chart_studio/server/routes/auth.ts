import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, hashPassword, seedUserStarterWorkspace, logActivity } from '../db/index.js';
import {
  requireAuth,
  signAuthToken,
  verifyPassword,
  type AuthedRequest,
} from '../middleware/auth.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  avatar_color: string;
  created_at: string;
}

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const role = String(req.body?.role ?? 'Analyst').trim() || 'Analyst';

    if (name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters' });
      return;
    }
    if (!email.includes('@')) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    const existing = await db.queryOne<{ id: string }>(
      `SELECT id FROM users WHERE email = $1`,
      [email],
    );
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const avatarColors = ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6'];
    const avatarColor = avatarColors[name.length % avatarColors.length];

    await db.execute(
      `INSERT INTO users (id, name, email, password_hash, role, avatar_color, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, name, email, hashPassword(password), role, avatarColor, now],
    );

    await seedUserStarterWorkspace(id);

    const token = signAuthToken({ userId: id, email, name });
    res.status(201).json({
      token,
      user: { id, name, email, role, avatarColor, createdAt: now },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const user = await db.queryOne<UserRow>(
      `SELECT * FROM users WHERE email = $1`,
      [email],
    );
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });
    await logActivity(user.id, 'login', 'user', user.id, 'Signed in to PrismChart Studio');

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await db.queryOne<UserRow>(
      `SELECT * FROM users WHERE id = $1`,
      [req.user!.userId],
    );
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/profile', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const role = String(req.body?.role ?? 'Analyst').trim();
    const avatarColor = String(req.body?.avatarColor ?? '#6366f1').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters' });
      return;
    }

    await db.execute(
      `UPDATE users SET name = $1, role = $2, avatar_color = $3 WHERE id = $4`,
      [name, role, avatarColor, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'profile_updated', 'user', req.user!.userId, `Updated profile (${name})`);

    const user = await db.queryOne<UserRow>(
      `SELECT * FROM users WHERE id = $1`,
      [req.user!.userId],
    );
    res.json({
      user: {
        id: user!.id,
        name: user!.name,
        email: user!.email,
        role: user!.role,
        avatarColor: user!.avatar_color,
        createdAt: user!.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
