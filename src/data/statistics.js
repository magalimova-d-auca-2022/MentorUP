import { validateSession } from './auth.js';
import { ROLE, visibleEmployees } from './workspaces.js';
import { employeeRecords } from './employeeDirectory.js';
import { trainingModules } from './learningModules.js';
import { accountLearningState, effectiveLearningModules } from './learningState.js';
import { diaryAssignments, getDiary } from './personalDiary.js';
import { readReviews, readBranchReview } from './roleWork.js';
import { qualityInbox } from './feedback.js';
import { rewardSummary } from './rewards.js';
import { personalAllocations, qualityAllocations } from './bonusAllocations.js';
import { depositFlashcards, depositCalculations, depositScenarios } from './depositTraining.js';

function progressFor(person, state) {
  const modules = effectiveLearningModules(person, state, trainingModules);
  const completed = modules.filter(m => m.status === 'passed').length;
  return { modules, completed, total: modules.length, percent: modules.length ? Math.round(completed / modules.length * 100) : null };
}
export function personalStatistics(session, state, orders, storage) {
  const valid = validateSession(session);
  if (!valid) return null;
  const actor = employeeRecords.find(p => p.id === valid.employeeId);
  const own = accountLearningState(state, valid.employeeId);
  const rewards = rewardSummary(valid.employeeId, state, orders, personalAllocations(valid.employeeId, storage));
  const base = { rewards, role: valid.role };
  if ([ROLE.MENTEE, ROLE.MENTOR].includes(valid.role)) {
    const assignments = diaryAssignments(valid.employeeId, employeeRecords, valid.role);
    const activities = assignments.flatMap(a => getDiary(valid.employeeId, a.mentee.id, valid.role, storage).entries)
      .filter(e => e.authorId === valid.employeeId || valid.role === ROLE.MENTOR);
    const mentees = valid.role === ROLE.MENTOR ? assignments.map(a => ({ person: a.mentee, ...progressFor(a.mentee, state) })) : [];
    // An onboarding assignment is complete when every required module is passed.
    const completedAssignments = mentees.filter(m => m.total > 0 && m.completed === m.total).map(m => {
      const dates = Object.values(accountLearningState(state, m.person.id).completionDates).filter(Boolean).sort();
      return { person: m.person, date: dates.at(-1) || null };
    });
    return { ...base, learning: progressFor(actor, state), results: own.testResults,
      assignments, activities, topics: [...new Set(activities.map(e => e.topic))], mentees, completedAssignments };
  }
  if (valid.role === ROLE.DIRECTOR) {
    const people = visibleEmployees(valid);
    return { ...base, people: people.map(p => ({ person: p, ...progressFor(p, state) })),
      mentors: people.filter(p => p.mentorshipStatus === 'mentor').length,
      mentees: people.filter(p => p.mentorId).length,
      awaiting: people.filter(p => p.mentorshipStatus === 'mentee' && !p.mentorId).length,
      workload: people.filter(p => p.mentorshipStatus === 'mentor').map(p => ({
        person: p, count: employeeRecords.filter(e => e.mentorId === p.id && e.branch === actor.branch).length
      })), branchNote: readBranchReview(valid, storage) };
  }
  if (valid.role === ROLE.QUALITY) {
    const people = employeeRecords.filter(p => p.mentorshipStatus === 'mentee');
    const branches = [...new Set(people.map(p => p.branch).filter(Boolean))].map(branch => {
      const staff = people.filter(p => p.branch === branch);
      const progress = staff.map(p => progressFor(p, state)).filter(p => p.total);
      return { branch, count: staff.length, percent: progress.length ? Math.round(progress.reduce((n, p) => n + p.percent, 0) / progress.length) : null };
    });
    const feedback = qualityInbox(valid, storage);
    const reviews = readReviews(storage, valid);
    return { ...base, branches, mentees: people.length,
      mentors: employeeRecords.filter(p => p.mentorshipStatus === 'mentor').length,
      feedbackCount: feedback.length, feedbackReviewed: feedback.filter(f => f.reviewed).length,
      reports: trainingModules.filter(m => reviews[m.id]?.reviewed).map(m => ({ ...m, date: reviews[m.id].reviewedAt })),
      allocated: employeeRecords.filter(p => p.isPlaceholder).reduce((n, p) =>
        n + rewardSummary(p.id, state, orders, qualityAllocations(valid, storage)).entries.filter(e => e.amount > 0 && e.id !== 'opening').reduce((sum, e) => sum + e.amount, 0), 0) };
  }
  if (valid.role === ROLE.HR) {
    const reviews = readReviews(storage, valid);
    return { ...base, published: trainingModules, drafts: trainingModules.filter(m => reviews[m.id]?.draftTitle || reviews[m.id]?.draftNote),
      exercises: depositFlashcards.length + depositCalculations.length + depositScenarios.length + trainingModules.length - 1,
      tests: 3 + trainingModules.length - 1,
      updated: trainingModules.filter(m => reviews[m.id]?.draftUpdatedAt).map(m => ({ ...m, date: reviews[m.id].draftUpdatedAt })) };
  }
  return base;
}
