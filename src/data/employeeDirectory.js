import { fabricaDemoEmployees } from './fabricaDirectory.js';
import { canonicalBranchId } from './bankLocations.js';

// Clearly marked demonstration records. Replace with an approved HR directory feed before launch.
// Do not treat these placeholders as real employee names or contact details.
const marketingModules = [
  { id: 'products', title: 'Deposit Expert · DemirBank' },
  { id: 'service', title: 'Клиентский сервис' },
  { id: 'security', title: 'Информационная безопасность' },
  { id: 'crm', title: 'Работа в CRM' },
];

function demoProgress(states) {
  return marketingModules.map((module, index) => ({
    ...module,
    status: states[index][0],
    score: states[index][1],
    timeMinutes: states[index][2],
  }));
}

// Sample branch marketing team for the mentorship prototype. Every profile is
// unique and explicitly marked as demo data; progress is illustrative only.
const demoMarketingTeam = [
  {
    id: 'demo-mentor-madina', firstName: 'Мадина', lastName: 'Садыкова',
    position: 'Старший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Manas Branch', region: 'Бишкек', managerId: null, systemRole: 'employee',
    mentorshipStatus: 'mentor', mentorId: null, avatar: null,
    responsibilities: 'Наставничество и поддержка маркетинговых специалистов филиалов.',
    contactTopics: ['Маркетинговые кампании', 'Стандарты бренда'], contactInformation: null, isPlaceholder: true,
  },
  {
    id: 'demo-mentor-arsen', firstName: 'Арсен', lastName: 'Бакытов',
    position: 'Ведущий специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Center Branch', region: 'Бишкек', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentor', mentorId: null, avatar: null,
    responsibilities: 'Поддержка продвижения банковских услуг в филиалах.',
    contactTopics: ['Продвижение услуг', 'Коммуникация с клиентами'], contactInformation: null, isPlaceholder: true,
  },
  {
    id: 'demo-mentor-elmira', firstName: 'Эльмира', lastName: 'Токтогулова',
    position: 'Старший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Osh Branch', region: 'Ошская область', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentor', mentorId: null, avatar: null,
    responsibilities: 'Наставничество и развитие маркетинговых специалистов филиальной сети.',
    contactTopics: ['Анализ потребностей клиентов', 'Цифровой маркетинг'], contactInformation: null, isPlaceholder: true,
  },
  ...[
    ['demo-mentor-jalal', 'Нурбек', 'Алимов', 'DemirBank-Jalal-Abad Branch', 'Джалал-Абадская область'],
    ['demo-mentor-karakol', 'Салтанат', 'Ибраева', 'DemirBank-Karakol Branch', 'Иссык-Кульская область'],
  ].map(([id, firstName, lastName, branch, region]) => ({
    id, firstName, lastName, branch, region, position: 'Старший специалист по маркетингу',
    department: 'Marketing', division: 'Branch Network', managerId: 'demo-mentor-madina',
    systemRole: 'employee', mentorshipStatus: 'mentor', mentorId: null, avatar: null,
    responsibilities: 'Наставничество и поддержка специалистов филиала.',
    contactTopics: ['Маркетинговые кампании'], contactInformation: null, isPlaceholder: true,
  })),
  {
    id: 'demo-mentee-ivan', firstName: 'Иван', lastName: 'Иванов',
    position: 'Специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Manas Branch', region: 'Бишкек', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-madina', avatar: null,
    responsibilities: 'Поддержка маркетинговых активностей филиала.',
    contactTopics: ['Материалы кампаний'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 92, 50], ['needs-review', 55, 140], ['in-progress', null, 35], ['not-started', null, null]]),
  },
  {
    id: 'demo-mentee-anna', firstName: 'Анна', lastName: 'Петрова',
    position: 'Младший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Osh Branch', region: 'Ошская область', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-elmira', avatar: null,
    responsibilities: 'Помощь в подготовке материалов для клиентов филиала.',
    contactTopics: ['Коммуникация с клиентами'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 88, 42], ['passed', 84, 55], ['in-progress', null, 20], ['not-started', null, null]]),
  },
  {
    id: 'demo-mentee-alex', firstName: 'Алексей', lastName: 'Смирнов',
    position: 'Специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Jalal-Abad Branch', region: 'Джалал-Абадская область', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-jalal', avatar: null,
    responsibilities: 'Поддержка продвижения банковских продуктов в филиале.',
    contactTopics: ['Продукты банка', 'Маркетинговые кампании'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 96, 38], ['passed', 90, 48], ['passed', 85, 35], ['in-progress', null, 25]]),
  },
  {
    id: 'demo-mentee-dana', firstName: 'Дана', lastName: 'Бектурова',
    position: 'Младший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Center Branch', region: 'Бишкек', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-arsen', avatar: null,
    responsibilities: 'Участие в клиентских и маркетинговых мероприятиях филиала.',
    contactTopics: ['Клиентские мероприятия'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 80, 45], ['in-progress', null, 30], ['not-started', null, null], ['not-started', null, null]]),
  },
  {
    id: 'demo-mentee-timur', firstName: 'Тимур', lastName: 'Асанов',
    position: 'Специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Karakol Branch', region: 'Иссык-Кульская область', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-karakol', avatar: null,
    responsibilities: 'Поддержка маркетинговых коммуникаций филиала.',
    contactTopics: ['Стандарты бренда', 'Коммуникация с клиентами'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 91, 44], ['passed', 87, 52], ['in-progress', null, 24], ['not-started', null, null]]),
  },
  {
    id: 'demo-mentee-aida', firstName: 'Аида', lastName: 'Орозалиева',
    position: 'Младший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Osh Branch', region: 'Ошская область', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-mentor-elmira', avatar: null,
    responsibilities: 'Подготовка материалов и поддержка продвижения услуг.',
    contactTopics: ['Продвижение услуг', 'Банковские продукты'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 90, 40], ['passed', 82, 49], ['passed', 94, 31], ['in-progress', null, 18]]),
  },
  {
    id: 'demo-mentee-daniyar', firstName: 'Данияр', lastName: 'Уметов',
    position: 'Специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Manas Branch', region: 'Бишкек', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-current-employee', avatar: null,
    responsibilities: 'Поддержка продвижения банковских услуг в филиале.',
    contactTopics: ['Маркетинговые кампании'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 89, 44], ['passed', 86, 50], ['in-progress', null, 28], ['not-started', null, null]]),
  },
  {
    id: 'demo-mentee-amina', firstName: 'Амина', lastName: 'Бекова',
    position: 'Младший специалист по маркетингу', department: 'Marketing', division: 'Branch Network',
    branch: 'DemirBank-Manas Branch', region: 'Бишкек', managerId: 'demo-mentor-madina', systemRole: 'employee',
    mentorshipStatus: 'mentee', mentorId: 'demo-current-employee', avatar: null,
    responsibilities: 'Помощь в подготовке материалов для клиентов филиала.',
    contactTopics: ['Коммуникация с клиентами'], contactInformation: null, isPlaceholder: true,
    learningProgress: demoProgress([['passed', 91, 41], ['in-progress', null, 22], ['not-started', null, null], ['not-started', null, null]]),
  },
];

