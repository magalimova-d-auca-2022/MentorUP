import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { Localized, translateText as t } from './i18n.jsx';
import { currentEmployee, employeeRecords, findAssignedMentor, findAssignedMentees } from './data/employeeDirectory.js';
import { MapSection, CourseCatalog, CourseDetail, StorePlus } from './enhancements.jsx';
import { DemirMindAssistant } from './components/DemirMindAssistant.jsx';
import { PersonalDiary } from './components/PersonalDiary.jsx';
import { trainingModules } from './data/personalDiary.js';
import { ROLE, workspaceForRole, employeeForId, canAccessPage, canPerform, visibleEmployees } from './data/workspaces.js';
import { restoreSession, persistSession, signOut, activateRole, permittedPage } from './data/auth.js';
import { moduleUnlocked, resolveRoute, routeHash } from './data/routes.js';
import { Login } from './components/Login.jsx';
import { RoleDashboard, RoleActionPage } from './components/RoleDashboard.jsx';
import { readLearningState, writeLearningState, accountLearningState, effectiveLearningModules, seedDemoLearningState } from './data/learningState.js';
import { RoleSwitcher } from './components/RoleSwitcher.jsx';

const sections = [
  ['home', 'Главное меню', '⌂'], ['ai', 'ИИ-помощник', '✦'], ['board', 'Доска вопросов', '▤'],
  ['plan', 'План обучения', '✓'], ['calendar', 'Календарь', '▦'], ['courses', 'Тренинги и тесты', '▣'],
  ['map', 'Карта филиалов и сотрудников', '⌖'], ['mentor', 'Наставничество', '♧'],
  ['quality-review', 'Проверка материалов', '✓'], ['branch-overview', 'Обзор филиала', '▦'], ['content-management', 'Управление контентом', '▤'],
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
    try { return restoreSession(window.sessionStorage); } catch { return null; }
  });
  const [language, setLanguage] = useState(() => localStorage.getItem('mentorup-language') === 'en' ? 'en' : 'ru');
  const [learningState, setLearningState] = useState(readLearningState);
  const actorId = session?.employeeId || '';
  const actor = employeeForId(actorId) || currentEmployee;
  const workspace = workspaceForRole(session?.role);
  const { completed, courseProgress } = accountLearningState(learningState, actorId);
  const [route, setRoute] = useState(() => resolveRoute(window.location.hash, session, completed));
  const page = route.page;
  const activeCourse = route.index;
  function navigate(next, index = 0) {
    if (!permittedPage(session, next) || (next === 'module' && !moduleUnlocked(index, completed))) return;
    const hash = routeHash(next, index);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute({ page: next, index: next === 'module' ? index : 0 });
    window.scrollTo(0, 0);
  }
  const setPage = navigate;
  useEffect(() => {
    function syncRoute() {
      const next = resolveRoute(window.location.hash, session, completed);
      const hash = next.page === 'login' ? '#/login' : routeHash(next.page, next.index);
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      setRoute(next);
    }
    syncRoute();
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => { window.removeEventListener('popstate', syncRoute); window.removeEventListener('hashchange', syncRoute); };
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
  const points = 120 + Math.max(0, doneCount - 1) * 50;
  const title = sections.find(([id]) => id === page)?.[1] ||
    ({ profile: 'Личный кабинет', store: 'DemirStore', module: trainingModules[activeCourse]?.title })[page] || 'Главное меню';

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    if (Object.keys(learningState).length) writeLearningState(learningState);
  }, [learningState]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }
  function changeLanguage(nextLanguage) {
    localStorage.setItem('mentorup-language', nextLanguage);
    setLanguage(nextLanguage);
  }
  function resetTransient() {
    setProduct(null); setDraft(''); setAiQuestion(''); setAiAsked(false); setToast('');
  }
  function signIn(next) {
    if (!next) return;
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
      return { ...previous, [actorId]: { ...account, completed: [...new Set([...account.completed, index])] } };
    });
    notify('Тема пройдена! Бонусы начислены.');
  }

  if (!session) return <Login language={language} onLanguage={changeLanguage} onSignIn={signIn} />;
  // The route is checked again at render time as session and permissions change.
  const safePage = permittedPage(session, page) ? page : 'home';
  return <Localized language={language}><div className="app-shell">
    <aside className="sidebar">
      <button className="brand" translate="no" onClick={() => setPage('home')}>Mentor<span>Up</span></button>
      <div className="nav-list">{workspace.navigation.filter(id => canAccessPage(workspace, id)).map(id => {
        const [, label, icon] = sections.find(([key]) => key === id);
        return <button key={id} className={`nav-item ${safePage === id ? 'active' : ''}`} onClick={() => setPage(id)}><span className="nav-icon">{icon}</span>{label}</button>;
      })}</div>
      {canPerform(session.role, 'learn') && <button className="cbs-link" onClick={() => navigate('module', 0)}>CBS <span>↗</span></button>}
      <RoleSwitcher actor={actor} session={session} language={language} onSelect={changeWorkspace} onProfile={() => setPage('profile')} onLogout={logout} />
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="title-wrap"><div className="eyebrow">DEMIRBANK · ОБУЧЕНИЕ СОТРУДНИКОВ</div><h1>{title}</h1></div><div className="top-actions"><div className="language-switcher" aria-label="Выбрать язык"><button type="button" aria-pressed={language === 'ru'} className={language === 'ru' ? 'active' : ''} onClick={() => changeLanguage('ru')}>RU</button><button type="button" aria-pressed={language === 'en'} className={language === 'en' ? 'active' : ''} onClick={() => changeLanguage('en')}>EN</button></div>{canPerform(session.role, 'learn') && <><div className="points"><span>✦</span> {points} <small>бонусов</small></div><button className="store-btn" onClick={() => setPage('store')}>DemirStore</button></>}<button className="profile-btn" onClick={() => setPage('profile')}><span className="avatar">{t(actor.firstName, language)?.[0]}</span><span className="profile-name">Личный кабинет</span></button><RoleSwitcher mobile actor={actor} session={session} language={language} onSelect={changeWorkspace} onProfile={() => setPage('profile')} onLogout={logout} /></div></header>
      {safePage === 'home' && <>
        {canPerform(session.role, 'learn')
          ? <Home done={doneCount} total={courses.length} points={points} onNavigate={setPage} language={language} actor={actor} />
          : <RoleDashboard session={session} actor={actor} language={language} learningState={learningState} onNavigate={setPage} />}
      </>}
      {['quality-review', 'branch-overview', 'content-management'].includes(safePage) && <RoleActionPage key={safePage} session={session} language={language} learningState={learningState} />}
      {safePage === 'plan' && <Plan completed={completed} onGo={() => setPage('courses')} language={language} />}
      {safePage === 'courses' && <CourseCatalog completed={completed} language={language} onOpen={index => { setPage('module', index); }} />}
      {safePage === 'module' && <CourseDetail index={activeCourse} completed={completed} progress={courseProgress[activeCourse] || []} setProgress={updateCourseProgress} onBack={() => setPage('courses')} onFinish={() => finishCourse(activeCourse)} language={language} />}
      {safePage === 'calendar' && <Calendar day={day} setDay={setDay} language={language} />}
      {safePage === 'board' && <section className="panel"><div className="section-head"><div><span className="eyebrow">ОБМЕН ОПЫТОМ</span><h2>Вопросы коллегам</h2></div><span className="pill">{questions.length} обсуждения</span></div><p className="muted">Поделитесь вопросом — коллеги помогут найти ответ.</p><form className="ask-row" onSubmit={e => { e.preventDefault(); if (draft.trim()) { setQuestions([draft.trim(), ...questions]); setDraft(''); notify('Вопрос опубликован'); } }}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ваш вопрос коллегам" /><button className="primary-btn">Задать вопрос <span>→</span></button></form><div className="question-list">{questions.map((q, i) => <article className="question-card" key={`${q}-${i}`}><div className="avatar">{t(i ? 'Коллега' : 'Айдана', language)[0]}</div><div><b>{q}</b><p className="muted">{i ? 'Коллега · сегодня' : 'Айдана · только что'}</p></div><button className="arrow-btn" onClick={() => notify('Обсуждение готовится к открытию')}>→</button></article>)}</div></section>}
      {safePage === 'ai' && <section className="panel ai-panel"><div className="ai-orb">✦</div><span className="eyebrow">ВАШ ЦИФРОВОЙ ПОМОЩНИК</span><h2>{t('Здравствуйте, Айдана!', language).replace(t('Айдана', language), t(actor.firstName, language))}</h2><p className="muted">Спросите о продуктах банка или о своём плане обучения.</p><div className="suggestions"><button onClick={() => setAiQuestion('Какой у меня план обучения?')}>Мой план обучения</button><button onClick={() => setAiQuestion('Расскажите о продуктах банка')}>Продукты банка</button></div>{aiAsked && <div className="demo-answer"><b>Демо-ответ MentorUp</b><p>Я помогу разобраться. Сейчас это демонстрационный ответ — подключение корпоративной базы знаний можно добавить на следующем этапе.</p></div>}<form className="ask-row" onSubmit={e => { e.preventDefault(); if (aiQuestion.trim()) setAiAsked(true); }}><input value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="Напишите вопрос" /><button className="primary-btn">Отправить <span>→</span></button></form><small className="muted">Ответы помощника в прототипе демонстрационные.</small></section>}
      {safePage === 'map' && <MapSection language={language} employees={visibleEmployees(session)} />}
      {safePage === 'mentor' && <Mentor language={language} actor={actor} activeRole={session.role} learningState={learningState} />}
      {safePage === 'diary' && <PersonalDiary key={actor.id + session.role} actorId={actor.id} activeRole={session.role} language={language}
        canOpenTraining={id => { const index = trainingModules.findIndex(module => module.id === id); return index === 0 || (index > 0 && completed.includes(index - 1)); }}
        onOpenTraining={id => { const index = trainingModules.findIndex(module => module.id === id); if (index === 0 || (index > 0 && completed.includes(index - 1))) { setPage('module', index); } }} />}
      {safePage === 'store' && <StorePlus points={points} onNotify={notify} product={product} setProduct={setProduct} cart={cart} setCart={setCart} language={language} />}
      {safePage === 'profile' && <Profile done={doneCount} points={points} language={language} actor={actor} activeRole={session.role} />}
    </main>
    {toast && <div className="toast">✓ &nbsp;{toast}</div>}
    <DemirMindAssistant key={actorId} language={language} />
  </div></Localized>;
}

