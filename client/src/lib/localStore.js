// Drafts that stay on this phone (IndexedDB) until the citizen taps "Send for review":
// the story, every answer and the draft itself. Nothing here is sent anywhere by itself.
// "Delete my documents" clears it. If IndexedDB is unavailable (some private modes),
// drafts live in memory for this visit only.
const DB = 'arzi';
const STORE = 'drafts';
const memory = new Map();

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no indexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(out?.result);
    tx.onerror = () => reject(tx.error);
  });
}

const safe = async (idb, mem) => {
  try {
    return await idb();
  } catch {
    return mem();
  }
};

export const saveDraft = (d) => safe(() => run('readwrite', (s) => s.put(d)), () => memory.set(d.id, d));
export const getDraft = (id) => safe(() => run('readonly', (s) => s.get(id)), () => memory.get(id));
export const deleteDraft = (id) => safe(() => run('readwrite', (s) => s.delete(id)), () => memory.delete(id));
export const clearDrafts = () => safe(() => run('readwrite', (s) => s.clear()), () => memory.clear());
export const listDrafts = () =>
  safe(
    () => run('readonly', (s) => s.getAll()),
    () => [...memory.values()],
  ).then((all) => (all ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

export const newDraftId = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(/[^A-Za-z0-9-]/g, '');
