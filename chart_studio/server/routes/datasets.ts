import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, logActivity } from '../db/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

interface DatasetRow {
  id: string;
  user_id: string;
  name: string;
  source_type: string;
  columns_json: string;
  rows_json: string;
  created_at: string;
  updated_at: string;
}

function mapDataset(row: DatasetRow) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    sourceType: row.source_type,
    columns: JSON.parse(row.columns_json || '[]'),
    rows: JSON.parse(row.rows_json || '[]'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.queryAll<DatasetRow>(
      `SELECT * FROM datasets WHERE user_id = $1 ORDER BY updated_at DESC`,
      [req.user!.userId],
    );
    res.json({ datasets: rows.map(mapDataset) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/', async (req: AuthedRequest, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const sourceType = String(req.body?.sourceType ?? 'manual').trim();
    const columns = Array.isArray(req.body?.columns) ? req.body.columns : [];
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];

    if (!name) {
      res.status(400).json({ error: 'Dataset name is required' });
      return;
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO datasets (id, user_id, name, source_type, columns_json, rows_json, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, req.user!.userId, name, sourceType, JSON.stringify(columns), JSON.stringify(rows), now, now],
    );
    await logActivity(req.user!.userId, 'dataset_created', 'dataset', id, `Imported dataset "${name}" (${rows.length} rows)`);

    const row = await db.queryOne<DatasetRow>(`SELECT * FROM datasets WHERE id = $1`, [id]);
    res.status(201).json({ dataset: mapDataset(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/:id', async (req: AuthedRequest, res) => {
  try {
    const existing = await db.queryOne<DatasetRow>(
      `SELECT * FROM datasets WHERE id = $1 AND user_id = $2`,
      [String(req.params.id), req.user!.userId],
    );
    if (!existing) {
      res.status(404).json({ error: 'Dataset not found' });
      return;
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const columns = req.body?.columns !== undefined ? req.body.columns : JSON.parse(existing.columns_json);
    const rows = req.body?.rows !== undefined ? req.body.rows : JSON.parse(existing.rows_json);
    const now = new Date().toISOString();

    await db.execute(
      `UPDATE datasets SET name = $1, columns_json = $2, rows_json = $3, updated_at = $4
       WHERE id = $5 AND user_id = $6`,
      [name, JSON.stringify(columns), JSON.stringify(rows), now, existing.id, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'dataset_updated', 'dataset', existing.id, `Updated dataset "${name}"`);

    const row = await db.queryOne<DatasetRow>(`SELECT * FROM datasets WHERE id = $1`, [existing.id]);
    res.json({ dataset: mapDataset(row!) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/:id', async (req: AuthedRequest, res) => {
  try {
    const datasetId = String(req.params.id);
    await db.execute(
      `DELETE FROM datasets WHERE id = $1 AND user_id = $2`,
      [datasetId, req.user!.userId],
    );
    await logActivity(req.user!.userId, 'dataset_deleted', 'dataset', datasetId, 'Deleted dataset');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