function Home({ done, total, points, onNavigate, language, actor }) {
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
    <section className="hero"><div className="hero-pattern" /><div className="hero-copy"><span className="hero-label">ТВОЙ ПУТЬ РАЗВИТИЯ</span><h2>Добро пожаловать,<br />{t(actor.firstName, language)}</h2><p>Растём вместе с DemirBank</p><button className="hero-btn" onClick={() => onNavigate('courses')}>Продолжить обучение <span>→</span></button></div><div className="hero-art"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-card"><span>✦</span><b>Знания<br />открывают<br />возможности</b></div></div></section>
    <section className="stats-grid home-stats-grid"><article className="stat-card"><div className="stat-top"><span>Следующий тренинг</span><span className="stat-icon">▦</span></div><strong className="stat-date">15 <small>декабря</small></strong><p>Клиентский сервис</p><button className="text-link" onClick={() => onNavigate('calendar')}>Открыть календарь <span>→</span></button></article><article className="stat-card bonus-card"><div className="stat-top"><span>Мои бонусы</span><span className="stat-icon">✦</span></div><strong>{points}</strong><p>Бонусных баллов</p><button className="text-link" onClick={() => onNavigate('store')}>Перейти в DemirStore <span>→</span></button></article></section>
    <section className="bottom-grid"><article className="panel next-card"><div><span className="eyebrow">НА ЭТОЙ НЕДЕЛЕ</span><h3>Продолжайте в своём темпе</h3><p className="muted">Небольшие шаги каждый день — большой результат.</p></div><button className="circle-arrow" onClick={() => onNavigate('plan')}>↗</button></article><article className="panel tip-card"><span className="tip-mark">“</span><div><span className="eyebrow">СОВЕТ ДНЯ</span><p>Лучший сервис начинается с умения внимательно слушать.</p></div></article></section>
  </div></Localized>;
}
function Plan({ completed, onGo, language }) { return <Localized language={language}><section className="panel"><div className="section-head"><div><span className="eyebrow">ДЕКАБРЬ 2026</span><h2>Ваш план обучения</h2></div><span className="pill">{completed.length} / 4 {t('пройдено', language)}</span></div><p className="muted panel-intro">Темы засчитываются после прохождения стоп-теста.</p><div className="plan-list">{courses.map((c, i) => <article className="plan-row" key={c.title}><div className={`plan-index ${completed.includes(i) ? 'done' : ''}`}>{completed.includes(i) ? '✓' : `0${i + 1}`}</div><div className="plan-info"><b>{c.title}</b><span>{t(c.date, language)} · {t('15 минут', language)}</span></div><span className={`status ${completed.includes(i) ? 'complete' : ''}`}>{completed.includes(i) ? 'Пройдено' : 'В плане'}</span><button className={completed.includes(i) ? 'outline-btn' : 'primary-btn'} onClick={onGo}>{completed.includes(i) ? 'Повторить' : 'К модулю'} <span>→</span></button></article>)}</div></section></Localized> }
function Courses({ completed, expanded, setExpanded, onFinish }) { return <div className="content-stack"><section className="panel"><div className="section-head"><div><span className="eyebrow">ОБУЧЕНИЕ · 4 МОДУЛЯ</span><h2>Тренинги и тесты</h2></div><span className="pill">{completed.length} / 4 завершено</span></div><p className="muted panel-intro">Модули открываются по порядку. Изучите материал и ответьте на вопрос.</p><div className="module-list">{courses.map((c, i) => { const locked = i > 0 && !completed.includes(i - 1); const isDone = completed.includes(i); return <article className={`module-card ${expanded === i ? 'open' : ''}`} key={c.title}><button className="module-heading" onClick={() => !locked && setExpanded(expanded === i ? -1 : i)}><span className={`module-number ${isDone ? 'done' : ''}`}>{isDone ? '✓' : locked ? '⌑' : `0${i + 1}`}</span><span className="module-title"><b>{c.title}</b><small>{c.date} · 15 минут</small></span><span className={`status ${isDone ? 'complete' : ''}`}>{isDone ? 'Пройдено' : locked ? 'Закрыто' : 'Доступно'}</span><span className="chevron">{expanded === i ? '−' : '+'}</span></button>{expanded === i && !locked && <div className="module-body"><div className="lesson-box"><span className="eyebrow">КРАТКИЙ МАТЕРИАЛ</span><p>{c.lesson}</p></div><h4>Стоп-тест</h4><p>{c.question}</p><div className="answer-row">{c.answers.map((a, j) => <button className="answer-btn" key={a} onClick={() => j === c.correct ? onFinish(i) : window.alert('Попробуйте ещё раз — изучите материал и выберите другой ответ.')}>{a}<span>→</span></button>)}</div>{isDone && <div className="success-note">✓ Тема засчитана — бонусы начислены</div>}</div>}</article> })}</div></section><section className="tracker"><span>Трекер обучения</span><b>{completed.length} из 4 тем</b><div className="progress"><i style={{ width: `${completed.length * 25}%` }} /></div></section></div> }
function Calendar({ day, setDay, language }) { const starts = (new Date(2026, 11, 1).getDay() + 6) % 7; const events = { 8: 'Тренинг: Deposit Expert · DemirBank', 15: 'Тренинг: клиентский сервис', 22: 'Тест: информационная безопасность', 29: 'Тренинг: работа в CRM' }; return <Localized language={language}><section className="panel"><div className="section-head"><div><span className="eyebrow">ВАШЕ РАСПИСАНИЕ</span><h2>Декабрь 2026</h2></div><span className="pill">4 события</span></div><div className="calendar-grid">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => <b key={x}>{x}</b>)}{Array.from({ length: starts }, (_, i) => <span key={`blank${i}`} />)}{Array.from({ length: 31 }, (_, i) => i + 1).map(n => <button key={n} className={`${day === n ? 'selected' : ''} ${events[n] ? 'has-event' : ''}`} onClick={() => setDay(n)}>{n}{events[n] && <i />}</button>)}</div><div className="event-detail"><span className="event-dot" /><div><small>15:00 · ДЕКАБРЬ {day}</small><b>{events[day] || 'Свободный день'}</b><span>{events[day] ? 'Онлайн · 45 минут' : 'На этот день событий нет.'}</span></div></div></section></Localized> }
function Map({ onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">КОЛЛЕГИ РЯДОМ</span><h2>Карта команды</h2></div><span className="pill">Бишкек</span></div><div className="map-layout"><div className="map-visual"><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-river" /><span className="map-pin pin-a">Бишкек</span><span className="map-pin pin-b">Ош</span><span className="map-pin pin-c">Каракол</span><span className="map-label">КЫРГЫЗСТАН</span></div><div className="team-list"><h3>К кому обратиться</h3>{[['МК', 'Мадина К.', 'Наставник · Отдел продаж'], ['АБ', 'Арсен Б.', 'Руководитель · Обучение'], ['ЭТ', 'Эльмира Т.', 'Специалист · Клиентский сервис']].map(([a, n, r]) => <div className="team-person" key={n}><span className="avatar">{a}</span><div><b>{n}</b><small>{r}</small></div><button onClick={() => onNotify(`Запрос на связь с ${n} отправлен`)}>Написать</button></div>)}</div></div></section> }
function Mentor({ language, actor, activeRole, learningState }) {
  const mentor = actor;
  const mentees = activeRole === ROLE.MENTOR ? findAssignedMentees(employeeRecords, mentor.id) : [];
  const assignedMentor = findAssignedMentor(employeeRecords, actor.id);
  const [activeMentee, setActiveMentee] = useState(null);

  if (activeRole === ROLE.MENTEE && !assignedMentor) return <Localized language={language}><section className="panel"><h2>Наставничество</h2><p className="muted">У вас пока нет назначенного наставника.</p></section></Localized>;
  if (activeRole === ROLE.MENTEE && assignedMentor) return <Localized language={language}><section className="panel mentorship-dashboard">
    <div className="section-head"><div><span className="eyebrow">ПОДДЕРЖКА И РАЗВИТИЕ</span><h2>Наставничество</h2></div></div>
    <div className="mentor-summary-card"><ProfileAvatar person={assignedMentor} large language={language} /><div className="mentor-summary-copy"><span className="eyebrow">ВАШ НАСТАВНИК</span><h3>{assignedMentor.firstName} {assignedMentor.lastName}</h3><b>{assignedMentor.position}</b><span>{assignedMentor.branch || 'Филиал не указан'}</span></div></div>
  </section></Localized>;

  return <Localized language={language}><section className="panel mentorship-dashboard">
    <div className="section-head"><div><span className="eyebrow">ПОДДЕРЖКА И РАЗВИТИЕ</span><h2>Наставничество</h2></div><span className="pill">Личный кабинет</span></div>
    <p className="muted panel-intro">Ваши подопечные и их прогресс обучения.</p>
    <div className="mentorship-demo-notice"><b>Демо-данные</b><span>Сотрудники, оценки и время обучения приведены для примера и не отражают реальную активность.</span></div>
    <section className="mentor-mentee-group" key={mentor.id}>
      <div className="mentor-summary-card"><ProfileAvatar person={mentor} large language={language} /><div className="mentor-summary-copy"><span className="eyebrow">НАСТАВНИК · ВАШ ПРОФИЛЬ</span><h3>{mentor.firstName} {mentor.lastName}</h3><b>{mentor.position}</b><span>{mentor.branch || 'Филиал не указан'}</span></div><div className="mentee-count"><strong>{mentees.length}</strong><small>назначенных подопечных</small></div></div>
      <div className="mentee-section-heading"><div><h3>Ваши подопечные</h3><span>Нажмите на карточку, чтобы увидеть прогресс по всем модулям</span></div><span className="pill">Подопечных: {mentees.length}</span></div>
      <div className="mentee-card-grid">{mentees.map((person) => <MenteeCard key={person.id} person={person} language={language} learningState={learningState} onOpen={() => setActiveMentee(person)} />)}</div>
    </section>
    {activeMentee && <MenteeProgressProfile person={activeMentee} language={language} learningState={learningState} onClose={() => setActiveMentee(null)} />}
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

function MenteeCard({ person, language, learningState, onOpen }) {
  const { completed, total, remaining, percent } = getLearningSummary(person, learningState);
  return <Localized language={language}><button type="button" className="mentee-card" onClick={onOpen}>
    <span className="mentee-card-top"><ProfileAvatar person={person} language={language} /><i>Демо-профиль</i></span>
    <b className="mentee-card-name">{person.firstName} {person.lastName}</b>
    <span className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></span>
    <span className="mentee-position">{person.position}</span>
    <span className="mentee-branch">{person.branch}</span>
    <span className="mentee-progress-heading"><b>{t('Прогресс обучения', language)}</b><strong>{percent}%</strong></span>
    <span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span>
    <span className="mentee-completion">{t('Завершённые модули', language)}: {completed} / {total}</span>
    <span className="mentee-completion">{t('Осталось модулей', language)}: {remaining}</span>
    <span className="mentee-open-link">Подробнее о прогрессе <b>↗</b></span>
  </button></Localized>;
}

function MenteeProgressProfile({ person, language, learningState, onClose }) {
  const { modules, completed, total, remaining, percent } = getLearningSummary(person, learningState);
  const statusLabels = { passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' };
  return <Localized language={language}><div className="employee-modal-backdrop" onClick={onClose} role="presentation">
    <section className="employee-profile-modal mentee-progress-modal" role="dialog" aria-modal="true" aria-labelledby="mentee-profile-name" onClick={(event) => event.stopPropagation()}>
      <button className="employee-modal-close" onClick={onClose} aria-label="Закрыть профиль">×</button>
      <div className="mentee-profile-heading"><ProfileAvatar person={person} large language={language} /><div><span className="employee-placeholder-tag">Демо-данные · прогресс условный</span><h3 id="mentee-profile-name">{person.firstName} {person.lastName}</h3><div className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></div><b>{person.position}</b><span>{person.branch} · {person.region}</span></div></div>
      <div className="mentee-profile-summary"><div><small>Общий прогресс</small><strong>{percent}%</strong></div><div><small>Завершённые модули</small><strong>{completed} / {total}</strong></div><div><small>Осталось модулей</small><strong>{remaining}</strong></div><span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span></div>
      <div className="mentee-module-list"><h4>Прогресс по учебным модулям</h4>{modules.map((module) => <article className={`mentee-module-row ${module.status}`} key={module.id}>
        <b className="mentee-module-title">{module.title}</b>
        <span className="mentee-module-status"><span>{t(statusLabels[module.status], language)}</span>{module.score !== null && <strong>{module.score}%</strong>}</span>
        <span className="mentee-module-time"><small>Время:</small><b>{module.timeMinutes === null ? (module.status === 'not-started' ? 'не начато' : '—') : <ModuleDuration minutes={module.timeMinutes} language={language} />}</b></span>
      </article>)}</div>
    </section>
  </div></Localized>;
}

function ModuleDuration({ minutes, language }) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return <>{hours > 0 && <>{hours} {t('ч', language)} </>}{remainder > 0 && <>{remainder} {t('мин', language)}</>}{minutes === 0 && `0 ${t('мин', language)}`}</>;
}
function Store({ points, onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">НАГРАДЫ ЗА РАЗВИТИЕ</span><h2>DemirStore</h2></div><span className="pill">✦ {points} бонусов</span></div><p className="muted panel-intro">Обменивайте бонусы за обучение на подарки.</p><div className="product-grid">{[['Кофе-брейк', '150', '☕'], ['Фирменный блокнот', '250', '✎'], ['День без дресс-кода', '500', '✦']].map(([n, p, i]) => <article className="product-card" key={n}><div className="product-art">{i}</div><b>{n}</b><span>{p} бонусов</span><button className="outline-btn" onClick={() => onNotify(points >= Number(p) ? 'Награда добавлена в демо-корзину' : 'Пока недостаточно бонусов')}>Выбрать <span>→</span></button></article>)}</div></section> }
function Profile({ done, points, language, actor: currentEmployee, activeRole }) {
  const statusLabels = { mentor: 'Наставник', mentee: 'Подопечный', 'not-assigned': 'Не назначен' };
  const roleLabels = { employee: 'Сотрудник', hr_admin: 'Администратор отдела кадров' };
  const fullName = [currentEmployee.firstName, currentEmployee.lastName].filter(Boolean).map(part => t(part, language)).join(' ');
  const mentor = findAssignedMentor(employeeRecords, currentEmployee.id);
  return <Localized language={language}><section className="panel profile-panel"><div className="profile-cover" /><div className="profile-card"><span className="avatar huge">{t(currentEmployee.firstName, language)?.[0] || '?'}</span><span className="eyebrow">ВАШ ПРОФИЛЬ</span><h2>{fullName}</h2><p className="muted">Демонстрационная учётная запись</p><div className="profile-facts">
    <div><small>Имя</small><b>{currentEmployee.firstName || 'Не указано'}</b></div>
    <div><small>Фамилия</small><b>{currentEmployee.lastName || 'Не указана'}</b></div>
    <div><small>Должность</small><b>{currentEmployee.position}</b></div>
    <div><small>Филиал</small><b>{currentEmployee.branch || 'Не указан'}</b></div>
    <div><small>Регион</small><b>{currentEmployee.region || 'Не указан'}</b></div>
    <div><small>Отдел</small><b>{currentEmployee.department || 'Не указано'}</b></div>
    <div><small>Системная роль</small><b className="profile-role">{workspaceForRole(activeRole)?.label || roleLabels[currentEmployee.systemRole]}</b></div>
    <div><small>Статус наставничества</small><b className={`profile-status ${currentEmployee.mentorshipStatus}`}>{statusLabels[currentEmployee.mentorshipStatus] || currentEmployee.mentorshipStatus}</b></div>
  </div>{mentor && <div className="assigned-mentor"><span className="eyebrow">ВАШ НАСТАВНИК</span><b>{mentor.firstName} {mentor.lastName}</b><span>{mentor.position} · {mentor.branch || 'Филиал не указан'}</span></div>}
    <div className="profile-stats"><div><b>{done} / 4</b><small>тем пройдено</small></div><div><b>{points}</b><small>бонусов</small></div></div></div></section></Localized>;
}

createRoot(document.getElementById('root')).render(<App />);
