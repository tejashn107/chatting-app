import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, logActivity } from '../db/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  folder: string;
  is_favorite: number;
  is_deleted: number;
  deleted_at: string | null;
  history_json: string;
  created_at: string;
  updated_at: string;
}

function mapProject(row: ProjectRow) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    folder: row.folder,
    isFavorite: Boolean(row.is_favorite),
    isDeleted: Boolean(row.is_deleted),
    deletedAt: row.deleted_at,
    history: JSON.parse(row.history_json || '[]'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<ProjectRow>(
      `SELECT * FROM projects WHERE user_id = $1 AND is_deleted = 0 ORDER BY updated_at DESC`,
      [req.user!.userId],
    );
    res.json({ projects: rows.map(mapProject) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/trash/list', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<ProjectRow>(
      `SELECT * FROM projects WHERE user_id = $1 AND is_deleted = 1 ORDER BY deleted_at DESC`,
      [req.user!.userId],
    );
    res.json({ projects: rows.map(mapProject) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/', async (req: AuthedRequest, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
      res.status(400).json({ error: 'Project name is required' });
      return;
    }
    const description = String(req.body?.description ?? '');
    const folder = String(req.body?.folder ?? 'General').trim() || 'General';
    const isFavorite = Boolean(req.body?.isFavorite);
    const id = randomUUID();
    const now = new Date().toISOString();
    const history = [{ timestamp: now, note: `Created project "${name}"` }];

    await db.execute(
      `INSERT INTO projects (id, user_id, name, description, folder, is_favorite, is_deleted, history_json, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
      [id, req.user!.userId, name, description, folder, isFavorite ? 1 : 0, JSON.stringify(history), now, now],
    );
    await logActivity(req.user!.userId, 'project_created', 'project', id, `Created project "${name}"`);

    const row = await db.queryOne<ProjectRow>(`SELECT * FROM projects WHERE id = $1`, [id]);
    res.status(201).json({ project: mapProject(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/:id', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<ProjectRow>(
      `SELECT * FROM projects WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const description = req.body?.description !== undefined ? String(req.body.description) : existing.description;
    const folder = req.body?.folder !== undefined ? String(req.body.folder).trim() || 'General' : existing.folder;
    const isFavorite = req.body?.isFavorite !== undefined ? Boolean(req.body.isFavorite) : Boolean(existing.is_favorite);
    const now = new Date().toISOString();

    const history = JSON.parse(existing.history_json || '[]') as Array<{ timestamp: string; note: string }>;
    history.unshift({ timestamp: now, note: req.body?.historyNote ? String(req.body.historyNote) : `Updated "${name}"` });

    await db.execute(
      `UPDATE projects SET name = $1, description = $2, folder = $3, is_favorite = $4, history_json = $5, updated_at = $6
       WHERE id = $7 AND user_id = $8`,
      [name, description, folder, isFavorite ? 1 : 0, JSON.stringify(history.slice(0, 25)), now, existing.id, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'project_updated', 'project', existing.id, `Updated project "${name}"`);

    const row = await db.queryOne<ProjectRow>(`SELECT * FROM projects WHERE id = $1`, [existing.id]);
    res.json({ project: mapProject(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/:id/duplicate', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<ProjectRow>(
      `SELECT * FROM projects WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const newName = `${existing.name} (Copy)`;
    const history = [{ timestamp: now, note: `Duplicated from "${existing.name}"` }];

    await db.execute(
      `INSERT INTO projects (id, user_id, name, description, folder, is_favorite, is_deleted, history_json, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
      [id, req.user!.userId, newName, existing.description, existing.folder, 0, JSON.stringify(history), now, now],
    );
    await logActivity(req.user!.userId, 'project_duplicated', 'project', id, `Duplicated project "${existing.name}"`);

    const row = await db.queryOne<ProjectRow>(`SELECT * FROM projects WHERE id = $1`, [id]);
    res.status(201).json({ project: mapProject(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/:id', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<ProjectRow>(
      `SELECT * FROM projects WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const now = new Date().toISOString();
    await db.execute(
      `UPDATE projects SET is_deleted = 1, deleted_at = $1, updated_at = $2 WHERE id = $3 AND user_id = $4`,
      [now, now, existing.id, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'project_deleted', 'project', existing.id, `Moved project "${existing.name}" to trash`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/:id/restore', async (req: AuthedRequest, res) => {
  try {
    const now = new Date().toISOString();
    const projectId = String(req.params.id);
    await db.execute(
      `UPDATE projects SET is_deleted = 0, deleted_at = NULL, updated_at = $1 WHERE id = $2 AND user_id = $3`,
      [now, projectId, req.user!.userId],
    );
    const row = await db.queryOne<ProjectRow>(`SELECT * FROM projects WHERE id = $1 AND user_id = $2`, [projectId, req.user!.userId]);
    if (!row) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    await logActivity(req.user!.userId, 'project_restored', 'project', row.id, `Restored project "${row.name}"`);
    res.json({ project: mapProject(row) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/:id/permanent', async (req: AuthedRequest, res) => {
  try {
    await db.execute(
      `DELETE FROM projects WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
