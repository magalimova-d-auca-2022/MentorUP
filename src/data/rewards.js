import { branchStock } from './branchInventory.js';
import { employeeForId } from './workspaces.js';
import { validateSession } from './auth.js';
import { trainingModules } from './learningModules.js';
import { accountLearningState } from './learningState.js';
import { canPerform } from './workspaces.js';
import { personalAllocations } from './bonusAllocations.js';
import { storeProductTuples } from './storeManagement.js';
export { storeProducts } from './storeManagement.js';

const KEY = 'mentorup-demo-rewards-v1';
export function readRewardOrders(storage) {
  try {
    const value = JSON.parse(storage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
export function rewardSummary(employeeId, learningState, orders, allocations = []) {
  const account = accountLearningState(learningState, employeeId);
  const entries = [{ id: 'opening', label: 'Начальный демо-баланс', amount: 120 }];
  // The prototype awards 50 points for each completion after the first.
  [...new Set(account.completed)].slice(1).forEach(index => {
    if (trainingModules[index]) entries.push({ id: 'module-' + index, label: trainingModules[index].title,
      amount: 50, date: account.completionDates?.[index] });
  });
  for (const order of orders.filter(item => item.employeeId === employeeId)) {
    entries.push({ id: order.id, label: 'Заказ DemirStore', amount: -order.cost, date: order.date, products: order.products });
  }
  for (const allocation of allocations.filter(item => item.recipientId === employeeId)) {
    entries.push({ id: allocation.id, label: allocation.reason, amount: allocation.amount, date: allocation.date });
  }
  return { entries, balance: entries.reduce((sum, entry) => sum + entry.amount, 0) };
}
export function redeemCart(session, cart, learningState, storage, now = new Date()) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'rewards.redeem')) return null;
  const catalog = storeProductTuples(valid, storage);
  const products = cart.map(item => catalog.find(product => product[2] === item?.[2] && product[1] === item?.[1]));
  if (!products.length || products.some(item => !item)) return null;
  const orders = readRewardOrders(storage);
  const branch = employeeForId(valid.employeeId)?.branch || null;
  for (const id of new Set(products.map(p => p[2]))) {
    const stock = branchStock(branch, id, orders, storage);
    if (stock !== null && products.filter(p => p[2] === id).length > stock) return null;
  }
  const cost = products.reduce((sum, item) => sum + item[1], 0);
  if (cost > rewardSummary(valid.employeeId, learningState, orders, personalAllocations(valid.employeeId, storage)).balance) return null;
  const order = { id: globalThis.crypto?.randomUUID?.() || String(now.getTime()), employeeId: valid.employeeId,
    branch, status: 'pending', cost, products: products.map(item => item[2]), date: now.toISOString() };
  try {
    const next = [...orders, order];
    storage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch { return null; }
}
