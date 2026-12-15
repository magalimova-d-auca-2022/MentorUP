import { permittedPage, validateSession } from './auth.js';

export function moduleUnlocked(index, completed, total = 4) {
  return Number.isInteger(index) && index >= 0 && index < total && (index === 0 || completed.includes(index - 1));
}
export function routeHash(page, index = 0) {
  return page === 'module' ? '#/module/' + index : '#/' + page;
}
export function resolveRoute(hash, session, completed = []) {
  if (!validateSession(session)) return { page: 'login', index: 0 };
  const match = /^#\/([a-z-]+)(?:\/(\d+))?$/.exec(hash || '');
  if (!match) return { page: 'home', index: 0 };
  const [, page, rawIndex] = match;
  const index = Number(rawIndex || 0);
  if (!permittedPage(session, page) || (page === 'module' && (!rawIndex || !moduleUnlocked(index, completed))) ||
      (page !== 'module' && rawIndex !== undefined)) return { page: 'home', index: 0 };
  return { page, index: page === 'module' ? index : 0 };
}
