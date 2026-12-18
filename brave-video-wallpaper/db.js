// Stockage des vidéos dans IndexedDB (les fichiers peuvent peser plusieurs centaines de Mo).
const DB_NAME = 'video-wallpaper';
const STORE = 'videos';
let dbPromise;

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

/** video = { name, blob } pour un fichier, ou { name, url } pour un lien. Retourne l'id. */
export const addVideo = (video) => run('readwrite', (s) => s.add({ ...video, addedAt: Date.now() }));
export const listVideos = () => run('readonly', (s) => s.getAll());
export const deleteVideo = (id) => run('readwrite', (s) => s.delete(id));
