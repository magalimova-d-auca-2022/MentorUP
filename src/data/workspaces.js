import { employeeRecords, findAssignedMentor, findAssignedMentees, sameBranch } from './employeeDirectory.js';

export const ROLE = Object.freeze({
  MENTEE: 'MENTEE', MENTOR: 'MENTOR', QUALITY: 'QUALITY_CONTROL',
  DIRECTOR: 'BRANCH_DIRECTOR', HR: 'HR_CONTENT_MANAGER',
});
const learner = ['home', 'profile', 'plan', 'calendar', 'courses', 'module', 'map', 'board', 'ai', 'store', 'mentor', 'diary'];
// Match the learner dashboard's established sidebar order for both roles.
const learnerNavigation = ['home', 'ai', 'board', 'plan', 'calendar', 'courses', 'map', 'mentor', 'diary'];
export const workspaces = [
  { id: ROLE.MENTEE, label: 'Подопечный', name: 'Рабочее место подопечного', description: 'Обучение, наставник и личный дневник.', pages: learner.filter(id => id !== 'mentor'), navigation: learnerNavigation.filter(id => id !== 'mentor'), shortcuts: ['plan', 'courses', 'diary'], actions: ['learn', 'diary.write'] },
  { id: ROLE.MENTOR, label: 'Наставник', name: 'Рабочее место наставника', description: 'Подопечные, обучение и передача знаний.', pages: ['home', 'profile', 'plan', 'calendar', 'map', 'board', 'ai', 'store', 'mentor', 'diary', 'mentor-preview', 'mentor-mentee', 'mentor-cbs'], navigation: learnerNavigation.filter(id => id !== 'courses'), shortcuts: ['mentor', 'diary', 'plan'], actions: ['training.preview', 'diary.write', 'mentees.read'] },
  { id: ROLE.QUALITY, label: 'ОКК', name: 'Отдел контроля качества', description: 'Мониторинг адаптации и наставничества.', pages: ['home', 'profile', 'ai', 'map', 'quality-review', 'quality-mentorship', 'feedback-inbox', 'bonus-admin', 'store-management', 'quality-reports'], navigation: ['home', 'ai', 'map', 'quality-mentorship', 'feedback-inbox', 'bonus-admin', 'store-management', 'quality-reports'], shortcuts: ['quality-mentorship', 'feedback-inbox', 'quality-reports'], actions: ['quality.review', 'quality.monitor', 'bonus.allocate', 'store.manage'] },
  { id: ROLE.DIRECTOR, label: 'Директор филиала', name: 'Рабочее место директора филиала', description: 'Обзор сотрудников и обучения своего филиала.', pages: ['home', 'profile', 'ai', 'employees', 'map', 'director-mentorship', 'director-assignment', 'store-management'], navigation: ['home', 'ai', 'employees', 'map', 'director-mentorship', 'director-assignment', 'store-management'], shortcuts: ['employees', 'director-assignment', 'director-mentorship'], actions: ['branch.read', 'branch.review', 'mentorship.manage', 'store.manage'] },
  { id: ROLE.HR, label: 'ОРП', name: 'Отдел развития персонала', description: 'Управление учебным контентом и справочником.', pages: ['home', 'profile', 'content-management', 'mentorship-management', 'map', 'calendar', 'store-management'], navigation: ['home', 'content-management', 'mentorship-management', 'map', 'calendar', 'store-management'], shortcuts: ['content-management', 'mentorship-management', 'map', 'calendar'], actions: ['content.manage', 'directory.read', 'store.manage', 'mentorship.manage'] },
];
export const workspaceForRole = role => workspaces.find(item => item.id === role) || null;
const commonPages = ['profile', 'statistics', 'help', 'store', 'cbs'];
const commonActions = ['feedback.submit', 'rewards.redeem'];
export const canAccessPage = (workspace, page) => !!workspace && (commonPages.includes(page) ||
  (page === 'feedback-inbox' && workspace.id === ROLE.QUALITY) || workspace.pages.includes(page));
export const canPerform = (role, action) => !!workspaceForRole(role) &&
  (commonActions.includes(action) || (action === 'feedback.review' && role === ROLE.QUALITY) || workspaceForRole(role).actions.includes(action));

// One employee record per person. Roles are assignments, independent of job and mentorship status.
export const demoAccounts = [
  { employeeId: 'demo-mentee-daniyar', username: 'demo.mentee', roles: [ROLE.MENTEE], defaultRole: ROLE.MENTEE },
  { employeeId: 'demo-current-employee', username: 'demo.mentor', roles: [ROLE.MENTOR, ROLE.MENTEE], defaultRole: ROLE.MENTOR },
  { employeeId: 'demo-workspace-quality', username: 'demo.quality', roles: [ROLE.QUALITY], defaultRole: ROLE.QUALITY },
  { employeeId: 'demo-workspace-director', username: 'demo.director', roles: [ROLE.DIRECTOR], defaultRole: ROLE.DIRECTOR },
  { employeeId: 'demo-workspace-people', username: 'demo.hr', roles: [ROLE.HR], defaultRole: ROLE.HR },
];
export function accountForEmployee(id) {
  const fixed = demoAccounts.find(account => account.employeeId === id);
  if (fixed) return fixed;
  const person = employeeRecords.find(p => p.id === id && p.isPlaceholder && !p.workspaceRole);
  const roles = (person?.demoWorkspaceRoles || []).filter(role => workspaceForRole(role) &&
    (role !== ROLE.MENTEE || person.mentorshipStatus === 'mentee') &&
    (role !== ROLE.MENTOR || person.mentorshipStatus === 'mentor'));
  return roles.length ? { employeeId: id, username: 'demo.' + id, roles, defaultRole: roles[0] } : null;
}
export const employeeForId = id => employeeRecords.find(person => person.id === id) || null;

export function visibleEmployees(session, records = employeeRecords) {
  const account = accountForEmployee(session?.employeeId);
  if (!account || !account.roles.includes(session.role)) return [];
  const actor = records.find(person => person.id === session.employeeId);
  if (!actor) return [];
  switch (session.role) {
    case ROLE.HR: return records;
    case ROLE.DIRECTOR: return actor.branch ? records.filter(person => sameBranch(person, actor)) : [];
    case ROLE.MENTOR: {
      const ids = new Set(findAssignedMentees(records, actor.id).map(person => person.id));
      return records.filter(person => person.id === actor.id || ids.has(person.id));
    }
    case ROLE.MENTEE: {
      const mentor = findAssignedMentor(records, actor.id);
      return records.filter(person => person.id === actor.id || person.id === mentor?.id);
    }
    default: return [actor];
  }
}
