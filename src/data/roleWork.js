import { trainingModules } from './learningModules.js';
import { ROLE, canPerform, visibleEmployees } from './workspaces.js';
import { validateSession } from './auth.js';
import { accountLearningState } from './learningState.js';

const KEY = 'mentorup-demo-content-reviews-v1';
function readStoredReviews(storage) {
  try { return JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { return {}; }
}
export function readReviews(storage, session) {
  const valid = validateSession(session);
  if (!valid || ![ROLE.QUALITY, ROLE.HR].includes(valid.role)) return {};
  return Object.fromEntries(Object.entries(readStoredReviews(storage)).map(([id, item]) => [
    id, valid.role === ROLE.QUALITY ? { reviewed: !!item.reviewed, updatedAt: item.updatedAt, reviewedAt: item.reviewedAt } : { draftTitle: item.draftTitle || '', draftNote: item.draftNote || '', reviewed: !!item.reviewed, updatedAt: item.updatedAt, draftUpdatedAt: item.draftUpdatedAt }
  ]));
}
export function updateReview(session, moduleId, patch, storage) {
  const valid = validateSession(session);
  const quality = valid && canPerform(valid.role, 'quality.review');
  const hr = valid && canPerform(valid.role, 'content.manage');
  if ((!quality && !hr) || !trainingModules.some(m => m.id === moduleId)) return false;
  const reviews = readStoredReviews(storage);
  const previous = reviews[moduleId] || {};
  const change = quality ? { reviewed: !!patch.reviewed } :
    { draftTitle: String(patch.draftTitle || '').slice(0, 200), draftNote: String(patch.draftNote || '').slice(0, 1000) };
  try { storage.setItem(KEY, JSON.stringify({ ...reviews, [moduleId]: { ...previous, ...change, updatedAt: new Date().toISOString(), ...(quality ? { reviewedAt: new Date().toISOString() } : { draftUpdatedAt: new Date().toISOString() }) } })); return true; }
  catch { return false; }
}
export function workspaceStats(session, learningState, reviews = {}) {
  const valid = validateSession(session);
  if (!valid) return {};
  const people = visibleEmployees(valid);
  const own = accountLearningState(learningState, valid.employeeId).completed.length;
  if (valid.role === ROLE.MENTOR) return { mentees: people.filter(p => p.mentorId === valid.employeeId).length, completed: own };
  if (valid.role === ROLE.MENTEE) return { completed: own, total: trainingModules.length };
  if (valid.role === ROLE.QUALITY) return { total: trainingModules.length, reviewed: trainingModules.filter(m => reviews[m.id]?.reviewed).length };
  if (valid.role === ROLE.DIRECTOR) return { employees: people.length, mentees: people.filter(p => p.mentorId).length };
  if (valid.role === ROLE.HR) return { total: trainingModules.length, drafts: trainingModules.filter(m => (reviews[m.id]?.draftNote || reviews[m.id]?.draftTitle)).length };
  return {};
}

const BRANCH_KEY = 'mentorup-demo-branch-reviews-v1';
export function readBranchReview(session, storage) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'branch.read')) return '';
  const branch = visibleEmployees(valid).find(p => p.id === valid.employeeId)?.branch;
  if (!branch) return '';
  try { return JSON.parse(storage.getItem(BRANCH_KEY) || '{}')[branch] || ''; } catch { return ''; }
}
export function saveBranchReview(session, note, storage) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'branch.review')) return false;
  const branch = visibleEmployees(valid).find(p => p.id === valid.employeeId)?.branch;
  if (!branch) return false;
  try {
    const reviews = JSON.parse(storage.getItem(BRANCH_KEY) || '{}');
    storage.setItem(BRANCH_KEY, JSON.stringify({ ...reviews, [branch]: String(note).slice(0, 1000) }));
    return true;
  } catch { return false; }
}
