import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const API_URL = process.env.API_URL || 'http://localhost:3001';

async function login(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.ok, true, `login failed: ${res.status}`);
  const data = await res.json();
  assert.ok(data.access_token);
  return data.access_token;
}

async function authed(token, url, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(url, { ...init, headers });
}

test('auth: seeded analyst can login', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  assert.ok(token);
});

test('workspaces: list is accessible and non-empty', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  const res = await authed(token, `${API_URL}/workspaces`);
  assert.equal(res.ok, true);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);
});

test('documents: upload + list works (txt)', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  const wsRes = await authed(token, `${API_URL}/workspaces`);
  const workspaces = await wsRes.json();
  const ws = workspaces[0];
  assert.ok(ws?.slug);

  const demoFilePath = path.resolve(process.cwd(), 'demo-files', 'vendor-proposal.txt');
  const fileBuf = await fs.readFile(demoFilePath);

  const form = new FormData();
  form.append('file', new Blob([fileBuf], { type: 'text/plain' }), 'vendor-proposal.txt');

  const upRes = await authed(token, `${API_URL}/workspaces/${ws.slug}/documents`, {
    method: 'POST',
    body: form,
  });
  assert.equal(upRes.ok, true, `upload failed: ${upRes.status}`);

  const listRes = await authed(token, `${API_URL}/workspaces/${ws.slug}/documents`);
  assert.equal(listRes.ok, true);
  const docs = await listRes.json();
  assert.ok(Array.isArray(docs));
  assert.ok(docs.length >= 1);
});

test('status: system status endpoint responds', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  const res = await authed(token, `${API_URL}/status`);
  assert.equal(res.ok, true);
  const data = await res.json();
  assert.ok(data.status);
  assert.ok(Array.isArray(data.queues));
});

test('search: semantic search endpoint responds with array', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  const wsRes = await authed(token, `${API_URL}/workspaces`);
  const workspaces = await wsRes.json();
  const ws = workspaces[0];
  const res = await authed(
    token,
    `${API_URL}/workspaces/${ws.slug}/search?q=${encodeURIComponent('SLA uptime')}`
  );
  assert.equal(res.ok, true);
  const data = await res.json();
  assert.ok(Array.isArray(data));
});

test('comparisons: create run succeeds (may complete async)', async () => {
  const token = await login('analyst@claritydesk.local', 'password123');
  const wsRes = await authed(token, `${API_URL}/workspaces`);
  const workspaces = await wsRes.json();
  const ws = workspaces[0];

  const docsRes = await authed(token, `${API_URL}/workspaces/${ws.slug}/documents`);
  const docs = await docsRes.json();
  if (!Array.isArray(docs) || docs.length < 1) return;

  const docIds = docs.slice(0, 2).map((d) => d.id);
  if (docIds.length < 1) return;

  const res = await authed(token, `${API_URL}/workspaces/${ws.slug}/comparisons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentIds: docIds, title: 'Smoke comparison' }),
  });
  assert.equal(res.ok, true);
  const run = await res.json();
  assert.ok(run.id);
});

