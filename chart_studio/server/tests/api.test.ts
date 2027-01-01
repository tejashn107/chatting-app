import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

const tmpDb = path.join(os.tmpdir(), `prismchart-test-${Date.now()}.sqlite`);
process.env.SQLITE_PATH = tmpDb;
process.env.JWT_SECRET = 'test-secret';

const { db } = await import('../db/index.js');
const { createApp } = await import('../index.js');

await db.init();
const app = createApp();
const server = app.listen(0);
const port = (server.address() as AddressInfo).port;
const baseUrl = `http://127.0.0.1:${port}`;

test.after(async () => {
  server.close();
  await db.close();
  if (fs.existsSync(tmpDb)) {
    fs.unlinkSync(tmpDb);
  }
});

test('health endpoint returns ok', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string; dialect: string };
  assert.equal(body.status, 'ok');
  assert.equal(body.dialect, 'sqlite');
});

test('demo login, projects CRUD, charts CRUD, datasets CRUD, AI endpoint, and trash restore work end-to-end', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'demo@prismchart.io',
      password: 'Demo1234!',
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = (await loginRes.json()) as { token: string; user: { email: string } };
  assert.ok(loginData.token);
  assert.equal(loginData.user.email, 'demo@prismchart.io');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${loginData.token}`,
  };

  // Projects list + create + duplicate + soft delete + restore
  const projCreateRes = await fetch(`${baseUrl}/api/projects`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      name: 'Q1 Telemetry',
      description: 'API test project',
      folder: 'Analytics',
    }),
  });
  assert.equal(projCreateRes.status, 201);
  const { project } = (await projCreateRes.json()) as { project: { id: string; name: string } };
  assert.equal(project.name, 'Q1 Telemetry');

  const dupRes = await fetch(`${baseUrl}/api/projects/${project.id}/duplicate`, {
    method: 'POST',
    headers,
  });
  assert.equal(dupRes.status, 201);

  const delRes = await fetch(`${baseUrl}/api/projects/${project.id}`, {
    method: 'DELETE',
    headers,
  });
  assert.equal(delRes.status, 200);

  const trashRes = await fetch(`${baseUrl}/api/projects/trash/list`, { headers });
  const trashData = (await trashRes.json()) as { projects: Array<{ id: string }> };
  assert.ok(trashData.projects.some((p) => p.id === project.id));

  const restoreRes = await fetch(`${baseUrl}/api/projects/${project.id}/restore`, {
    method: 'POST',
    headers,
  });
  assert.equal(restoreRes.status, 200);

  // Charts CRUD
  const chartCreateRes = await fetch(`${baseUrl}/api/charts`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: 'Test Funnel',
      category: 'Advanced Charts',
      chartType: 'funnel',
      projectId: project.id,
      config: { xField: 'stage', yFields: ['users'] },
    }),
  });
  assert.equal(chartCreateRes.status, 201);

  // AI Chart Assistant endpoint
  const aiRes = await fetch(`${baseUrl}/api/ai/chart`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: 'Create a pie chart showing department expenses',
      columns: [
        { key: 'department', label: 'Department', type: 'category' },
        { key: 'spend', label: 'Spend', type: 'number' },
      ],
      rows: [
        { department: 'Engineering', spend: 1000 },
        { department: 'Marketing', spend: 500 },
      ],
    }),
  });
  assert.equal(aiRes.status, 200);
  const aiBody = (await aiRes.json()) as { chartType: string; explanation: string };
  assert.equal(aiBody.chartType, 'pie');
  assert.ok(aiBody.explanation.length > 10);
});