export const employeeDirectory = [
  {
    id: 'demo-hr-head',
    firstName: 'Имя руководителя',
    lastName: 'отдел кадров (пример)',
    position: 'Руководитель отдела кадров (пример)',
    department: 'HR',
    division: 'Liverpool',
    branch: null,
    region: null,
    managerId: null,
    systemRole: 'employee',
    mentorshipStatus: 'not-assigned',
    mentorId: null,
    avatar: null,
    responsibilities: 'Координация адаптации сотрудников и внутренних кадровых процессов.',
    contactTopics: ['Адаптация сотрудников', 'Кадровые политики', 'Отпуска и больничные', 'Кадровые документы'],
    contactInformation: null,
    isPlaceholder: true,
  },
  {
    id: 'demo-hr-onboarding',
    firstName: 'Имя специалиста',
    lastName: 'по адаптации (пример)',
    position: 'Специалист отдела кадров · адаптация (пример)',
    department: 'HR',
    division: 'Liverpool',
    branch: null,
    region: null,
    managerId: 'demo-hr-head',
    systemRole: 'employee',
    mentorshipStatus: 'not-assigned',
    mentorId: null,
    avatar: null,
    responsibilities: 'Поддержка новых сотрудников в первые недели работы.',
    contactTopics: ['Адаптация и первые шаги', 'Программа вводного обучения', 'Знакомство с командами'],
    contactInformation: null,
    isPlaceholder: true,
  },
  {
    id: 'demo-hr-documents',
    firstName: 'Имя специалиста',
    lastName: 'по кадровым вопросам (пример)',
    position: 'Специалист отдела кадров · кадровые процессы (пример)',
    department: 'HR',
    division: 'Liverpool',
    branch: null,
    region: null,
    managerId: 'demo-hr-head',
    systemRole: 'employee',
    mentorshipStatus: 'not-assigned',
    mentorId: null,
    avatar: null,
    responsibilities: 'Консультации по кадровым документам и внутренним процедурам.',
    contactTopics: ['Кадровые документы', 'Справки с места работы', 'Изменение персональных данных'],
    contactInformation: null,
    isPlaceholder: true,
  },
  {
    id: 'demo-hr-leave',
    firstName: 'Имя специалиста',
    lastName: 'по отпускам (пример)',
    position: 'Специалист отдела кадров · отпуска и льготы (пример)',
    department: 'HR',
    division: 'Liverpool',
    branch: null,
    region: null,
    managerId: 'demo-hr-head',
    systemRole: 'employee',
    mentorshipStatus: 'not-assigned',
    mentorId: null,
    avatar: null,
    responsibilities: 'Помощь с вопросами об отпусках и связанных внутренних процедурах.',
    contactTopics: ['Ежегодный отпуск', 'Больничный и отсутствие', 'Кадровые политики'],
    contactInformation: null,
    isPlaceholder: true,
  },
  ...demoMarketingTeam.map(person => ({ ...person, demoWorkspaceRoles: [person.mentorshipStatus === 'mentor' ? 'MENTOR' : 'MENTEE'] })),
  ...fabricaDemoEmployees,
];

