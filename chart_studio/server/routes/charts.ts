import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, logActivity } from '../db/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

interface ChartRow {
  id: string;
  user_id: string;
  project_id: string | null;
  dataset_id: string | null;
  title: string;
  subtitle: string;
  category: string;
  chart_type: string;
  config_json: string;
  history_json: string;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

function mapChart(row: ChartRow) {
  return {
    id: row.id,
    userId: row.user_id,
    projectId: row.project_id,
    datasetId: row.dataset_id,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    chartType: row.chart_type,
    config: JSON.parse(row.config_json || '{}'),
    history: JSON.parse(row.history_json || '[]'),
    isFavorite: Boolean(row.is_favorite),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<ChartRow>(
      `SELECT * FROM charts WHERE user_id = $1 ORDER BY updated_at DESC`,
      [req.user!.userId],
    );
    res.json({ charts: rows.map(mapChart) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/', async (req: AuthedRequest, res) => {
  try {
    const title = String(req.body?.title ?? 'Untitled Chart').trim() || 'Untitled Chart';
    const subtitle = String(req.body?.subtitle ?? '');
    const category = String(req.body?.category ?? 'Basic Charts');
    const chartType = String(req.body?.chartType ?? 'column');
    const projectId = req.body?.projectId ? String(req.body.projectId) : null;
    const datasetId = req.body?.datasetId ? String(req.body.datasetId) : null;
    const config = req.body?.config ?? {};
    const isFavorite = Boolean(req.body?.isFavorite);

    const id = randomUUID();
    const now = new Date().toISOString();
    const history = [{ timestamp: now, note: `Created ${chartType} chart "${title}"` }];

    await db.execute(
      `INSERT INTO charts (id, user_id, project_id, dataset_id, title, subtitle, category, chart_type, config_json, history_json, is_favorite, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [id, req.user!.userId, projectId, datasetId, title, subtitle, category, chartType, JSON.stringify(config), JSON.stringify(history), isFavorite ? 1 : 0, now, now],
    );
    await logActivity(req.user!.userId, 'chart_created', 'chart', id, `Created ${chartType} chart "${title}"`);

    const row = await db.queryOne<ChartRow>(`SELECT * FROM charts WHERE id = $1`, [id]);
    res.status(201).json({ chart: mapChart(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/:id', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<ChartRow>(
      `SELECT * FROM charts WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Chart not found' });
      return;
    }

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const subtitle = req.body?.subtitle !== undefined ? String(req.body.subtitle) : existing.subtitle;
    const category = req.body?.category !== undefined ? String(req.body.category) : existing.category;
    const chartType = req.body?.chartType !== undefined ? String(req.body.chartType) : existing.chart_type;
    const projectId = req.body?.projectId !== undefined ? (req.body.projectId ? String(req.body.projectId) : null) : existing.project_id;
    const datasetId = req.body?.datasetId !== undefined ? (req.body.datasetId ? String(req.body.datasetId) : null) : existing.dataset_id;
    const config = req.body?.config !== undefined ? req.body.config : JSON.parse(existing.config_json);
    const isFavorite = req.body?.isFavorite !== undefined ? Boolean(req.body.isFavorite) : Boolean(existing.is_favorite);
    const now = new Date().toISOString();

    const history = JSON.parse(existing.history_json || '[]') as Array<{ timestamp: string; note: string }>;
    history.unshift({ timestamp: now, note: req.body?.historyNote ? String(req.body.historyNote) : `Updated "${title}" (${chartType})` });

    await db.execute(
      `UPDATE charts SET project_id = $1, dataset_id = $2, title = $3, subtitle = $4, category = $5, chart_type = $6, config_json = $7, history_json = $8, is_favorite = $9, updated_at = $10
       WHERE id = $11 AND user_id = $12`,
      [projectId, datasetId, title, subtitle, category, chartType, JSON.stringify(config), JSON.stringify(history.slice(0, 30)), isFavorite ? 1 : 0, now, existing.id, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'chart_updated', 'chart', existing.id, `Updated chart "${title}"`);

    const row = await db.queryOne<ChartRow>(`SELECT * FROM charts WHERE id = $1`, [existing.id]);
    res.json({ chart: mapChart(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/:id/duplicate', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<ChartRow>(
      `SELECT * FROM charts WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Chart not found' });
      return;
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const newTitle = `${existing.title} (Copy)`;
    const history = [{ timestamp: now, note: `Duplicated from "${existing.title}"` }];

    await db.execute(
      `INSERT INTO charts (id, user_id, project_id, dataset_id, title, subtitle, category, chart_type, config_json, history_json, is_favorite, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, $11, $12)`,
      [id, req.user!.userId, existing.project_id, existing.dataset_id, newTitle, existing.subtitle, existing.category, existing.chart_type, existing.config_json, JSON.stringify(history), now, now],
    );
    await logActivity(req.user!.userId, 'chart_duplicated', 'chart', id, `Duplicated chart "${existing.title}"`);

    const row = await db.queryOne<ChartRow>(`SELECT * FROM charts WHERE id = $1`, [id]);
    res.status(201).json({ chart: mapChart(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/:id', async (req: AuthedRequest, res) => {
  try {
    const chartId = String(req.params.id);
    await db.execute(
      `DELETE FROM charts WHERE id = $1 AND user_id = $2`,
      [chartId, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'chart_deleted', 'chart', chartId, 'Deleted chart');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
