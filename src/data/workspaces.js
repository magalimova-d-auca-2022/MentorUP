import { employeeRecords } from './employeeDirectory.js';

export const ROLE = Object.freeze({
  MENTEE: 'MENTEE', MENTOR: 'MENTOR', QUALITY: 'QUALITY_CONTROL',
  DIRECTOR: 'BRANCH_DIRECTOR', HR: 'HR_CONTENT_MANAGER',
});
const learner = ['home', 'profile', 'plan', 'calendar', 'courses', 'module', 'map', 'board', 'ai', 'store', 'mentor', 'diary'];
// Match the learner dashboard's established sidebar order for both roles.
const learnerNavigation = ['home', 'ai', 'board', 'plan', 'calendar', 'courses', 'map', 'mentor', 'diary'];
export const workspaces = [
  { id: ROLE.MENTEE, label: 'Подопечный', name: 'Рабочее место подопечного', description: 'Обучение, наставник и личный дневник.', pages: learner, navigation: learnerNavigation, shortcuts: ['plan', 'courses', 'mentor', 'diary'], actions: ['learn', 'diary.write'] },
  { id: ROLE.MENTOR, label: 'Наставник', name: 'Рабочее место наставника', description: 'Подопечные, обучение и передача знаний.', pages: learner, navigation: learnerNavigation, shortcuts: ['mentor', 'diary', 'courses'], actions: ['learn', 'diary.write', 'mentees.read'] },
  { id: ROLE.QUALITY, label: 'ОКК', name: 'Отдел контроля качества', description: 'Проверка качества учебных материалов.', pages: ['home', 'profile', 'quality-review'], navigation: ['home', 'quality-review'], shortcuts: ['quality-review'], actions: ['quality.review'] },
  { id: ROLE.DIRECTOR, label: 'Директор филиала', name: 'Рабочее место директора филиала', description: 'Обзор сотрудников и обучения своего филиала.', pages: ['home', 'profile', 'branch-overview', 'map', 'calendar'], navigation: ['home', 'branch-overview', 'map', 'calendar'], shortcuts: ['branch-overview', 'map', 'calendar'], actions: ['branch.read', 'branch.review'] },
  { id: ROLE.HR, label: 'ОРП', name: 'Отдел развития персонала', description: 'Управление учебным контентом и справочником.', pages: ['home', 'profile', 'content-management', 'map', 'calendar'], navigation: ['home', 'content-management', 'map', 'calendar'], shortcuts: ['content-management', 'map', 'calendar'], actions: ['content.manage', 'directory.read'] },
];
export const workspaceForRole = role => workspaces.find(item => item.id === role) || null;
export const canAccessPage = (workspace, page) => !!workspace?.pages.includes(page);
export const canPerform = (role, action) => !!workspaceForRole(role)?.actions.includes(action);

// One employee record per person. Roles are assignments, independent of job and mentorship status.
export const demoAccounts = [
  { employeeId: 'demo-mentee-daniyar', username: 'demo.mentee', roles: [ROLE.MENTEE], defaultRole: ROLE.MENTEE },
  { employeeId: 'demo-current-employee', username: 'demo.mentor', roles: [ROLE.MENTOR, ROLE.MENTEE], defaultRole: ROLE.MENTOR },
  { employeeId: 'demo-workspace-quality', username: 'demo.quality', roles: [ROLE.QUALITY], defaultRole: ROLE.QUALITY },
  { employeeId: 'demo-workspace-director', username: 'demo.director', roles: [ROLE.DIRECTOR], defaultRole: ROLE.DIRECTOR },
  { employeeId: 'demo-workspace-people', username: 'demo.hr', roles: [ROLE.HR], defaultRole: ROLE.HR },
];
export const accountForEmployee = id => demoAccounts.find(account => account.employeeId === id) || null;
export const employeeForId = id => employeeRecords.find(person => person.id === id) || null;

export function visibleEmployees(session, records = employeeRecords) {
  const account = accountForEmployee(session?.employeeId);
  if (!account || !account.roles.includes(session.role)) return [];
  const actor = records.find(person => person.id === session.employeeId);
  if (!actor) return [];
  switch (session.role) {
    case ROLE.HR: return records;
    case ROLE.DIRECTOR: return actor.branch ? records.filter(person => person.branch === actor.branch) : [actor];
    case ROLE.MENTOR: return records.filter(person => person.id === actor.id || person.mentorId === actor.id);
    case ROLE.MENTEE: return records.filter(person => person.id === actor.id || person.id === actor.mentorId);
    default: return [actor];
  }
}
