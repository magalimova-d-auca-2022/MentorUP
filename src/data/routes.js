import { permittedPage, validateSession } from './auth.js';
import { canPreviewTraining, assignedMentee } from './mentorWorkspace.js';

export function moduleUnlocked(index, completed, total = 4) {
  return Number.isInteger(index) && index >= 0 && index < total && (index === 0 || completed.includes(index - 1));
}
export function routeHash(page, index = 0, menteeId = '') {
  if (page === 'mentor-mentee') return '#/mentor-mentee/' + encodeURIComponent(menteeId);
  if (page === 'mentor-preview') return '#/mentor-preview/' + encodeURIComponent(menteeId) + '/' + index;
  return page === 'module' ? '#/module/' + index : '#/' + page;
}
export function resolveRoute(hash, session, completed = []) {
  if (!validateSession(session)) return { page: 'login', index: 0 };
  const profile = /^#\/mentor-mentee\/([a-z0-9-]+)$/.exec(hash || '');
  if (profile) return assignedMentee(session, profile[1]) ? { page: 'mentor-mentee', index: 0, menteeId: profile[1] } : { page: 'home', index: 0 };
  const preview = /^#\/mentor-preview\/([a-z0-9-]+)\/(\d+)$/.exec(hash || '');
  if (preview) {
    const index = Number(preview[2]), menteeId = preview[1];
    return canPreviewTraining(session, menteeId, index) ? { page: 'mentor-preview', index, menteeId } : { page: 'home', index: 0 };
  }
  const match = /^#\/([a-z-]+)(?:\/(\d+))?$/.exec(hash || '');
  if (!match) return { page: 'home', index: 0 };
  const [, page, rawIndex] = match;
  const index = Number(rawIndex || 0);
  if (['mentor-preview', 'mentor-mentee'].includes(page) || !permittedPage(session, page) || (page === 'module' && (!rawIndex || !moduleUnlocked(index, completed))) ||
      (page !== 'module' && rawIndex !== undefined)) return { page: 'home', index: 0 };
  return { page, index: page === 'module' ? index : 0 };
}
