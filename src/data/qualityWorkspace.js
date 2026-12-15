import { validateSession } from './auth.js';
import { ROLE } from './workspaces.js';
import { employeeRecords, findAssignedMentor } from './employeeDirectory.js';
import { trainingModules } from './learningModules.js';
import { accountLearningState, effectiveLearningModules } from './learningState.js';
import { addDays, onboardingPrograms, qualityOnboardingRecords } from './menteeWorkspace.js';
import { qualitySharedActivities, requiresPractice } from './personalDiary.js';
import { qualityInbox, qualityFeedbackSchedules } from './feedback.js';
import { qualityAllocations } from './bonusAllocations.js';
import { storeActivity } from './storeManagement.js';
import { bankLocation } from './bankLocations.js';
export function qualityRelationships(session, state, storage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return [];
  const onboarding = qualityOnboardingRecords(session, storage);
  const shared = qualitySharedActivities(session, storage);
  return employeeRecords.filter(p => p.mentorshipStatus === 'mentee').map(person => {
    const mentor = findAssignedMentor(employeeRecords, person.id);
    const record = onboarding[person.id];
    const program = record && onboardingPrograms[record.programId];
    const account = accountLearningState(state, person.id);
    const modules = effectiveLearningModules(person, state, trainingModules).map((module, index) => ({
      id: module.id, title: module.title, status: module.status,
      results: (account.testResults[index] || []).map(r => ({ percent: r.percent, passed: r.passed, date: r.date })),
      demoScore: !Object.hasOwn(state, person.id) && person.isPlaceholder ? module.score ?? null : null,
      completedAt: account.completionDates[index] || null,
      deadline: record && program && program.deadlines[index] != null ? addDays(record.startDate, program.deadlines[index]) : null,
    }));
    const completed = modules.filter(m => m.status === 'passed').length;
    const percent = modules.length ? Math.round(completed / modules.length * 100) : null;
    const activities = shared.filter(e => e.menteeId === person.id).sort((a, b) => b.activityDate.localeCompare(a.activityDate));
    const status = modules.length && completed === modules.length ? 'completed' :
      completed || modules.some(m => m.status !== 'not-started') || record ? 'in-progress' : 'not-started';
    const publicPerson = p => p ? { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position,
      branch: p.branch, region: p.region, department: p.department, avatar: p.avatar, isPlaceholder: p.isPlaceholder } : null;
    return { id: person.id, person: publicPerson(person), mentor: publicPerson(mentor), branch: person.branch,
      region: person.region || bankLocation(person.branch)?.region || '', city: bankLocation(person.branch)?.city || '', department: person.department || '', position: person.position || '',
      start: record?.startDate || null, end: record && program ? addDays(record.startDate, program.deadlines.at(-1)) : null,
      program: program?.title || null, status, modules, completed, total: modules.length, percent,
      attention: modules.some(m => m.status === 'needs-review') || activities.some(requiresPractice),
      learned: activities.filter(e => e.authorRole === 'mentee'), taught: activities.filter(e => e.authorRole === 'mentor') };
  }).filter(r => r.mentor);
}
export function filterRelationships(records, filters = {}, translate = value => value) {
  const query = String(filters.search || '').trim().toLocaleLowerCase();
  return records.filter(r => {
    const terms = [r.person.firstName, r.person.lastName, r.mentor?.firstName, r.mentor?.lastName, r.branch, r.position, r.department];
    return (!query || [...terms, ...terms.map(v => translate(v || ''))].join(' ').toLocaleLowerCase().includes(query)) &&
    ['region', 'city', 'branch', 'department', 'position', 'status'].every(key => !filters[key] || r[key] === filters[key]) &&
    (!filters.mentor || r.mentor?.id === filters.mentor) && (!filters.from || (r.start && r.start >= filters.from)) &&
    (!filters.to || (r.start && r.start <= filters.to)) && (!filters.min || r.percent !== null && r.percent >= Number(filters.min)) &&
    (!filters.max || r.percent !== null && r.percent <= Number(filters.max));
  });
}
export function qualityOverview(session, state, storage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return null;
  const relationships = qualityRelationships(session, state, storage);
  const feedback = qualityInbox(session, storage);
  const allocations = qualityAllocations(session, storage);
  const storeEvents = storeActivity(session, storage);
  const progress = relationships.filter(r => r.percent !== null);
  const active = relationships.filter(r => r.status !== 'completed');
  return { relationships, branches: new Set(relationships.map(r => r.branch).filter(Boolean)).size,
    mentors: new Set(active.map(r => r.mentor.id)).size, mentees: active.length,
    completed: relationships.filter(r => r.status === 'completed').length,
    average: progress.length ? Math.round(progress.reduce((sum, r) => sum + r.percent, 0) / progress.length) : null,
    attention: relationships.filter(r => r.attention).length,
    feedbackNew: feedback.filter(f => f.status === 'new').length,
    feedbackUnresolved: feedback.filter(f => f.status !== 'resolved').length,
    recentAllocations: allocations.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    storeEvents: storeEvents.slice(0, 5), feedback, allocations, schedules: qualityFeedbackSchedules(session, storage) };
}
export function qualityReportRows(session, state, storage, filters = {}, translate = value => value) {
  const model = qualityOverview(session, state, storage);
  if (!model) return [];
  const records = filterRelationships(model.relationships, { ...filters, from: '', to: '' }, translate);
  const inRange = date => (!filters.from || date && date.slice(0, 10) >= filters.from) && (!filters.to || date && date.slice(0, 10) <= filters.to);
  const ids = new Set(records.map(r => r.id));
  return [
    ...records.filter(r => inRange(r.start)).map(r => ({ kind: 'onboarding', employee: r.id, mentor: r.mentor.id, branch: r.branch, date: r.start, status: r.status, percent: r.percent, completed: r.completed, total: r.total })),
    ...records.flatMap(r => [...r.learned, ...r.taught].filter(e => inRange(e.activityDate)).map(e => ({ kind: 'activity', employee: r.id, mentor: r.mentor.id, branch: r.branch, date: e.activityDate, topic: e.topic, role: e.authorRole, practiceRequired: requiresPractice(e) }))),
    ...model.feedback.filter(f => inRange(f.date) && (!Object.keys(filters).some(k => filters[k] && !['from','to'].includes(k)) || ids.has(f.menteeId || f.employeeId)))
      .map(f => ({ kind: 'feedback', date: f.date, status: f.status, type: f.type })),
    ...model.allocations.filter(a => inRange(a.date) && (!Object.keys(filters).some(k => filters[k] && !['from','to'].includes(k)) || ids.has(a.recipientId)))
      .map(a => ({ kind: 'bonus', employee: a.recipientId, date: a.date, amount: a.amount, reason: a.reason })),
  ];
}
export function reportCsv(rows, language = 'ru', translate = value => value) {
  const keys = ['kind', 'employee', 'mentor', 'branch', 'date', 'status', 'percent', 'completed', 'total', 'topic', 'role', 'practiceRequired', 'type', 'amount', 'reason'];
  const headers = language === 'en'
    ? ['Type', 'Employee', 'Mentor', 'Branch', 'Date', 'Status', 'Progress %', 'Completed', 'Total', 'Topic', 'Author role', 'Practice required', 'Feedback type', 'Points', 'Reason']
    : ['Тип', 'Сотрудник', 'Наставник', 'Филиал', 'Дата', 'Статус', 'Прогресс %', 'Завершено', 'Всего', 'Тема', 'Роль автора', 'Нужна практика', 'Тип отзыва', 'Баллы', 'Причина'];
  const labels = { onboarding: 'Адаптация и обучение', activity: 'Передача знаний', feedback: 'Обратная связь', bonus: 'Бонусные начисления',
    completed: 'Завершено', 'in-progress': 'В процессе', 'not-started': 'Не начато', new: 'Новый', 'in-review': 'На рассмотрении',
    resolved: 'Решён', mentor: 'Наставник', mentee: 'Подопечный', platform: 'Отзыв о платформе', mentorship: 'Опрос по наставничеству' };
  const valueFor = (key, value) => {
    if (value == null) return '';
    if (key === 'employee' || key === 'mentor') {
      const person = employeeRecords.find(p => p.id === value);
      return person ? [person.firstName, person.lastName].filter(Boolean).map(translate).join(' ') : value;
    }
    if (['kind', 'status', 'role', 'type'].includes(key) && labels[value]) return translate(labels[value]);
    if (key === 'branch') return translate(value);
    if (key === 'practiceRequired') return language === 'en' ? (value ? 'Yes' : 'No') : (value ? 'Да' : 'Нет');
    return value;
  };
  const cell = value => {
    let text = String(value ?? '');
    if (/^[\s]*[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + [headers.map(cell).join(','), ...rows.map(row => keys.map(k => cell(valueFor(k, row[k]))).join(','))].join('\r\n');
}
