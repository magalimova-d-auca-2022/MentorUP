import { validateSession } from './auth.js';
import { ROLE, canPerform, employeeForId } from './workspaces.js';
import { employeeRecords } from './employeeDirectory.js';

const KEY = 'mentorup-demo-bonus-allocations-v1';
function read(storage) {
  try { const data = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; }
}
export function personalAllocations(employeeId, storage) { return read(storage).filter(t => t.recipientId === employeeId); }
export function qualityAllocations(session, storage) {
  return validateSession(session)?.role === ROLE.QUALITY ? read(storage) : [];
}
const eligibleRecipient = person => !!person && ['mentor', 'mentee'].includes(person.mentorshipStatus);
export function bonusRecipients(session) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'bonus.allocate')) return [];
  return employeeRecords.filter(person => eligibleRecipient(person) && person.id !== valid.employeeId);
}
export function allocateBonus(session, fields, storage, now = new Date()) {
  const valid = validateSession(session);
  const amount = Number(fields?.amount), reason = String(fields?.reason || '').trim(), requestId = String(fields?.requestId || '').trim();
  const recipient = employeeForId(fields?.recipientId);
  if (!valid || !canPerform(valid.role, 'bonus.allocate') || !eligibleRecipient(recipient) || recipient.id === valid.employeeId ||
    !Number.isSafeInteger(amount) || amount < 1 || amount > 100000 || !reason || reason.length > 200 || !requestId || requestId.length > 100) return null;
  const transactions = read(storage);
  const existing = transactions.find(t => t.requestId === requestId);
  if (existing) return existing.adminId === valid.employeeId && existing.recipientId === recipient.id && existing.amount === amount && existing.reason === reason ? existing : null;
  const transaction = { id: globalThis.crypto?.randomUUID?.() || `${now.getTime()}-${Math.random()}`, requestId, adminId: valid.employeeId,
    recipientId: recipient.id, amount, reason, comment: String(fields.comment || '').trim().slice(0, 1000), date: now.toISOString() };
  try { storage.setItem(KEY, JSON.stringify([...transactions, transaction])); return transaction; } catch { return null; }
}