// Current signed-in user stand-in for the prototype. Connect these fields to
// the approved identity/HR source before using real employee information.
export const currentEmployee = {
  id: 'demo-current-employee',
  firstName: 'Айдана',
  lastName: null,
  position: 'Специалист',
  branch: 'DemirBank-Manas Branch',
  region: 'Бишкек',
  department: 'Клиентский сервис',
  division: null,
  systemRole: 'employee',
  mentorshipStatus: 'mentor',
  mentorId: null,
  avatar: null,
  isPlaceholder: true,
};

// Demo workspace identities have no real employee names or contact details.
// They are excluded from the employee map until an approved directory is connected.
export const workspaceDemoProfiles = [
  { id: 'demo-workspace-quality', firstName: 'Демо', lastName: 'ОКК', position: 'Специалист ОКК (демо)',
    department: 'Отдел контроля качества', branch: null, systemRole: 'employee', mentorshipStatus: 'not-assigned', mentorId: null, workspaceRole: 'quality', avatar: null, isPlaceholder: true },
  { id: 'demo-workspace-director', firstName: 'Демо', lastName: 'Директор', position: 'Директор филиала (демо)',
    department: 'Филиальная сеть', branch: 'DemirBank-Manas Branch', systemRole: 'employee', mentorshipStatus: 'not-assigned', mentorId: null, workspaceRole: 'director', avatar: null, isPlaceholder: true },
  { id: 'demo-workspace-people', firstName: 'Демо', lastName: 'ОРП', position: 'Специалист ОРП (демо)',
    department: 'Отдел развития персонала', branch: null, systemRole: 'hr_admin', mentorshipStatus: 'not-assigned', mentorId: null, workspaceRole: 'people', avatar: null, isPlaceholder: true },
];

export const employeeRecords = [...employeeDirectory, currentEmployee, ...workspaceDemoProfiles];

export function sameBranch(first, second) {
  const a = canonicalBranchId(first?.branch), b = canonicalBranchId(second?.branch);
  return !!a && a === b;
}

export function findAssignedMentor(records, employeeId) {
  const employee = records.find(person => person.id === employeeId);
  const mentor = employee?.mentorId ? records.find(person => person.id === employee.mentorId) : null;
  return mentor?.mentorshipStatus === 'mentor' && sameBranch(employee, mentor) ? mentor : null;
}

export function findAssignedMentees(records, mentorId) {
  const mentor = records.find(person => person.id === mentorId);
  if (mentor?.mentorshipStatus !== 'mentor') return [];
  return records.filter(person => person.mentorId === mentorId && sameBranch(person, mentor));
}

// One mentor per mentee is represented by mentorId; multiple employees may
// point to the same mentor. Assignment edits still require an authorized API.
export function setMentorAssignment(records, menteeId, mentorId) {
  const mentee = records.find((person) => person.id === menteeId);
  if (!mentee) throw new Error('Employee record not found');
  if (mentorId === menteeId) throw new Error('An employee cannot mentor themself');
  const mentor = mentorId ? records.find((person) => person.id === mentorId) : null;
  if (mentorId && !mentor) throw new Error('Mentor record not found');
  if (mentor && mentor.mentorshipStatus !== 'mentor') throw new Error('Selected employee is not marked as a mentor');
  if (mentor && !sameBranch(mentee, mentor)) throw new Error('Mentor and mentee must belong to the same branch');
  if (mentee.mentorshipStatus === 'mentor') throw new Error('A mentor cannot also be assigned as a mentee in this prototype');
  if (mentorId && records.filter(person => person.id !== menteeId && person.mentorId === mentorId).length >= 2)
    throw new Error('A mentor can have at most two mentees');
  return records.map((person) => person.id === menteeId
    ? { ...person, mentorId: mentorId || null, mentorshipStatus: mentorId ? 'mentee' : 'not-assigned' }
    : person);
}
