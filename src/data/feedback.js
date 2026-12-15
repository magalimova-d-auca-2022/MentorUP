import { validateSession } from './auth.js';
import { ROLE, visibleEmployees } from './workspaces.js';
import { employeeRecords, findAssignedMentor } from './employeeDirectory.js';

const KEY = 'mentorup-demo-quality-feedback-v1';
const INTERVAL = 7 * 24 * 60 * 60 * 1000;
const isMentorship = role => [ROLE.MENTOR, ROLE.MENTEE].includes(role);
function read(storage) {
  try {
    const value = JSON.parse(storage.getItem(KEY) || '{}');
    return { schedules: value.schedules || {}, messages: Array.isArray(value.messages) ? value.messages : [] };
  } catch { return { schedules: {}, messages: [] }; }
}
function write(storage, value) {
  try { storage.setItem(KEY, JSON.stringify(value)); return true; } catch { return false; }
}
export function mentorFeedbackSchedules(session, storage, now = new Date(), initialize = false) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTOR) return [];
  const people = visibleEmployees(valid).filter(p => p.mentorId === valid.employeeId);
  const data = read(storage);
  let changed = false;
  const result = people.map(person => {
    const key = valid.employeeId + ':MENTOR:' + person.id;
    if (!data.schedules[key] && initialize) {
      data.schedules[key] = new Date(now.getTime() + INTERVAL).toISOString(); changed = true;
    }
    const due = data.schedules[key];
    return due ? { menteeId: person.id, due, isDue: new Date(due).getTime() <= now.getTime() } : null;
  }).filter(Boolean);
  if (changed && !write(storage, data)) return [];
  return result;
}
export function feedbackSchedule(session, storage, now = new Date(), initialize = false) {
  const valid = validateSession(session);
  if (!valid || !isMentorship(valid.role)) return null;
  if (valid.role === ROLE.MENTOR) return mentorFeedbackSchedules(valid, storage, now, initialize)
    .sort((a, b) => a.due.localeCompare(b.due))[0] || null;
  const data = read(storage), key = valid.employeeId + ':' + valid.role;
  if (!data.schedules[key] && initialize) {
    data.schedules[key] = new Date(now.getTime() + INTERVAL).toISOString();
    if (!write(storage, data)) return null;
  }
  const due = data.schedules[key];
  return due ? { due, isDue: new Date(due).getTime() <= now.getTime() } : null;
}
export function submitFeedback(session, fields, storage, now = new Date()) {
  const valid = validateSession(session);
  if (!valid || !['platform', 'mentorship'].includes(fields.type) ||
      (fields.type === 'mentorship' && !isMentorship(valid.role))) return false;
  if (fields.type === 'mentorship' && valid.role === ROLE.MENTOR &&
      !visibleEmployees(valid).some(p => p.id === fields.menteeId && p.mentorId === valid.employeeId)) return false;
  const message = String(fields.message || '').trim().slice(0, 3000);
  const ratings = ['rating', 'clarity', 'support'].map(key => Number(fields[key]));
  if (fields.type === 'platform' && !message) return false;
  if (fields.type === 'mentorship' && ratings.some(value => !Number.isInteger(value) || value < 1 || value > 5)) return false;
  const data = read(storage);
  data.messages.push({ id: globalThis.crypto?.randomUUID?.() || String(now.getTime()) + '-' + Math.random(),
    employeeId: valid.employeeId, role: valid.role, menteeId: valid.role === ROLE.MENTOR && fields.type === 'mentorship' ? fields.menteeId : null, recipient: ROLE.QUALITY, type: fields.type,
    message, rating: fields.type === 'mentorship' ? ratings[0] : null,
    clarity: fields.type === 'mentorship' ? ratings[1] : null, support: fields.type === 'mentorship' ? ratings[2] : null, date: now.toISOString(), reviewed: false });
  if (fields.type === 'mentorship') data.schedules[valid.employeeId + ':' + valid.role + (valid.role === ROLE.MENTOR ? ':' + fields.menteeId : '')] = new Date(now.getTime() + INTERVAL).toISOString();
  return write(storage, data);
}
export function qualityInbox(session, storage) {
  const valid = validateSession(session);
  return valid?.role === ROLE.QUALITY ? read(storage).messages.filter(m => m.recipient === ROLE.QUALITY)
    .map(m => ({ ...m, status: m.status || (m.reviewed ? 'resolved' : 'new'), followUp: m.followUp || '' })) : [];
}
export function reviewFeedback(session, id, storage) {
  return updateFeedbackStatus(session, id, { status: 'resolved' }, storage);
}
export function updateFeedbackStatus(session, id, fields, storage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return false;
  if (!['new', 'in-review', 'resolved'].includes(fields.status)) return false;
  const data = read(storage), message = data.messages.find(m => m.id === id && m.recipient === ROLE.QUALITY);
  if (!message) return false;
  message.status = fields.status; message.reviewed = fields.status === 'resolved';
  message.followUp = String(fields.followUp ?? message.followUp ?? '').slice(0, 3000);
  message.updatedAt = new Date().toISOString();
  return write(storage, data);
}
export function qualityFeedbackSchedules(session, storage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return [];
  return Object.entries(read(storage).schedules).map(([key, due]) => {
    const [employeeId, role, menteeId] = key.split(':');
    return { employeeId, role, menteeId: menteeId || null, due };
  }).filter(s => [ROLE.MENTOR, ROLE.MENTEE].includes(s.role) && s.due);
}

// Seed only missing schedules for synthetic assignments in the prototype.
export function initializeQualityDemoSchedules(session, storage, now = new Date()) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return false;
  const data = read(storage);
  let changed = false;
  for (const person of employeeRecords) {
    const mentor = findAssignedMentor(employeeRecords, person.id);
    if (!person.isPlaceholder || person.mentorshipStatus !== 'mentee' || !mentor?.isPlaceholder) continue;
    for (const key of [mentor.id + ':MENTOR:' + person.id, person.id + ':MENTEE']) {
      if (!data.schedules[key]) {
        data.schedules[key] = new Date(now.getTime() + INTERVAL).toISOString();
        changed = true;
      }
    }
  }
  return changed && write(storage, data);
}

// Start questionnaires for the new relationship without erasing earlier schedules.
export function activateAssignmentFeedback(session, mentorId, menteeId, storage, now = new Date()) {
  const valid = validateSession(session);
  const mentee = employeeRecords.find(p => p.id === menteeId);
  const mentor = findAssignedMentor(employeeRecords, menteeId);
  if (!valid || ![ROLE.HR, ROLE.DIRECTOR].includes(valid.role) || mentor?.id !== mentorId ||
      !visibleEmployees(valid).some(p => p.id === mentee?.id)) return false;
  const data = read(storage);
  let changed = false;
  for (const key of [mentorId + ':MENTOR:' + menteeId, menteeId + ':MENTEE']) {
    if (!data.schedules[key]) { data.schedules[key] = new Date(now.getTime() + INTERVAL).toISOString(); changed = true; }
  }
  return !changed || write(storage, data);
}
