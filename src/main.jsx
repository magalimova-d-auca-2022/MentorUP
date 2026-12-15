import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { Localized, translateText as t } from './i18n.jsx';
import { currentEmployee, employeeRecords, findAssignedMentor, findAssignedMentees } from './data/employeeDirectory.js';
import { MapSection, CourseCatalog, CourseDetail, StorePlus } from './enhancements.jsx';
import { DemirMindAssistant } from './components/DemirMindAssistant.jsx';
import { PersonalDiary } from './components/PersonalDiary.jsx';
import { trainingModules, mentorJournalEntries } from './data/personalDiary.js';
import { ROLE, workspaceForRole, employeeForId, canAccessPage, canPerform } from './data/workspaces.js';
import { directoryEmployees } from './data/organizationDirectory.js';
import { restoreSession, persistSession, signOut, activateRole, permittedPage } from './data/auth.js';
import { moduleUnlocked, resolveRoute, routeHash } from './data/routes.js';
import { Login } from './components/Login.jsx';
import { RoleDashboard, RoleActionPage } from './components/RoleDashboard.jsx';
import { readLearningState, writeLearningState, accountLearningState, effectiveLearningModules, seedDemoLearningState } from './data/learningState.js';
import { SharedHeader, SidebarIdentity } from './components/RoleSwitcher.jsx';
import { AccountProfile, AccountStatistics, FeedbackPage, FeedbackReminder, QualityFeedbackInbox } from './components/AccountPages.jsx';
import { readRewardOrders, rewardSummary, redeemCart } from './data/rewards.js';
import { feedbackSchedule, mentorFeedbackSchedules, initializeQualityDemoSchedules } from './data/feedback.js';
import { readPreferences, saveLanguagePreference } from './data/preferences.js';
import { onboardingRecord, menteeWorkspace, assignedOnboardingRecords, formatBankDate, initializeQualityDemoOnboarding } from './data/menteeWorkspace.js';
import { MenteeDashboardExtras, MenteeFeedbackSchedule, MenteeLearningMentor } from './components/MenteeWorkspace.jsx';
import { mentorWorkspace, canPreviewTraining, assignedMentee } from './data/mentorWorkspace.js';
import { CbsSimulator } from './components/CbsSimulator.jsx';
import { MentorDashboard, MentorPlans, MentorCalendar, MentorAssistant, MentorDetailExtras, TrainingPreview } from './components/MentorWorkspace.jsx';
import { WelcomeBanner } from './components/WelcomeBanner.jsx';
import { QualityDashboard, QualityMentorship, BonusAdministration, StoreAdministration, QualityReports, FeedbackAdministration } from './components/QualityWorkspace.jsx';
import { personalAllocations } from './data/bonusAllocations.js';
import { restoreMentorAssignments } from './data/mentorshipAssignments.js';
import { DirectorDashboard, DirectorEmployees, DirectorMentorship, DirectorAssignment } from './components/BranchDirectorWorkspace.jsx';
import { syncFabricaBranch } from './data/branchDirectorWorkspace.js';
import { MentorAssignmentAdmin } from './components/MentorAssignmentAdmin.jsx';

const sections = [
  ['home', 'Главное меню', '⌂'], ['ai', 'ИИ-помощник', '✦'], ['board', 'Доска вопросов', '▤'],
  ['plan', 'План обучения', '✓'], ['calendar', 'Календарь', '▦'], ['courses', 'Тренинги и тесты', '▣'],
  ['map', 'Карта филиалов и сотрудников', '⌖'], ['mentor', 'Наставничество', '♧'],
  ['quality-review', 'Проверка материалов', '✓'], ['branch-overview', 'Обзор филиала', '▦'], ['content-management', 'Управление контентом', '▤'],
  ['quality-mentorship', 'Наставничество', '♧'], ['feedback-inbox', 'Обратная связь', '▤'], ['bonus-admin', 'Бонусы и награды', '✦'],
  ['store-management', 'Управление магазином', '▣'], ['quality-reports', 'Отчётность', '▥'],
  ['mentorship-management', 'Назначение наставников', '♧'],
  ['employees', 'Сотрудники', '♙'], ['director-mentorship', 'Наставничество', '♧'], ['director-assignment', 'Назначение наставников', '♧'],
  ['diary', 'Личный дневник', <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="3" width="15" height="18" rx="2" /><path d="M8 3v18M11 8h6M11 12h6" /></svg>]
];
const courses = [
  { title: 'Deposit Expert · DemirBank', date: '8 декабря', lesson: 'Обучение по депозитным продуктам DemirBank.', question: 'Что нужно сделать в первую очередь?', answers: ['Уточнить потребность', 'Оформить карту'], correct: 0 },
  { title: 'Клиентский сервис', date: '15 декабря', lesson: 'Сначала выслушайте клиента и уточните проблему.', question: 'Клиент жалуется. Ваш первый шаг?', answers: ['Спорить', 'Выслушать'], correct: 1 },
  { title: 'Информационная безопасность', date: '22 декабря', lesson: 'Пароли нельзя сообщать никому.', question: 'Коллега просит ваш пароль. Ваши действия?', answers: ['Отказать', 'Сообщить'], correct: 0 },
  { title: 'Комплаенс', date: '29 декабря', lesson: 'Каждое обращение клиента фиксируется в CRM.', question: 'Когда записывать обращение?', answers: ['В конце месяца', 'Сразу'], correct: 1 }
];

