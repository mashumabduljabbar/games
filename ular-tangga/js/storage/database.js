import { APP_CONFIG } from '../config.js';

const STORES = ['saves', 'history', 'statistics', 'achievements', 'tournaments'];

class Database {
  constructor() {
    this.db = null;
    this.memoryFallback = new Map();
  }

  async open() {
    if (this.db) return this.db;
    if (typeof indexedDB === 'undefined') {
      return null;
    }
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(APP_CONFIG.DB_NAME, APP_CONFIG.DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'id' });
          }
        }
      };
      req.onsuccess = () => {
        this.db = req.result;
        resolve(this.db);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async put(storeName, record) {
    const db = await this.open().catch(() => null);
    if (!db) {
      this.memoryFallback.set(`${storeName}:${record.id}`, record);
      return record;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async get(storeName, id) {
    const db = await this.open().catch(() => null);
    if (!db) {
      return this.memoryFallback.get(`${storeName}:${id}`) || null;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll(storeName) {
    const db = await this.open().catch(() => null);
    if (!db) {
      const out = [];
      for (const [k, v] of this.memoryFallback.entries()) {
        if (k.startsWith(`${storeName}:`)) out.push(v);
      }
      return out;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(storeName, id) {
    const db = await this.open().catch(() => null);
    if (!db) {
      this.memoryFallback.delete(`${storeName}:${id}`);
      return true;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearStore(storeName) {
    const db = await this.open().catch(() => null);
    if (!db) {
      for (const k of [...this.memoryFallback.keys()]) {
        if (k.startsWith(`${storeName}:`)) this.memoryFallback.delete(k);
      }
      return true;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearAllOwnStores() {
    for (const name of STORES) {
      await this.clearStore(name);
    }
  }
}

export const db = new Database();
