const KEY = 'mentorup-learning-state-v1';

// Keep each demo account's progress separate while retaining it when the
// selected workspace changes. The server will own this state in production.
export function readLearningState(storage = localStorage) {
  try {
    const value = JSON.parse(storage.getItem(KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export function writeLearningState(value, storage = localStorage) {
  try { storage.setItem(KEY, JSON.stringify(value)); return true; } catch { return false; }
}
export function accountLearningState(state, employeeId) {
  const account = state[employeeId] || {};
  return { completed: Array.isArray(account.completed) ? account.completed : [],
    courseProgress: account.courseProgress && typeof account.courseProgress === 'object' ? account.courseProgress : {},
    completionDates: account.completionDates || {}, testResults: account.testResults || {} };
}

// Existing sample profiles have illustrative module history. Once an account
// has local learning activity, use that account's actual prototype progress.
export function effectiveLearningModules(person, state, catalog) {
  if (!Object.hasOwn(state, person.id)) return person.learningProgress?.length ? person.learningProgress :
    catalog.map(module => ({ ...module, status: 'not-started', score: null, timeMinutes: null }));
  const account = accountLearningState(state, person.id);
  return catalog.map((module, index) => ({
    ...module,
    status: account.completed.includes(index) ? 'passed' :
      account.courseProgress[index]?.length ? 'in-progress' : 'not-started',
    score: null,
    timeMinutes: null,
  }));
}

// Seed an existing sample profile only on its first demo sign-in. Never replace
// progress that has already been saved for the employee.
export function seedDemoLearningState(state, person, catalog) {
  if (!person?.isPlaceholder || !person.learningProgress?.length || Object.hasOwn(state, person.id)) return state;
  const completed = catalog.flatMap((module, index) =>
    person.learningProgress.some(item => item.id === module.id && item.status === 'passed') ? [index] : []);
  const courseProgress = Object.fromEntries(completed.map(index => [index, index === 0 ? ['video', 'cards', 'theory', 'cbs'] : ['video', 'theory', 'cbs']]));
  return { ...state, [person.id]: { completed, courseProgress } };
}
