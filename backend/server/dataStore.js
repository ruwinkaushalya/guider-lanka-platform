/**
 * In-memory data store that mimics Firestore's collection/document API.
 * Used as a fallback when Firebase Admin / Firestore is not configured.
 * This allows the backend to work fully standalone for development/demo.
 */

class DocRef {
  constructor(dataArray, id) {
    this._data = dataArray;
    this._id = id;
  }

  async get() {
    const doc = this._data.find(d => d.id === this._id);
    return { exists: !!doc, data: () => (doc ? { ...doc } : null), id: this._id };
  }

  async set(data) {
    const idx = this._data.findIndex(d => d.id === this._id);
    if (idx >= 0) {
      this._data[idx] = { ...data, id: this._id };
    } else {
      this._data.push({ ...data, id: this._id });
    }
  }

  async update(data) {
    const idx = this._data.findIndex(d => d.id === this._id);
    if (idx >= 0) {
      this._data[idx] = { ...this._data[idx], ...data };
    }
  }

  async delete() {
    const idx = this._data.findIndex(d => d.id === this._id);
    if (idx >= 0) {
      this._data.splice(idx, 1);
    }
  }
}

class Query {
  constructor(dataArray) {
    this._data = dataArray;
    this._filters = [];
  }

  where(field, op, value) {
    this._filters.push({ field, op, value });
    return this;
  }

  async get() {
    let results = [...this._data];
    for (const { field, op, value } of this._filters) {
      switch (op) {
        case '==':
          results = results.filter(d => d[field] === value);
          break;
        case '!=':
          results = results.filter(d => d[field] !== value);
          break;
        case '>':
          results = results.filter(d => d[field] > value);
          break;
        case '>=':
          results = results.filter(d => d[field] >= value);
          break;
        case '<':
          results = results.filter(d => d[field] < value);
          break;
        case '<=':
          results = results.filter(d => d[field] <= value);
          break;
        case 'in':
          if (Array.isArray(value)) {
            results = results.filter(d => value.includes(d[field]));
          }
          break;
        case 'not-in':
          if (Array.isArray(value)) {
            results = results.filter(d => !value.includes(d[field]));
          }
          break;
        case 'array-contains':
          results = results.filter(d => Array.isArray(d[field]) && d[field].includes(value));
          break;
      }
    }
    const docs = results.map(d => ({
      id: d.id,
      ...d,
      data: () => ({ ...d }),
      exists: true,
      ref: { id: d.id },
    }));
    return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
  }
}

class CollectionRef {
  constructor(dataArray) {
    this._data = dataArray;
  }

  async get() {
    const docs = this._data.map(d => ({
      id: d.id,
      ...d,
      data: () => ({ ...d }),
      exists: true,
      ref: { id: d.id },
    }));
    return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
  }

  doc(id) {
    return new DocRef(this._data, id);
  }

  where(field, op, value) {
    const q = new Query(this._data);
    q.where(field, op, value);
    return q;
  }

  add(data) {
    const id = `${this._data.length > 0 ? this._data[0].id?.split('-')[0] || 'item' : 'item'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this._data.push({ ...data, id });
    return { id };
  }
}

class InMemoryStore {
  constructor() {
    this._collections = {};
  }

  collection(name) {
    if (!this._collections[name]) {
      this._collections[name] = [];
    }
    return new CollectionRef(this._collections[name]);
  }

  batch() {
    const store = this;
    return {
      _ops: [],
      set(ref, data) {
        this._ops.push({ type: 'set', ref, data });
      },
      update(ref, data) {
        this._ops.push({ type: 'update', ref, data });
      },
      delete(ref) {
        this._ops.push({ type: 'delete', ref });
      },
      async commit() {
        for (const op of this._ops) {
          const docPath = op.ref ? op.ref._id || op.ref.id : null;
          if (!docPath) continue;
          const colName = Object.keys(store._collections).find(
            name => store._collections[name].some(d => d.id === docPath)
          );
          if (!colName) continue;
          const idx = store._collections[colName].findIndex(d => d.id === docPath);
          if (op.type === 'set' && idx >= 0) store._collections[colName][idx] = { ...op.data, id: docPath };
          else if (op.type === 'set') store._collections[colName].push({ ...op.data, id: docPath });
          else if (op.type === 'update' && idx >= 0) store._collections[colName][idx] = { ...store._collections[colName][idx], ...op.data };
          else if (op.type === 'delete' && idx >= 0) store._collections[colName].splice(idx, 1);
        }
        this._ops = [];
      },
    };
  }

  /** Get raw data for a collection (for seeding/inspection) */
  _getRaw(name) {
    if (!this._collections[name]) this._collections[name] = [];
    return this._collections[name];
  }

  /** Seed a collection with initial data */
  _seedCollection(name, data) {
    if (!this._collections[name]) this._collections[name] = [];
    // Only seed if empty
    if (this._collections[name].length === 0) {
      this._collections[name].push(...data);
    }
  }

  /** Remove all data from a collection */
  _clearCollection(name) {
    this._collections[name] = [];
  }
}

module.exports = { InMemoryStore };
