import { canonicalBranchId } from './bankLocations.js';
const KEY = 'mentorup-demo-branch-inventory-v1';
function read(storage) {
  try { return JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { return {}; }
}
export function branchStock(branch, productId, orders, storage) {
  const key = canonicalBranchId(branch);
  const entry = read(storage)[key]?.[productId];
  if (!entry) return null;
  const seen = new Set(entry.existingOrders || []);
  const used = orders.filter(o => canonicalBranchId(o.branch) === key && !seen.has(o.id))
    .reduce((n, o) => n + (o.products || []).filter(id => id === productId).length, 0);
  return Math.max(0, entry.quantity - used);
}
export function writeBranchStock(branch, productId, quantity, orders, storage) {
  const key = canonicalBranchId(branch);
  if (!key || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 100000) return false;
  const data = read(storage);
  const entry = { quantity, existingOrders: orders.filter(o => canonicalBranchId(o.branch) === key).map(o => o.id) };
  try { storage.setItem(KEY, JSON.stringify({ ...data, [key]: { ...data[key], [productId]: entry } })); return true; } catch { return false; }
}