function App() {
  const [session, setSession] = useState(() => {
    restoreMentorAssignments(localStorage);
    try { return restoreSession(window.sessionStorage); } catch { return null; }
  });
  const [language, setLanguage] = useState(() => localStorage.getItem('mentorup-language') === 'en' ? 'en' : 'ru');
  const [learningState, setLearningState] = useState(readLearningState);
  const [rewardOrders, setRewardOrders] = useState(() => readRewardOrders(localStorage));
  const [feedbackRevision, setFeedbackRevision] = useState(0);
  const [schedule, setSchedule] = useState(null);
  const [onboarding, setOnboarding] = useState(null);
  const [requestedActivity, setRequestedActivity] = useState(null);
  const [, setMentorRevision] = useState(0);
  const [journalMenteeId, setJournalMenteeId] = useState(null);
  const [qualityBranch, setQualityBranch] = useState('');
  const actorId = session?.employeeId || '';
  const actor = employeeForId(actorId) || currentEmployee;
  const workspace = workspaceForRole(session?.role);
  const { completed, courseProgress } = accountLearningState(learningState, actorId);
  const mentorModel = session?.role === ROLE.MENTOR ? mentorWorkspace(session, learningState, localStorage) : null;
  const mentorSchedules = session?.role === ROLE.MENTOR ? mentorFeedbackSchedules(session, localStorage) : [];
  const mentee = session?.role === ROLE.MENTEE
    ? menteeWorkspace(session, learningState, onboarding?.employeeId === actorId ? onboarding.record : null) : null;
  const [route, setRoute] = useState(() => resolveRoute(window.location.hash, session, completed));
  const page = route.page;
  const activeCourse = route.index;
  function navigate(next, index = 0, activity = null) {
    if (['mentor-preview', 'mentor-mentee'].includes(next) || !permittedPage(session, next) || (next === 'module' && !moduleUnlocked(index, completed))) return;
    setRequestedActivity(next === 'module' ? activity : null);
    setJournalMenteeId(null);
    if (next !== 'quality-mentorship') setQualityBranch('');
    const hash = routeHash(next, index);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute({ page: next, index: next === 'module' ? index : 0 });
    window.scrollTo(0, 0);
  }
  function openPreview(menteeId, index) {
    if (!canPreviewTraining(session, menteeId, index)) return;
    const hash = routeHash('mentor-preview', index, menteeId);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute({ page: 'mentor-preview', index, menteeId }); window.scrollTo(0, 0);
  }
  function openMentee(id) {
    if (!assignedMentee(session, id)) return;
    const hash = routeHash('mentor-mentee', 0, id);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute({ page: 'mentor-mentee', index: 0, menteeId: id }); window.scrollTo(0, 0);
  }
  function openJournal(id) {
    if (!assignedMentee(session, id)) return;
    navigate('diary'); setJournalMenteeId(id);
  }
  const setPage = navigate;
  useEffect(() => {
    function syncRoute() {
      const next = resolveRoute(window.location.hash, session, completed);
      const hash = next.page === 'login' ? '#/login' : routeHash(next.page, next.index, next.menteeId);
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      setRoute(next);
    }
    syncRoute();
    const onHistory = () => { setRequestedActivity(null); syncRoute(); };
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', onHistory);
    return () => { window.removeEventListener('popstate', onHistory); window.removeEventListener('hashchange', onHistory); };
  }, [session, learningState]);
  const [expanded, setExpanded] = useState(0);
  const [questions, setQuestions] = useState(['Как оформить перевыпуск карты?', 'Где найти материалы по кредитам?']);
  const [draft, setDraft] = useState('');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAsked, setAiAsked] = useState(false);
  const [day, setDay] = useState(10);
  const [toast, setToast] = useState('');
  const [product, setProduct] = useState(null);
  const [carts, setCarts] = useState({});
  const cart = carts[actorId] || [];
  const setCart = next => setCarts(previous => ({ ...previous, [actorId]: next }));
  const doneCount = completed.length;
  const points = rewardSummary(actorId, learningState, rewardOrders, personalAllocations(actorId, localStorage)).balance;
  const title = sections.find(([id]) => id === page)?.[1] ||
    ({ profile: 'Мой профиль', statistics: 'Моя статистика', help: 'Помощь и обратная связь', 'feedback-inbox': 'Входящие отзывы ОКК', store: 'DemirStore', module: trainingModules[activeCourse]?.title, 'mentor-preview': 'Режим просмотра', 'mentor-mentee': 'Профиль подопечного', 'mentor-cbs': 'CBS', cbs: 'CBS / 1C' })[page] || 'Главное меню';

  useEffect(() => {
    const record = onboardingRecord(session, localStorage, new Date(), true);
    setOnboarding(record ? { employeeId: session.employeeId, record } : null);
  }, [session]);

  useEffect(() => {
    if (session?.role !== ROLE.MENTOR) return;
    assignedOnboardingRecords(session, localStorage, new Date(), true);
    setMentorRevision(n => n + 1);
  }, [session]);

  useEffect(() => {
    if (session?.role !== ROLE.QUALITY) return;
    const onboardingChanged = initializeQualityDemoOnboarding(session, localStorage);
    const schedulesChanged = initializeQualityDemoSchedules(session, localStorage);
    if (onboardingChanged || schedulesChanged) setFeedbackRevision(n => n + 1);
  }, [session]);

  useEffect(() => {
    if (session?.role === ROLE.DIRECTOR && syncFabricaBranch(session, localStorage)) setMentorRevision(n => n + 1);
  }, [session]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    if (Object.keys(learningState).length) writeLearningState(learningState);
  }, [learningState]);

  useEffect(() => {
    if (!session) { setSchedule(null); return; }
    const refresh = () => setSchedule(feedbackSchedule(session, localStorage, new Date(), true));
    refresh();
    const timer = window.setInterval(refresh, 60000);
    const sync = event => {
      refresh(); setRewardOrders(readRewardOrders(localStorage));
      if (event.key === 'mentorup-demo-mentorship-assignments-v1' || event.key === null) {
        restoreMentorAssignments(localStorage); setMentorRevision(n => n + 1);
      }
      if (event.key === 'mentorup-learning-state-v1' || event.key === null) setLearningState(readLearningState());
    };
    window.addEventListener('storage', sync);
    return () => { window.clearInterval(timer); window.removeEventListener('storage', sync); };
  }, [session, feedbackRevision]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }
  function changeLanguage(nextLanguage) {
    localStorage.setItem('mentorup-language', nextLanguage);
    if (session) saveLanguagePreference(session, nextLanguage, localStorage);
    setLanguage(nextLanguage);
  }
  function resetTransient() {
    setJournalMenteeId(null); setRequestedActivity(null); setProduct(null); setDraft(''); setAiQuestion(''); setAiAsked(false); setToast('');
  }
  function signIn(next) {
    if (!next) return;
    const preferred = readPreferences(next, localStorage).language;
    if (['ru', 'en'].includes(preferred)) { setLanguage(preferred); localStorage.setItem('mentorup-language', preferred); }
    setLearningState(previous => seedDemoLearningState(previous, employeeForId(next.employeeId), trainingModules));
    try { persistSession(next, window.sessionStorage); } catch { /* Session remains in memory. */ }
    resetTransient();
    window.history.replaceState(null, '', '#/home');
    setRoute({ page: 'home', index: 0 });
    setSession(next);
  }
  function logout() {
    try { signOut(window.sessionStorage); } catch { /* Storage may be disabled. */ }
    resetTransient();
    window.history.replaceState(null, '', '#/login');
    setRoute({ page: 'login', index: 0 });
    setSession(null);
  }
  function changeWorkspace(role) {
    const next = activateRole(session, role);
    if (!next || next.role === session.role) return;
    try { persistSession(next, window.sessionStorage); } catch { /* Session remains in memory. */ }
    resetTransient();
    window.history.replaceState(null, '', '#/home');
    setRoute({ page: 'home', index: 0 });
    setSession(next);
  }
  function updateCourseProgress(next) {
    if (!canPerform(session?.role, 'learn')) return;
    setLearningState(previous => {
      const account = accountLearningState(previous, actorId);
      return { ...previous, [actorId]: { ...account, courseProgress: { ...account.courseProgress, [activeCourse]: next } } };
    });
  }
  function finishCourse(index) {
    if (!canPerform(session?.role, 'learn') || !moduleUnlocked(index, completed)) return;
    setLearningState(previous => {
      const account = accountLearningState(previous, actorId);
      if (account.completed.includes(index)) return previous;
      return { ...previous, [actorId]: { ...account, completed: [...account.completed, index],
        completionDates: { ...account.completionDates, [index]: new Date().toISOString() } } };
    });
    notify('Тема пройдена! Бонусы начислены.');
  }

  function recordAssessment(index, percent, passed) {
    if (!canPerform(session?.role, 'learn') || !moduleUnlocked(index, completed)) return;
    setLearningState(previous => {
      const account = accountLearningState(previous, actorId);
      const attempts = account.testResults[index] || [];
      return { ...previous, [actorId]: { ...account, testResults: { ...account.testResults,
        [index]: [...attempts, { percent, passed, date: new Date().toISOString() }].slice(-100) } } };
    });
  }
  function checkout() {
    const next = redeemCart(session, cart, learningState, localStorage);
    if (!next) { notify('Недостаточно бонусов или не удалось сохранить заказ.'); return; }
    setRewardOrders(next); setCart([]); notify('Демо-заказ сохранён.');
  }

  if (!session) return <Login language={language} onLanguage={changeLanguage} onSignIn={signIn} />;
  // The route is checked again at render time as session and permissions change.
  const safePage = permittedPage(session, page) ? page : 'home';
  return <Localized language={language}><div className="app-shell">
    <aside className="sidebar">
      <button className="brand" translate="no" onClick={() => setPage('home')}>Mentor<span>Up</span></button>
      <div className="nav-list">{workspace.navigation.filter(id => canAccessPage(workspace, id)).map(id => {
        const [, label, icon] = sections.find(([key]) => key === id);
        return <button key={id} className={`nav-item ${safePage === id || (id === 'mentor' && ['mentor-mentee', 'mentor-preview'].includes(safePage)) ? 'active' : ''}`} onClick={() => setPage(id)}><span className="nav-icon">{icon}</span>{label}</button>;
      })}</div>
      <button className="cbs-link" onClick={() => navigate('cbs')}>CBS / 1C <span>↗</span></button>
      <SidebarIdentity actor={actor} session={session} language={language} />
    </aside>
    <main className="main-area">
      <SharedHeader title={title} actor={actor} language={language} points={points}
        onLanguage={changeLanguage} onNavigate={setPage} onLogout={logout} />
      {safePage !== 'help' && <FeedbackReminder schedule={schedule} language={language} onNavigate={setPage} />}
      {safePage === 'statistics' && <AccountStatistics session={session} language={language} learningState={learningState} orders={rewardOrders} onNavigate={setPage} />}
      {safePage === 'help' && <FeedbackPage key={actorId + session.role} session={session} language={language} onNavigate={setPage} onSubmitted={() => setFeedbackRevision(n => n + 1)} />}
      {safePage === 'feedback-inbox' && <FeedbackAdministration session={session} language={language} onChanged={() => setFeedbackRevision(n => n + 1)} />}
      {safePage === 'home' && <>
        {session.role === ROLE.DIRECTOR ? <DirectorDashboard session={session} actor={actor} language={language} learningState={learningState} onNavigate={setPage} /> : session.role === ROLE.QUALITY ? <QualityDashboard session={session} language={language} learningState={learningState} onNavigate={navigate} /> : session.role === ROLE.MENTOR
          ? <MentorDashboard model={mentorModel} actor={actor} points={points} language={language} schedules={mentorSchedules} onNavigate={navigate} onMentee={openMentee} />
          : canPerform(session.role, 'learn')
          ? <Home done={doneCount} total={courses.length} points={points} onNavigate={setPage} language={language} actor={actor} mentee={mentee} schedule={schedule} />
          : <RoleDashboard session={session} actor={actor} language={language} learningState={learningState} onNavigate={setPage} />}
      </>}
      {['quality-review', 'branch-overview', 'content-management'].includes(safePage) && <RoleActionPage key={safePage} session={session} language={language} learningState={learningState} />}
      {safePage === 'quality-mentorship' && <QualityMentorship key={qualityBranch} session={session} language={language} learningState={learningState} initialBranch={qualityBranch} />}
      {safePage === 'bonus-admin' && <BonusAdministration session={session} language={language} onChanged={() => setFeedbackRevision(n => n + 1)} />}
      {safePage === 'store-management' && <StoreAdministration session={session} language={language} onChanged={() => setFeedbackRevision(n => n + 1)} />}
      {safePage === 'quality-reports' && <QualityReports session={session} language={language} learningState={learningState} />}
      {safePage === 'employees' && <DirectorEmployees session={session} language={language} />}
      {safePage === 'director-mentorship' && <DirectorMentorship session={session} language={language} learningState={learningState} onNavigate={setPage} />}
      {safePage === 'director-assignment' && <DirectorAssignment session={session} language={language} onChanged={() => setMentorRevision(n => n + 1)} />}
      {safePage === 'mentorship-management' && <MentorAssignmentAdmin session={session} language={language} onChanged={() => setMentorRevision(n => n + 1)} />}
      {safePage === 'plan' && session.role === ROLE.MENTOR && <MentorPlans model={mentorModel} language={language} onPreview={openPreview} onNavigate={openMentee} />}
      {safePage === 'plan' && session.role !== ROLE.MENTOR && <Plan completed={completed} moduleIndices={mentee?.planModuleIndices} language={language}
        onGo={index => session.role === ROLE.MENTEE && moduleUnlocked(index, completed) ? navigate('module', index) : navigate('courses')} />}
      {safePage === 'courses' && <CourseCatalog completed={completed} language={language} onOpen={index => { setPage('module', index); }} />}
      {safePage === 'module' && <CourseDetail key={activeCourse + ':' + (requestedActivity || '')} initialActivity={requestedActivity} index={activeCourse} completed={completed} progress={courseProgress[activeCourse] || []} setProgress={updateCourseProgress} onBack={() => setPage('courses')} onFinish={() => finishCourse(activeCourse)} onAssessment={(percent, passed) => recordAssessment(activeCourse, percent, passed)} language={language} />}
      {safePage === 'calendar' && session.role === ROLE.MENTOR && <MentorCalendar model={mentorModel} language={language} onPreview={openPreview} />}
      {safePage === 'calendar' && session.role !== ROLE.MENTOR && <div className="content-stack"><Calendar day={day} setDay={setDay} language={language} />
        {mentee && <MenteeFeedbackSchedule schedule={schedule} language={language} onNavigate={setPage} />}</div>}
      {safePage === 'board' && <section className="panel"><div className="section-head"><div><span className="eyebrow">ОБМЕН ОПЫТОМ</span><h2>Вопросы коллегам</h2></div><span className="pill">{questions.length} обсуждения</span></div><p className="muted">Поделитесь вопросом — коллеги помогут найти ответ.</p><form className="ask-row" onSubmit={e => { e.preventDefault(); if (draft.trim()) { setQuestions([draft.trim(), ...questions]); setDraft(''); notify('Вопрос опубликован'); } }}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ваш вопрос коллегам" /><button className="primary-btn">Задать вопрос <span>→</span></button></form><div className="question-list">{questions.map((q, i) => <article className="question-card" key={`${q}-${i}`}><div className="avatar">{t(i ? 'Коллега' : 'Айдана', language)[0]}</div><div><b>{q}</b><p className="muted">{i ? 'Коллега · сегодня' : 'Айдана · только что'}</p></div><button className="arrow-btn" onClick={() => notify('Обсуждение готовится к открытию')}>→</button></article>)}</div></section>}
      {safePage === 'ai' && session.role === ROLE.MENTEE && <MenteeLearningMentor key={actorId} language={language} completed={completed} onOpen={(index, activity) => navigate('module', index, activity)} />}
      {safePage === 'ai' && session.role === ROLE.MENTOR && <MentorAssistant language={language} onNavigate={navigate} />}
      {safePage === 'ai' && ![ROLE.MENTEE, ROLE.MENTOR].includes(session.role) && <section className="panel ai-panel"><div className="ai-orb">✦</div><span className="eyebrow">ВАШ ЦИФРОВОЙ ПОМОЩНИК</span><h2>{t('Здравствуйте, Айдана!', language).replace(t('Айдана', language), t(actor.firstName, language))}</h2><p className="muted">Спросите о продуктах банка или о своём плане обучения.</p><div className="suggestions"><button onClick={() => setAiQuestion('Какой у меня план обучения?')}>Мой план обучения</button><button onClick={() => setAiQuestion('Расскажите о продуктах банка')}>Продукты банка</button></div>{aiAsked && <div className="demo-answer"><b>Демо-ответ MentorUp</b><p>Я помогу разобраться. Сейчас это демонстрационный ответ — подключение корпоративной базы знаний можно добавить на следующем этапе.</p></div>}<form className="ask-row" onSubmit={e => { e.preventDefault(); if (aiQuestion.trim()) setAiAsked(true); }}><input value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="Напишите вопрос" /><button className="primary-btn">Отправить <span>→</span></button></form><small className="muted">Ответы помощника в прототипе демонстрационные.</small></section>}
      {safePage === 'map' && <MapSection language={language} branchScope={session.role === ROLE.DIRECTOR ? actor.branch : null} employees={directoryEmployees(session)}
        onBranchMentorship={session.role === ROLE.QUALITY ? branch => { navigate('quality-mentorship'); setQualityBranch(branch); } : null} />}
      {safePage === 'mentor' && <Mentor language={language} actor={actor} activeRole={session.role} learningState={learningState}
        model={mentorModel} onMentee={openMentee} />}
      {safePage === 'mentor-mentee' && assignedMentee(session, route.menteeId) && <MenteeProgressProfile
        person={assignedMentee(session, route.menteeId)} summary={mentorModel?.mentees.find(m => m.person.id === route.menteeId)}
        onPreview={openPreview} onJournal={openJournal} mentorId={actor.id} language={language} learningState={learningState}
        onClose={() => navigate('mentor')} />}
      {safePage === 'mentor-preview' && canPreviewTraining(session, route.menteeId, route.index) &&
        <TrainingPreview key={route.menteeId + ':' + route.index} index={route.index} language={language} onBack={() => openMentee(route.menteeId)} />}
      {['cbs', 'mentor-cbs'].includes(safePage) && <CbsSimulator language={language} onBack={() => navigate('home')} />}
      {safePage === 'diary' && <PersonalDiary initialMenteeId={journalMenteeId} key={actor.id + session.role} actorId={actor.id} activeRole={session.role} language={language}
        canOpenTraining={(id, menteeId) => { const index = trainingModules.findIndex(module => module.id === id); if (session.role === ROLE.MENTOR) return canPreviewTraining(session, menteeId, index); return index === 0 || (index > 0 && completed.includes(index - 1)); }}
        onOpenTraining={(id, menteeId) => { const index = trainingModules.findIndex(module => module.id === id); if (session.role === ROLE.MENTOR) { openPreview(menteeId, index); return; } if (index === 0 || (index > 0 && completed.includes(index - 1))) { setPage('module', index); } }} />}
      {safePage === 'store' && <StorePlus points={points} onNotify={notify} product={product} setProduct={setProduct} cart={cart} setCart={setCart} onCheckout={checkout} session={session} language={language} />}
      {safePage === 'profile' && <AccountProfile actor={actor} session={session} language={language} points={points} onLanguage={changeLanguage} onNavigate={setPage} />}
    </main>
    {toast && <div className="toast">✓ &nbsp;{toast}</div>}
    <DemirMindAssistant key={actorId} language={language} />
  </div></Localized>;
}

