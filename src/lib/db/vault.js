/**
 * Offline-first IndexedDB vault — exactly 5 stores.
 *   shows(id) bits(id) sessions(id) outbox(seq) settings(key)
 * Every action is local-first and instant. Nothing here needs the network.
 */
const DB_NAME = 'laughloom-vault';
const DB_VERSION = 1;
export const STORE_NAMES = ['shows', 'bits', 'sessions', 'outbox', 'settings'];

let dbPromise = null;
const memory = new Map(STORE_NAMES.map((n) => [n, new Map()]));
let usingMemory = false;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      usingMemory = true;
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('shows')) db.createObjectStore('shows', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('bits')) db.createObjectStore('bits', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      usingMemory = true;
      resolve(null);
    };
  });
  return dbPromise;
}

let autoSeq = 1;

/** A tiny in-memory stand-in with the same shape as an IDBObjectStore. */
function memoryStore(store) {
  const map = memory.get(store);
  return {
    put(value) {
      let key = value.id ?? value.key ?? value.seq;
      if (store === 'outbox') {
        if (value.seq == null) value.seq = autoSeq++;
        key = value.seq;
      }
      if (key == null) key = autoSeq++;
      map.set(key, value);
      return { result: key };
    },
    get(key) {
      return { result: map.get(key) };
    },
    getAll() {
      return { result: [...map.values()] };
    },
    delete(key) {
      map.delete(key);
      return { result: undefined };
    },
    clear() {
      map.clear();
      return { result: undefined };
    }
  };
}

function tx(store, mode, run) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        if (!db) {
          usingMemory = true;
          try {
            const result = run(memoryStore(store));
            resolve(result && result.__req ? result.__req.result : result);
          } catch (err) {
            reject(err);
          }
          return;
        }
        const t = db.transaction(store, mode);
        const os = t.objectStore(store);
        let result;
        try {
          result = run(os);
        } catch (err) {
          reject(err);
          return;
        }
        t.oncomplete = () => resolve(result && result.__req ? result.__req.result : result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

function wrap(req) {
  return { __req: req };
}

export const vault = {
  get memoryOnly() {
    return usingMemory;
  },
  async ready() {
    await openDb();
    return true;
  },
  async put(store, value) {
    return tx(store, 'readwrite', (os) => wrap(os.put(value)));
  },
  async get(store, key) {
    return tx(store, 'readonly', (os) => wrap(os.get(key)));
  },
  async all(store) {
    return tx(store, 'readonly', (os) => wrap(os.getAll()));
  },
  async del(store, key) {
    return tx(store, 'readwrite', (os) => wrap(os.delete(key)));
  },
  async clear(store) {
    return tx(store, 'readwrite', (os) => wrap(os.clear()));
  },
  async settings() {
    const rows = (await this.all('settings')) || [];
    const out = {};
    for (const row of rows) out[row.key] = row.value;
    return out;
  },
  async setSetting(key, value) {
    return this.put('settings', { key, value, at: Date.now() });
  },
  async seed(seedData) {
    // shows store: venues, shows, comedians, follows, bookings, tickets
    for (const [key, value] of Object.entries(seedData.shows || {})) {
      await this.put('shows', { id: key, ...value });
    }
    for (const bit of seedData.bits || []) await this.put('bits', bit);
  },
  async counts() {
    const out = {};
    for (const name of STORE_NAMES) {
      const rows = (await this.all(name)) || [];
      out[name] = rows.length;
    }
    return out;
  }
};
