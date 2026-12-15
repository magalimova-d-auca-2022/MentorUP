import { validateSession } from './auth.js';
import { ROLE, canPerform, employeeForId } from './workspaces.js';

export const storeProducts = [
  ['Фирменная куртка DemirBank', 700, 'jacket', 'Лёгкая куртка с символикой банка.'],
  ['Термокружка', 300, 'mug', 'Многоразовая кружка для офиса и поездок.'],
  ['Фирменный блокнот', 250, 'book', 'Блокнот для рабочих заметок и идей.'],
];
const KEY = 'mentorup-demo-store-management-v1';
function read(storage) {
  try { const data = JSON.parse(storage.getItem(KEY) || '{}'); return { changes: data.changes || {}, events: data.events || [] }; }
  catch { return { changes: {}, events: [] }; }
}
export function storeCatalog(session, storage) {
  const valid = validateSession(session);
  const branch = valid && employeeForId(valid.employeeId)?.branch;
  const { changes } = read(storage);
  return storeProducts.map(([name, price, id, description]) => {
    const global = changes.global?.[id] || {};
    const local = branch ? changes.branches?.[branch]?.[id] || {} : {};
    return { id, name, description, price: global.price ?? price, available: global.available !== false && local.available !== false };
  });
}
export function storeActivity(session, storage) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'store.manage')) return [];
  const branch = employeeForId(valid.employeeId)?.branch;
  return read(storage).events.filter(e => valid.role !== ROLE.DIRECTOR || e.branch === branch).slice().reverse();
}
export function updateStoreProduct(session, id, patch, storage, now = new Date()) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'store.manage') || !storeProducts.some(p => p[2] === id)) return false;
  const branch = valid.role === ROLE.DIRECTOR ? employeeForId(valid.employeeId)?.branch : null;
  if (valid.role === ROLE.DIRECTOR && !branch) return false;
  if (patch.available !== undefined && typeof patch.available !== 'boolean') return false;
  if (patch.price !== undefined && (branch || !Number.isSafeInteger(patch.price) || patch.price < 1 || patch.price > 100000)) return false;
  const change = { ...(patch.available !== undefined ? { available: patch.available } : {}), ...(patch.price !== undefined ? { price: patch.price } : {}) };
  if (!Object.keys(change).length) return false;
  const data = read(storage);
  const scope = branch ? (data.changes.branches?.[branch] || {}) : (data.changes.global || {});
  if (Object.entries(change).every(([key, value]) => scope[id]?.[key] === value)) return false;
  const updated = { ...scope, [id]: { ...scope[id], ...change } };
  data.changes = branch ? { ...data.changes, branches: { ...data.changes.branches, [branch]: updated } } : { ...data.changes, global: updated };
  data.events.push({ id: globalThis.crypto?.randomUUID?.() || `${now.getTime()}-${Math.random()}`, adminId: valid.employeeId, productId: id, branch, change, date: now.toISOString() });
  try { storage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
export function storeProductTuples(session, storage) {
  return storeCatalog(session, storage).filter(p => p.available).map(p => [p.name, p.price, p.id, p.description]);
}
