import test from 'node:test';
import assert from 'node:assert/strict';

// This file runs in its own node --test process. Never contact a real repository.
Object.assign(process.env, {
  STUDY_REPO: 'demo/books', STUDY_TOKEN: 'test-token', UPLOAD_KEY: 'test-key', STUDY_SYNC_ROOMS: 'true'
});
const { uploadPDF, syncRoom, listPDFs } = await import('./github.mjs?mock');

test('upload validates key and PDF, safely names files, and avoids duplicate commits', async t => {
  const files = [];
  const calls = t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url.endsWith('/pdfs')) return Response.json(files);
    if (request.method === 'PUT') {
      const file = { name: url.split('/').at(-1), type: 'file', download_url: 'https://example.org/file.pdf' };
      files.push(file);
      return Response.json({ content: file });
    }
    return files.length ? Response.json(files[0]) : new Response(null, {status: 404});
  });
  const book = { key: 'test-key', name: '../Math skills.pdf', data: Buffer.from('%PDF-1.7\n%%EOF').toString('base64') };
  await assert.rejects(uploadPDF({...book, key: 'wrong'}), {status: 403});
  await assert.rejects(uploadPDF({...book, data: 'SGVsbG8='}), {status: 400});
  assert.equal(calls.mock.callCount(), 0);
  const first = await uploadPDF(book);
  assert.match(first.path, /^pdfs\/[-\w]+\.pdf$/);
  assert.deepEqual(await uploadPDF(book), first);
  assert.deepEqual(await listPDFs(), [first]);
  assert.equal(files.length, 1);
});

test('GitHub receives only the latest revealed result without chat, credentials or names', async t => {
  t.mock.method(globalThis, 'setTimeout', fn => queueMicrotask(fn));
  const calls = t.mock.method(globalThis, 'fetch', async () => Response.json({sha: 'existing'}));
  const state = {
    players: [{ name: 'private-name' }], chat: ['private-chat'], token: 'private-token',
    question: { topic: 'Test', question: 'One + one?', options: ['1','2','3','4'], answer: 1 },
    counts: [0,1,0,0]
  };
  await syncRoom('private-room', state);
  assert.equal(calls.mock.callCount(), 0);
  await Promise.all([1, 2].map(round => syncRoom('private-room', {...state, round, revealed: true})));
  assert.equal(calls.mock.callCount(), 2);
  const [url, request] = calls.mock.calls[1].arguments;
  const body = JSON.parse(request.body);
  assert.equal(body.sha, 'existing');
  const saved = Buffer.from(body.content, 'base64').toString();
  assert.doesNotMatch(url + saved, /private-|test-token|test-key/);
  assert.equal(JSON.parse(saved).round, 2);
});
