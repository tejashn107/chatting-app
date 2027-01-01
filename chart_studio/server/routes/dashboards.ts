import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, logActivity } from '../db/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

interface DashboardRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  pages_json: string;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

function mapDashboard(row: DashboardRow) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    pages: JSON.parse(row.pages_json || '[]'),
    isFavorite: Boolean(row.is_favorite),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<DashboardRow>(
      `SELECT * FROM dashboards WHERE user_id = $1 ORDER BY updated_at DESC`,
      [req.user!.userId],
    );
    res.json({ dashboards: rows.map(mapDashboard) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/', async (req: AuthedRequest, res) => {
  try {
    const name = String(req.body?.name ?? 'New Dashboard').trim() || 'New Dashboard';
    const description = String(req.body?.description ?? '');
    const pages = Array.isArray(req.body?.pages)
      ? req.body.pages
      : [{ id: randomUUID(), name: 'Page 1', widgets: [] }];
    const id = randomUUID();
    const now = new Date().toISOString();

    await db.execute(
      `INSERT INTO dashboards (id, user_id, name, description, pages_json, is_favorite, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 0, $6, $7)`,
      [id, req.user!.userId, name, description, JSON.stringify(pages), now, now],
    );
    await logActivity(req.user!.userId, 'dashboard_created', 'dashboard', id, `Created dashboard "${name}"`);

    const row = await db.queryOne<DashboardRow>(`SELECT * FROM dashboards WHERE id = $1`, [id]);
    res.status(201).json({ dashboard: mapDashboard(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/:id', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<DashboardRow>(
      `SELECT * FROM dashboards WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const description = req.body?.description !== undefined ? String(req.body.description) : existing.description;
    const pages = req.body?.pages !== undefined ? req.body.pages : JSON.parse(existing.pages_json);
    const isFavorite = req.body?.isFavorite !== undefined ? Boolean(req.body.isFavorite) : Boolean(existing.is_favorite);
    const now = new Date().toISOString();

    await db.execute(
      `UPDATE dashboards SET name = $1, description = $2, pages_json = $3, is_favorite = $4, updated_at = $5
       WHERE id = $6 AND user_id = $7`,
      [name, description, JSON.stringify(pages), isFavorite ? 1 : 0, now, existing.id, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'dashboard_updated', 'dashboard', existing.id, `Saved dashboard layout "${name}"`);

    const row = await db.queryOne<DashboardRow>(`SELECT * FROM dashboards WHERE id = $1`, [existing.id]);
    res.json({ dashboard: mapDashboard(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/:id', async (req: AuthedRequest, res) => {
  try {
    await db.execute(
      `DELETE FROM dashboards WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
