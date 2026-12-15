import { validateSession } from './auth.js';
import { ROLE, employeeForId } from './workspaces.js';
import { sameBranch } from './employeeDirectory.js';
import { readRewardOrders } from './rewards.js';
import { storeProducts } from './storeManagement.js';
import { branchStock, writeBranchStock } from './branchInventory.js';
const KEY = 'mentorup-demo-branch-fulfillment-v1';
function read(storage) {
  try { return JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { return {}; }
}
function director(session) {
  const valid = validateSession(session);
  return valid?.role === ROLE.DIRECTOR ? employeeForId(valid.employeeId) : null;
}
export function directorOrders(session, storage) {
  const actor = director(session);
  if (!actor) return [];
  const updates = read(storage);
  return readRewardOrders(storage).filter(o => sameBranch(actor, { branch: o.branch || employeeForId(o.employeeId)?.branch }))
    .map(o => ({ ...o, status: updates[o.id]?.status || 'pending' })).reverse();
}
export function fulfillDirectorOrder(session, id, storage, now = new Date()) {
  const actor = director(session);
  if (!actor || !directorOrders(session, storage).some(o => o.id === id && o.status === 'pending')) return false;
  const data = read(storage);
  try { storage.setItem(KEY, JSON.stringify({ ...data, [id]: { status: 'fulfilled', actorId: actor.id, date: now.toISOString() } })); return true; } catch { return false; }
}
export function directorStock(session, productId, storage) {
  const actor = director(session);
  return actor ? branchStock(actor.branch, productId, readRewardOrders(storage), storage) : null;
}
export function setDirectorStock(session, productId, quantity, storage) {
  const actor = director(session);
  if (!actor || !storeProducts.some(p => p[2] === productId)) return false;
  return writeBranchStock(actor.branch, productId, quantity, readRewardOrders(storage), storage);
}