function Home({ done, total, points, onNavigate, language, actor, mentee, schedule }) {
  const remaining = Math.max(0, total - done);
  const percent = total ? Math.round(done / total * 100) : 0;
  return <Localized language={language}><div className="content-stack">
    <section className="panel learning-progress-panel" aria-labelledby="learning-progress-title">
      <div className="learning-progress-copy">
        <span className="eyebrow">{t('Прогресс обучения', language)}</span>
        <h2 id="learning-progress-title">{t('Общий прогресс', language)}</h2>
        <div className="learning-progress-counts">
          <span>{t('Завершённые модули', language)} <b>{done} / {total}</b></span>
          <span>{t('Осталось модулей', language)} <b>{remaining}</b></span>
        </div>
      </div>
      <strong className="learning-progress-percent">{percent}%</strong>
      <div className="learning-progress-track">
        <div className="progress" role="progressbar" aria-label={t('Общий прогресс', language)} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
          <i style={{ width: `${percent}%` }} />
        </div>
        <button className="text-link" onClick={() => onNavigate('plan')}>{t('Посмотреть план', language)} <span>→</span></button>
      </div>
    </section>
    <WelcomeBanner language={language} name={t(actor.firstName, language)} label="ТВОЙ ПУТЬ РАЗВИТИЯ"
      description="Растём вместе с DemirBank" actionLabel="Продолжить обучение" onAction={() => onNavigate('courses')} />
    <section className="stats-grid home-stats-grid"><article className="stat-card"><div className="stat-top"><span>Следующий тренинг</span><span className="stat-icon">▦</span></div><strong className="stat-date">15 <small>декабря</small></strong><p>Клиентский сервис</p><button className="text-link" onClick={() => onNavigate('calendar')}>Открыть календарь <span>→</span></button></article><article className="stat-card bonus-card"><div className="stat-top"><span>Мои бонусы</span><span className="stat-icon">✦</span></div><strong>{points}</strong><p>Бонусных баллов</p><button className="text-link" onClick={() => onNavigate('store')}>Перейти в DemirStore <span>→</span></button></article></section>
    <section className="bottom-grid"><article className="panel next-card"><div><span className="eyebrow">НА ЭТОЙ НЕДЕЛЕ</span><h3>Продолжайте в своём темпе</h3><p className="muted">Небольшие шаги каждый день — большой результат.</p></div><button className="circle-arrow" onClick={() => onNavigate('plan')}>↗</button></article><article className="panel tip-card"><span className="tip-mark">“</span><div><span className="eyebrow">СОВЕТ ДНЯ</span><p>Лучший сервис начинается с умения внимательно слушать.</p></div></article></section>
    {mentee && <MenteeDashboardExtras model={mentee} language={language} onNavigate={onNavigate} />}
  </div></Localized>;
}
function Plan({ completed, onGo, language, moduleIndices = courses.map((_, index) => index) }) {
  return <Localized language={language}><section className="panel">
    <div className="section-head"><div><span className="eyebrow">ДЕКАБРЬ 2026</span><h2>Ваш план обучения</h2></div>
      <span className="pill">{completed.filter(index => moduleIndices.includes(index)).length} / {moduleIndices.length} {t('пройдено', language)}</span></div>
    <p className="muted panel-intro">Темы засчитываются после прохождения стоп-теста.</p>
    <div className="plan-list">{moduleIndices.map(i => {
      const c = courses[i], done = completed.includes(i);
      return <article className="plan-row" key={c.title}>
        <div className={`plan-index ${done ? 'done' : ''}`}>{done ? '✓' : `0${i + 1}`}</div>
        <div className="plan-info"><b>{c.title}</b><span>{t(c.date, language)} · {t('15 минут', language)}</span></div>
        <span className={`status ${done ? 'complete' : ''}`}>{done ? 'Пройдено' : 'В плане'}</span>
        <button className={done ? 'outline-btn' : 'primary-btn'} onClick={() => onGo(i)}>{done ? 'Повторить' : 'К модулю'} <span>→</span></button>
      </article>;
    })}</div>
  </section></Localized>;
}
function Calendar({ day, setDay, language }) { const starts = (new Date(2026, 11, 1).getDay() + 6) % 7; const events = { 8: 'Тренинг: Deposit Expert · DemirBank', 15: 'Тренинг: клиентский сервис', 22: 'Тест: информационная безопасность', 29: 'Тренинг: работа в CRM' }; return <Localized language={language}><section className="panel"><div className="section-head"><div><span className="eyebrow">ВАШЕ РАСПИСАНИЕ</span><h2>Декабрь 2026</h2></div><span className="pill">4 события</span></div><div className="calendar-grid">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => <b key={x}>{x}</b>)}{Array.from({ length: starts }, (_, i) => <span key={`blank${i}`} />)}{Array.from({ length: 31 }, (_, i) => i + 1).map(n => <button key={n} className={`${day === n ? 'selected' : ''} ${events[n] ? 'has-event' : ''}`} onClick={() => setDay(n)}>{n}{events[n] && <i />}</button>)}</div><div className="event-detail"><span className="event-dot" /><div><small>15:00 · ДЕКАБРЬ {day}</small><b>{events[day] || 'Свободный день'}</b><span>{events[day] ? 'Онлайн · 45 минут' : 'На этот день событий нет.'}</span></div></div></section></Localized> }
function Map({ onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">КОЛЛЕГИ РЯДОМ</span><h2>Карта команды</h2></div><span className="pill">Бишкек</span></div><div className="map-layout"><div className="map-visual"><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-river" /><span className="map-pin pin-a">Бишкек</span><span className="map-pin pin-b">Ош</span><span className="map-pin pin-c">Каракол</span><span className="map-label">КЫРГЫЗСТАН</span></div><div className="team-list"><h3>К кому обратиться</h3>{[['МК', 'Мадина К.', 'Наставник · Отдел продаж'], ['АБ', 'Арсен Б.', 'Руководитель · Обучение'], ['ЭТ', 'Эльмира Т.', 'Специалист · Клиентский сервис']].map(([a, n, r]) => <div className="team-person" key={n}><span className="avatar">{a}</span><div><b>{n}</b><small>{r}</small></div><button onClick={() => onNotify(`Запрос на связь с ${n} отправлен`)}>Написать</button></div>)}</div></div></section> }
function Mentor({ language, actor, activeRole, learningState, model, onMentee }) {
  const mentor = actor;
  const mentees = activeRole === ROLE.MENTOR ? findAssignedMentees(employeeRecords, mentor.id) : [];
  const assignedMentor = findAssignedMentor(employeeRecords, actor.id);

  if (activeRole === ROLE.MENTEE && !assignedMentor) return <Localized language={language}><section className="panel"><h2>Наставничество</h2><p className="muted">У вас пока нет назначенного наставника.</p></section></Localized>;
  if (activeRole === ROLE.MENTEE && assignedMentor) return <Localized language={language}><section className="panel mentorship-dashboard">
    <div className="section-head"><div><span className="eyebrow">ПОДДЕРЖКА И РАЗВИТИЕ</span><h2>Наставничество</h2></div></div>
    <div className="mentor-summary-card"><ProfileAvatar person={assignedMentor} large language={language} /><div className="mentor-summary-copy"><span className="eyebrow">ВАШ НАСТАВНИК</span><h3>{assignedMentor.firstName} {assignedMentor.lastName}</h3><b>{assignedMentor.position}</b><span>{assignedMentor.branch || 'Филиал не указан'}</span></div></div>
  </section></Localized>;

  return <Localized language={language}><section className="panel mentorship-dashboard">
    <div className="section-head"><div><span className="eyebrow">ПОДДЕРЖКА И РАЗВИТИЕ</span><h2>Наставничество</h2></div><span className="pill">Личный кабинет</span></div>
    <p className="muted panel-intro">Ваши подопечные и их прогресс обучения.</p>
    <section className="mentor-mentee-group" key={mentor.id}>
      <div className="mentor-summary-card"><ProfileAvatar person={mentor} large language={language} /><div className="mentor-summary-copy"><span className="eyebrow">НАСТАВНИК · ВАШ ПРОФИЛЬ</span><h3>{mentor.firstName} {mentor.lastName}</h3><b>{mentor.position}</b><span>{mentor.branch || 'Филиал не указан'}</span></div><div className="mentee-count"><strong>{mentees.length}</strong><small>назначенных подопечных</small></div></div>
      <div className="mentee-section-heading"><div><h3>Ваши подопечные</h3><span>Нажмите на карточку, чтобы увидеть прогресс по всем модулям</span></div><span className="pill">Подопечных: {mentees.length}</span></div>
      <div className="mentee-card-grid">{mentees.map((person) => <MenteeCard key={person.id} summary={model?.mentees.find(m => m.person.id === person.id)} person={person} language={language} learningState={learningState} onOpen={() => onMentee(person.id)} />)}</div>
    </section>

  </section></Localized>;
}

function ProfileAvatar({ person, large = false, language = 'ru' }) {
  const initials = `${t(person.firstName, language)?.[0] || ''}${t(person.lastName, language)?.[0] || ''}`;
  return <span className={`mentee-avatar ${large ? 'large' : ''}`}>{person.avatar ? <img src={person.avatar} alt="" /> : initials}</span>;
}

function getLearningSummary(person, learningState) {
  const modules = effectiveLearningModules(person, learningState, trainingModules);
  const completed = modules.filter((item) => item.status === 'passed').length;
  const total = modules.length;
  const remaining = Math.max(0, total - completed);
  return { modules, completed, total, remaining, percent: total ? Math.round(completed / total * 100) : 0 };
}

function MenteeCard({ person, summary, language, learningState, onOpen }) {
  const { completed, total, remaining, percent } = getLearningSummary(person, learningState);
  return <Localized language={language}><button type="button" className="mentee-card" onClick={onOpen}>
    <span className="mentee-card-top"><ProfileAvatar person={person} language={language} />{person.isPlaceholder && <i>Демо-профиль</i>}</span>
    <b className="mentee-card-name">{person.firstName} {person.lastName}</b>
    <span className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></span>
    <span className="mentee-position">{person.position}</span>
    <span className="mentee-branch">{person.branch}</span>
    <span className="mentee-progress-heading"><b>{t('Прогресс обучения', language)}</b><strong>{percent}%</strong></span>
    <span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span>
    <span className="mentee-completion">{t('Завершённые модули', language)}: {completed} / {total}</span>
    <span className="mentee-completion">{t('Осталось модулей', language)}: {remaining}</span>
    {summary && <span className="mentee-completion">{t('Начало адаптации', language)}: {formatBankDate(summary.start, language)} · {t('Ожидаемое завершение', language)}: {formatBankDate(summary.expected, language)}</span>}
    {summary?.entries[0] && <span className="mentee-completion">{t('Последняя запись', language)}: {summary.entries[0].isDemo ? t(summary.entries[0].topic, language) : summary.entries[0].topic}</span>}
    {summary?.modules.some(m => m.results.length) && <span className="mentee-completion">{t('Результаты тестов', language)}: {summary.modules.flatMap(m => m.results.map(r => r.percent + '%')).join(' · ')}</span>}
    <span className="mentee-open-link">Подробнее о прогрессе <b>↗</b></span>
  </button></Localized>;
}

function MenteeProgressProfile({ person, summary, onPreview, onJournal, mentorId, language, learningState, onClose }) {
  const { modules, completed, total, remaining, percent } = getLearningSummary(person, learningState);
  let sharedEntries = [];
  try { sharedEntries = mentorJournalEntries(mentorId, person.id, ROLE.MENTOR); } catch { /* Storage may be unavailable. */ }
  const statusLabels = { passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' };
  return <Localized language={language}><div className="content-stack">
    <button className="back-link" onClick={onClose}>← Наставничество</button>
    <section className="panel mentee-progress-page" aria-labelledby="mentee-profile-name">
      <div className="mentee-profile-heading"><ProfileAvatar person={person} large language={language} /><div><span className="employee-placeholder-tag">Демо-данные · прогресс условный</span><h3 id="mentee-profile-name">{person.firstName} {person.lastName}</h3><div className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></div><b>{person.position}</b><span>{person.branch} · {person.region}</span></div></div>
      <div className="mentee-profile-summary"><div><small>Общий прогресс</small><strong>{percent}%</strong></div><div><small>Завершённые модули</small><strong>{completed} / {total}</strong></div><div><small>Осталось модулей</small><strong>{remaining}</strong></div><span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span></div>
      <div className="mentee-module-list"><h4>Прогресс по учебным модулям</h4>{modules.map((module) => <article className={`mentee-module-row ${module.status}`} key={module.id}>
        <b className="mentee-module-title">{module.title}</b>
        <span className="mentee-module-status"><span>{t(statusLabels[module.status], language)}</span>{module.score !== null && <strong>{module.score}%</strong>}</span>
        <span className="mentee-module-time"><small>Время:</small><b>{module.timeMinutes === null ? (module.status === 'not-started' ? 'не начато' : '—') : <ModuleDuration minutes={module.timeMinutes} language={language} />}</b></span>
      </article>)}</div>
      <MentorDetailExtras summary={summary} language={language} onPreview={onPreview} onJournal={onJournal} />
      {!!sharedEntries.length && <div className="mentee-module-list"><h4>Мои записи о наставничестве</h4>
        {sharedEntries.map(entry => <article className="mentee-module-row" key={entry.id}>
          <b translate="no">{entry.isDemo ? t(entry.topic, language) : entry.topic}</b>
          <span translate="no">{entry.isDemo ? t(entry.description, language) : entry.description}</span>
        </article>)}
      </div>}
    </section>
  </div></Localized>;
}

function ModuleDuration({ minutes, language }) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return <>{hours > 0 && <>{hours} {t('ч', language)} </>}{remainder > 0 && <>{remainder} {t('мин', language)}</>}{minutes === 0 && `0 ${t('мин', language)}`}</>;
}
function Store({ points, onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">НАГРАДЫ ЗА РАЗВИТИЕ</span><h2>DemirStore</h2></div><span className="pill">✦ {points} бонусов</span></div><p className="muted panel-intro">Обменивайте бонусы за обучение на подарки.</p><div className="product-grid">{[['Кофе-брейк', '150', '☕'], ['Фирменный блокнот', '250', '✎'], ['День без дресс-кода', '500', '✦']].map(([n, p, i]) => <article className="product-card" key={n}><div className="product-art">{i}</div><b>{n}</b><span>{p} бонусов</span><button className="outline-btn" onClick={() => onNotify(points >= Number(p) ? 'Награда добавлена в демо-корзину' : 'Пока недостаточно бонусов')}>Выбрать <span>→</span></button></article>)}</div></section> }
createRoot(document.getElementById('root')).render(<App />);
