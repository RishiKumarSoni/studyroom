import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const { STUDY_REPO: repo, STUDY_TOKEN: token, UPLOAD_KEY: key, STUDY_SYNC_ROOMS } = process.env;
const remote = Boolean(repo || token);
const root = resolve(import.meta.dirname, '.study-data');
const digest = bytes => createHash('sha256').update(bytes).digest();
const error = (status, message) => Object.assign(new Error(message), { status });

async function contents(path, body) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo || '') || !token) {
    throw error(503, 'Set both STUDY_REPO and STUDY_TOKEN on the server.');
  }
  let response;
  try {
    response = await fetch('https://api.github.com/repos/' + repo + '/contents/' + path, {
      method: body ? 'PUT' : 'GET',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
      redirect: 'error'
    });
  } catch {
    throw error(502, 'Could not reach GitHub. Try again shortly.');
  }
  if (!body && response.status === 404) return null;
  if (!response.ok) throw error(502, 'GitHub storage request failed (' + response.status + '). Check repository access and limits.');
  return response.json();
}

// GitHub's contents API requires serial writes to a branch.
let pending = Promise.resolve();
function enqueue(job) {
  const result = pending.then(job);
  pending = result.catch(() => {});
  return result;
}

function pdfEntry(file, url = '/pdfs/' + file) {
  return { name: file.replace(/-[a-f0-9]{20}\.pdf$/, '.pdf'), path: 'pdfs/' + file, url };
}

export async function uploadPDF({ name, data, key: supplied }) {
  if (!key && (remote || process.env.NODE_ENV === 'production')) throw error(503, 'Server upload key is missing.');
  if (key && (typeof supplied !== 'string' || !timingSafeEqual(digest(supplied), digest(key)))) {
    throw error(403, 'Enter the host upload key.');
  }
  if (typeof data !== 'string' || data.length > 13981016 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    throw error(400, 'Send a PDF up to 10 MiB.');
  }
  const bytes = Buffer.from(data, 'base64');
  if (bytes.length > 10485760 || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) || !bytes.subarray(-1024).includes('%%EOF')) {
    throw error(400, 'Select a valid PDF up to 10 MiB.');
  }
  const stem = String(name || '').replace(/\.pdf$/i, '').replace(/[^a-z0-9_-]+/gi, '-').slice(0, 64) || 'Book';
  const file = stem + '-' + digest(bytes).toString('hex').slice(0, 20) + '.pdf';
  const entry = pdfEntry(file);
  if (!remote) {
    await mkdir(root + '/pdfs', { recursive: true });
    await writeFile(root + '/' + entry.path, bytes);
    return entry;
  }
  return enqueue(async () => {
    const existing = await contents(entry.path);
    if (existing) return pdfEntry(file, existing.download_url);
    const saved = await contents(entry.path, { message: 'Add study PDF ' + stem, content: bytes.toString('base64') });
    return pdfEntry(file, saved.content.download_url);
  });
}

export async function listPDFs() {
  if (remote) {
    const entries = await contents('pdfs') || [];
    return entries.filter(f => f.type === 'file' && /\.pdf$/i.test(f.name) && f.download_url)
      .map(f => pdfEntry(f.name, f.download_url));
  }
  await mkdir(root + '/pdfs', { recursive: true });
  return (await readdir(root + '/pdfs')).filter(f => /^[\w-]+\.pdf$/.test(f)).map(f => pdfEntry(f));
}

const queued = new Map();
let nextWrite = 0;

export async function syncRoom(roomId, snapshot) {
  if (!snapshot.revealed || (remote && STUDY_SYNC_ROOMS !== 'true')) return;
  const { round, position, total, mode, question, counts, players } = snapshot;
  const { topic, question: prompt, options, answer, explanation } = question;
  const json = JSON.stringify({
    round, position, total, mode, question: { topic, question: prompt, options, answer, explanation },
    counts, participants: players.length, updatedAt: new Date().toISOString()
  }, null, 2) + '\n';
  // Public filenames must not serve as invitations, even for short room codes.
  const id = createHmac('sha256', key || token || 'local').update(roomId).digest('hex').slice(0, 32);
  const path = 'rooms/' + id + '.json';
  if (!remote) {
    await mkdir(root + '/rooms', { recursive: true });
    return writeFile(root + '/' + path, json);
  }
  if (queued.has(id)) {
    queued.get(id).json = json;
    return queued.get(id).done;
  }
  if (queued.size >= 30) throw error(429, 'Room sync queue is full.');
  const task = { json };
  queued.set(id, task);
  task.done = (async () => {
    // Coalesce fast rounds into a latest-result snapshot, at most 30 commits/minute.
    const due = Math.max(Date.now() + 60000, nextWrite);
    nextWrite = due + 2000;
    await new Promise(done => setTimeout(done, due - Date.now()));
    return enqueue(async () => {
      queued.delete(id);
      const current = await contents(path);
      await contents(path, {
        message: 'Save latest study result', sha: current?.sha,
        content: Buffer.from(task.json).toString('base64')
      });
    });
  })();
  return task.done;
}
