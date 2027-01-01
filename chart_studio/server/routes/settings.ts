import { Router } from 'express';
import { db, logActivity } from '../db/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

interface SettingsRow {
  user_id: string;
  settings_json: string;
  updated_at: string;
}

interface ActivityRow {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const row = await db.queryOne<SettingsRow>(
      `SELECT * FROM user_settings WHERE user_id = $1`,
      [req.user!.userId],
    );
    res.json({
      settings: row ? JSON.parse(row.settings_json) : {},
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/', async (req: AuthedRequest, res) => {
  try {
    const settings = req.body?.settings ?? {};
    const now = new Date().toISOString();
    const existing = await db.queryOne<{ user_id: string }>(
      `SELECT user_id FROM user_settings WHERE user_id = $1`,
      [req.user!.userId],
    );

    if (existing) {
      await db.execute(
        `UPDATE user_settings SET settings_json = $1, updated_at = $2 WHERE user_id = $3`,
        [JSON.stringify(settings), now, req.user!.userId],
      );
    } else {
      await db.execute(
        `INSERT INTO user_settings (user_id, settings_json, updated_at) VALUES ($1, $2, $3)`,
        [req.user!.userId, JSON.stringify(settings), now],
      );
    }

    await logActivity(req.user!.userId, 'settings_updated', 'settings', req.user!.userId, 'Updated workspace preferences');
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/activity', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<ActivityRow>(
      `SELECT * FROM activity_logs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 60`,
      [req.user!.userId],
    );
    res.json({
      activities: rows.map((r) => ({
        id: r.id,
        action: r.action,
        entityType: r.entity_type,
        entityId: r.entity_id,
        summary: r.summary,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
