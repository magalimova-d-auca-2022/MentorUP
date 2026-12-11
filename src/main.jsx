import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { Localized } from './i18n.jsx';
import { currentEmployee, employeeRecords, findAssignedMentor, findAssignedMentees } from './data/employeeDirectory.js';
import { MapSection, CourseCatalog, CourseDetail, StorePlus } from './enhancements.jsx';

const sections = [
  ['home', 'Главное меню', '⌂'], ['ai', 'ИИ-помощник', '✦'], ['board', 'Доска вопросов', '▤'],
  ['plan', 'План обучения', '✓'], ['calendar', 'Календарь', '▦'], ['courses', 'Тренинги и тесты', '▣'],
  ['map', 'Карта филиалов и сотрудников', '⌖'], ['mentor', 'Наставничество', '♧']
];
const courses = [
  { title: 'Продукты банка', date: '8 декабря', lesson: 'Прежде чем предложить продукт, узнайте потребность клиента.', question: 'Что сделать сначала?', answers: ['Узнать потребность', 'Оформить карту'], correct: 0 },
  { title: 'Клиентский сервис', date: '15 декабря', lesson: 'Сначала выслушайте клиента и уточните проблему.', question: 'Клиент жалуется. Ваш первый шаг?', answers: ['Спорить', 'Выслушать'], correct: 1 },
  { title: 'Информационная безопасность', date: '22 декабря', lesson: 'Пароли нельзя сообщать никому.', question: 'Коллега просит ваш пароль. Ваши действия?', answers: ['Отказать', 'Сообщить'], correct: 0 },
  { title: 'Комплаенс', date: '29 декабря', lesson: 'Каждое обращение клиента фиксируется в CRM.', question: 'Когда записывать обращение?', answers: ['В конце месяца', 'Сразу'], correct: 1 }
];

function App() {
  const [page, setPage] = useState('home');
  const [language, setLanguage] = useState(() => localStorage.getItem('mentorup-language') === 'en' ? 'en' : 'ru');
  const [completed, setCompleted] = useState([0]);
  const [expanded, setExpanded] = useState(0);
  const [questions, setQuestions] = useState(['Как оформить перевыпуск карты?', 'Где найти материалы по кредитам?']);
  const [draft, setDraft] = useState('');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAsked, setAiAsked] = useState(false);
  const [day, setDay] = useState(10);
  const [toast, setToast] = useState('');
  const [activeCourse, setActiveCourse] = useState(0);
  const [courseProgress, setCourseProgress] = useState({});
  const [product, setProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const doneCount = completed.length;
  const points = 120 + Math.max(0, doneCount - 1) * 50;
  const title = sections.find(([id]) => id === page)?.[1] || 'Главное меню';

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }
  function changeLanguage(nextLanguage) {
    localStorage.setItem('mentorup-language', nextLanguage);
    setLanguage(nextLanguage);
  }
  function finishCourse(index) {
    const next = [...new Set([...completed, index])];
    setCompleted(next);
    notify('Тема пройдена! Бонусы начислены.');
  }

  return <Localized language={language}><div className="app-shell">
    <aside className="sidebar">
      <button className="brand" translate="no" onClick={() => setPage('home')}>Mentor<span>Up</span></button>
      <div className="nav-list">{sections.map(([id, label, icon]) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}><span className="nav-icon">{icon}</span>{label}</button>)}</div>
      <a className="cbs-link" href="#cbs">CBS <span>↗</span></a>
      <div className="sidebar-foot"><span className="avatar small">А</span><div><b>Айдана</b><small>Сотрудник</small></div><span className="online-dot" /></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="title-wrap"><div className="eyebrow">DEMIRBANK · ОБУЧЕНИЕ СОТРУДНИКОВ</div><h1>{title}</h1></div><div className="top-actions"><div className="language-switcher" aria-label="Выбрать язык"><button type="button" aria-pressed={language === 'ru'} className={language === 'ru' ? 'active' : ''} onClick={() => changeLanguage('ru')}>RU</button><button type="button" aria-pressed={language === 'en'} className={language === 'en' ? 'active' : ''} onClick={() => changeLanguage('en')}>EN</button></div><div className="points"><span>✦</span> {points} <small>бонусов</small></div><button className="store-btn" onClick={() => setPage('store')}>DemirStore</button><button className="profile-btn" onClick={() => setPage('profile')}><span className="avatar">А</span><span className="profile-name">Личный кабинет</span></button></div></header>
      {page === 'home' && <Home done={doneCount} points={points} onNavigate={setPage} />}
      {page === 'plan' && <Plan completed={completed} onGo={() => setPage('courses')} />}
      {page === 'courses' && <CourseCatalog completed={completed} onOpen={index => { setActiveCourse(index); setPage('module'); }} />}
      {page === 'module' && <CourseDetail index={activeCourse} completed={completed} progress={courseProgress[activeCourse] || []} setProgress={next => setCourseProgress({ ...courseProgress, [activeCourse]: next })} onBack={() => setPage('courses')} onFinish={() => finishCourse(activeCourse)} />}
      {page === 'calendar' && <Calendar day={day} setDay={setDay} />}
      {page === 'board' && <section className="panel"><div className="section-head"><div><span className="eyebrow">ОБМЕН ОПЫТОМ</span><h2>Вопросы коллегам</h2></div><span className="pill">{questions.length} обсуждения</span></div><p className="muted">Поделитесь вопросом — коллеги помогут найти ответ.</p><form className="ask-row" onSubmit={e => { e.preventDefault(); if (draft.trim()) { setQuestions([draft.trim(), ...questions]); setDraft(''); notify('Вопрос опубликован'); } }}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ваш вопрос коллегам" /><button className="primary-btn">Задать вопрос <span>→</span></button></form><div className="question-list">{questions.map((q, i) => <article className="question-card" key={`${q}-${i}`}><div className="avatar">{i % 2 ? 'Н' : 'А'}</div><div><b>{q}</b><p className="muted">{i ? 'Коллега · сегодня' : 'Айдана · только что'}</p></div><button className="arrow-btn" onClick={() => notify('Обсуждение готовится к открытию')}>→</button></article>)}</div></section>}
      {page === 'ai' && <section className="panel ai-panel"><div className="ai-orb">✦</div><span className="eyebrow">ВАШ ЦИФРОВОЙ ПОМОЩНИК</span><h2>Здравствуйте, Айдана!</h2><p className="muted">Спросите о продуктах банка или о своём плане обучения.</p><div className="suggestions"><button onClick={() => setAiQuestion('Какой у меня план обучения?')}>Мой план обучения</button><button onClick={() => setAiQuestion('Расскажите о продуктах банка')}>Продукты банка</button></div>{aiAsked && <div className="demo-answer"><b>Демо-ответ MentorUp</b><p>Я помогу разобраться. Сейчас это демонстрационный ответ — подключение корпоративной базы знаний можно добавить на следующем этапе.</p></div>}<form className="ask-row" onSubmit={e => { e.preventDefault(); if (aiQuestion.trim()) setAiAsked(true); }}><input value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="Напишите вопрос" /><button className="primary-btn">Отправить <span>→</span></button></form><small className="muted">Ответы помощника в прототипе демонстрационные.</small></section>}
      {page === 'map' && <MapSection />}
      {page === 'mentor' && <Mentor />}
      {page === 'store' && <StorePlus points={points} onNotify={notify} product={product} setProduct={setProduct} cart={cart} setCart={setCart} />}
      {page === 'profile' && <Profile done={doneCount} points={points} />}
    </main>
    {toast && <div className="toast">✓ &nbsp;{toast}</div>}
  </div></Localized>;
}

function Home({ done, points, onNavigate }) {
  return <div className="content-stack"><section className="hero"><div className="hero-pattern" /><div className="hero-copy"><span className="hero-label">ТВОЙ ПУТЬ РАЗВИТИЯ</span><h2>Добро пожаловать,<br />Айдана</h2><p>Растём вместе с DemirBank</p><button className="hero-btn" onClick={() => onNavigate('courses')}>Продолжить обучение <span>→</span></button></div><div className="hero-art"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-card"><span>✦</span><b>Знания<br />открывают<br />возможности</b></div></div></section><section className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Мой план</span><span className="stat-icon">◷</span></div><strong>{done} <small>из 4 тем</small></strong><div className="progress"><i style={{ width: `${done * 25}%` }} /></div><button className="text-link" onClick={() => onNavigate('plan')}>Посмотреть план <span>→</span></button></article><article className="stat-card"><div className="stat-top"><span>Следующий тренинг</span><span className="stat-icon">▦</span></div><strong className="stat-date">15 <small>декабря</small></strong><p>Клиентский сервис</p><button className="text-link" onClick={() => onNavigate('calendar')}>Открыть календарь <span>→</span></button></article><article className="stat-card bonus-card"><div className="stat-top"><span>Мои бонусы</span><span className="stat-icon">✦</span></div><strong>{points}</strong><p>Бонусных баллов</p><button className="text-link" onClick={() => onNavigate('store')}>Перейти в DemirStore <span>→</span></button></article></section><section className="bottom-grid"><article className="panel next-card"><div><span className="eyebrow">НА ЭТОЙ НЕДЕЛЕ</span><h3>Продолжайте в своём темпе</h3><p className="muted">Небольшие шаги каждый день — большой результат.</p></div><button className="circle-arrow" onClick={() => onNavigate('plan')}>↗</button></article><article className="panel tip-card"><span className="tip-mark">“</span><div><span className="eyebrow">СОВЕТ ДНЯ</span><p>Лучший сервис начинается с умения внимательно слушать.</p></div></article></section></div>
}
function Plan({ completed, onGo }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">ДЕКАБРЬ 2026</span><h2>Ваш план обучения</h2></div><span className="pill">{completed.length} / 4 пройдено</span></div><p className="muted panel-intro">Темы засчитываются после прохождения стоп-теста.</p><div className="plan-list">{courses.map((c, i) => <article className="plan-row" key={c.title}><div className={`plan-index ${completed.includes(i) ? 'done' : ''}`}>{completed.includes(i) ? '✓' : `0${i + 1}`}</div><div className="plan-info"><b>{c.title}</b><span>{c.date} · 15 минут</span></div><span className={`status ${completed.includes(i) ? 'complete' : ''}`}>{completed.includes(i) ? 'Пройдено' : 'В плане'}</span><button className={completed.includes(i) ? 'outline-btn' : 'primary-btn'} onClick={onGo}>{completed.includes(i) ? 'Повторить' : 'К модулю'} <span>→</span></button></article>)}</div></section> }
function Courses({ completed, expanded, setExpanded, onFinish }) { return <div className="content-stack"><section className="panel"><div className="section-head"><div><span className="eyebrow">ОБУЧЕНИЕ · 4 МОДУЛЯ</span><h2>Тренинги и тесты</h2></div><span className="pill">{completed.length} / 4 завершено</span></div><p className="muted panel-intro">Модули открываются по порядку. Изучите материал и ответьте на вопрос.</p><div className="module-list">{courses.map((c, i) => { const locked = i > 0 && !completed.includes(i - 1); const isDone = completed.includes(i); return <article className={`module-card ${expanded === i ? 'open' : ''}`} key={c.title}><button className="module-heading" onClick={() => !locked && setExpanded(expanded === i ? -1 : i)}><span className={`module-number ${isDone ? 'done' : ''}`}>{isDone ? '✓' : locked ? '⌑' : `0${i + 1}`}</span><span className="module-title"><b>{c.title}</b><small>{c.date} · 15 минут</small></span><span className={`status ${isDone ? 'complete' : ''}`}>{isDone ? 'Пройдено' : locked ? 'Закрыто' : 'Доступно'}</span><span className="chevron">{expanded === i ? '−' : '+'}</span></button>{expanded === i && !locked && <div className="module-body"><div className="lesson-box"><span className="eyebrow">КРАТКИЙ МАТЕРИАЛ</span><p>{c.lesson}</p></div><h4>Стоп-тест</h4><p>{c.question}</p><div className="answer-row">{c.answers.map((a, j) => <button className="answer-btn" key={a} onClick={() => j === c.correct ? onFinish(i) : window.alert('Попробуйте ещё раз — изучите материал и выберите другой ответ.')}>{a}<span>→</span></button>)}</div>{isDone && <div className="success-note">✓ Тема засчитана — бонусы начислены</div>}</div>}</article> })}</div></section><section className="tracker"><span>Трекер обучения</span><b>{completed.length} из 4 тем</b><div className="progress"><i style={{ width: `${completed.length * 25}%` }} /></div></section></div> }
function Calendar({ day, setDay }) { const starts = (new Date(2026, 11, 1).getDay() + 6) % 7; const events = { 8: 'Тренинг: продукты банка', 15: 'Тренинг: клиентский сервис', 22: 'Тест: информационная безопасность', 29: 'Тренинг: работа в CRM' }; return <section className="panel"><div className="section-head"><div><span className="eyebrow">ВАШЕ РАСПИСАНИЕ</span><h2>Декабрь 2026</h2></div><span className="pill">4 события</span></div><div className="calendar-grid">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => <b key={x}>{x}</b>)}{Array.from({ length: starts }, (_, i) => <span key={`blank${i}`} />)}{Array.from({ length: 31 }, (_, i) => i + 1).map(n => <button key={n} className={`${day === n ? 'selected' : ''} ${events[n] ? 'has-event' : ''}`} onClick={() => setDay(n)}>{n}{events[n] && <i />}</button>)}</div><div className="event-detail"><span className="event-dot" /><div><small>15:00 · ДЕКАБРЬ {day}</small><b>{events[day] || 'Свободный день'}</b><span>{events[day] ? 'Онлайн · 45 минут' : 'На этот день событий нет.'}</span></div></div></section> }
function Map({ onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">КОЛЛЕГИ РЯДОМ</span><h2>Карта команды</h2></div><span className="pill">Бишкек</span></div><div className="map-layout"><div className="map-visual"><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-river" /><span className="map-pin pin-a">Бишкек</span><span className="map-pin pin-b">Ош</span><span className="map-pin pin-c">Каракол</span><span className="map-label">КЫРГЫЗСТАН</span></div><div className="team-list"><h3>К кому обратиться</h3>{[['МК', 'Мадина К.', 'Наставник · Отдел продаж'], ['АБ', 'Арсен Б.', 'Руководитель · Обучение'], ['ЭТ', 'Эльмира Т.', 'Специалист · Клиентский сервис']].map(([a, n, r]) => <div className="team-person" key={n}><span className="avatar">{a}</span><div><b>{n}</b><small>{r}</small></div><button onClick={() => onNotify(`Запрос на связь с ${n} отправлен`)}>Написать</button></div>)}</div></div></section> }
function Mentor() {
  const mentor = currentEmployee;
  const mentees = findAssignedMentees(employeeRecords, mentor.id);
  const [activeMentee, setActiveMentee] = useState(null);

  return <section className="panel mentorship-dashboard">
    <div className="section-head"><div><span className="eyebrow">ПОДДЕРЖКА И РАЗВИТИЕ</span><h2>Наставничество</h2></div><span className="pill">Личный кабинет</span></div>
    <p className="muted panel-intro">Ваши подопечные и их прогресс обучения.</p>
    <div className="mentorship-demo-notice"><b>Демо-данные</b><span>Сотрудники, оценки и время обучения приведены для примера и не отражают реальную активность.</span></div>
    <section className="mentor-mentee-group" key={mentor.id}>
      <div className="mentor-summary-card"><ProfileAvatar person={mentor} large /><div className="mentor-summary-copy"><span className="eyebrow">НАСТАВНИК · ВАШ ПРОФИЛЬ</span><h3>{mentor.firstName} {mentor.lastName}</h3><b>{mentor.position}</b><span>{mentor.branch || 'Филиал не указан'}</span></div><div className="mentee-count"><strong>{mentees.length}</strong><small>назначенных подопечных</small></div></div>
      <div className="mentee-section-heading"><div><h3>Ваши подопечные</h3><span>Нажмите на карточку, чтобы увидеть прогресс по всем модулям</span></div><span className="pill">Подопечных: {mentees.length}</span></div>
      <div className="mentee-card-grid">{mentees.map((person) => <MenteeCard key={person.id} person={person} onOpen={() => setActiveMentee(person)} />)}</div>
    </section>
    {activeMentee && <MenteeProgressProfile person={activeMentee} onClose={() => setActiveMentee(null)} />}
  </section>;
}

function ProfileAvatar({ person, large = false }) {
  const initials = `${person.firstName?.[0] || ''}${person.lastName?.[0] || ''}`;
  return <span className={`mentee-avatar ${large ? 'large' : ''}`}>{person.avatar ? <img src={person.avatar} alt="" /> : initials}</span>;
}

function getLearningSummary(person) {
  const modules = person.learningProgress || [];
  const completed = modules.filter((item) => item.status === 'passed').length;
  return { modules, completed, total: modules.length, percent: modules.length ? Math.round(completed / modules.length * 100) : 0 };
}

function MenteeCard({ person, onOpen }) {
  const { completed, total, percent } = getLearningSummary(person);
  return <button type="button" className="mentee-card" onClick={onOpen}>
    <span className="mentee-card-top"><ProfileAvatar person={person} /><i>Демо-профиль</i></span>
    <b className="mentee-card-name">{person.firstName} {person.lastName}</b>
    <span className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></span>
    <span className="mentee-position">{person.position}</span>
    <span className="mentee-branch">{person.branch}</span>
    <span className="mentee-progress-heading"><b>Прогресс обучения</b><strong>{percent}%</strong></span>
    <span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span>
    <span className="mentee-completion">Завершено модулей: {completed} из {total}</span>
    <span className="mentee-open-link">Подробнее о прогрессе <b>↗</b></span>
  </button>;
}

function MenteeProgressProfile({ person, onClose }) {
  const { modules, completed, total, percent } = getLearningSummary(person);
  const statusLabels = { passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' };
  return <div className="employee-modal-backdrop" onClick={onClose} role="presentation">
    <section className="employee-profile-modal mentee-progress-modal" role="dialog" aria-modal="true" aria-labelledby="mentee-profile-name" onClick={(event) => event.stopPropagation()}>
      <button className="employee-modal-close" onClick={onClose} aria-label="Закрыть профиль">×</button>
      <div className="mentee-profile-heading"><ProfileAvatar person={person} large /><div><span className="employee-placeholder-tag">Демо-данные · прогресс условный</span><h3 id="mentee-profile-name">{person.firstName} {person.lastName}</h3><div className="mentee-name-parts"><span>Имя: {person.firstName}</span><span>Фамилия: {person.lastName}</span></div><b>{person.position}</b><span>{person.branch} · {person.region}</span></div></div>
      <div className="mentee-profile-summary"><div><small>Прогресс</small><strong>{percent}%</strong></div><div><small>Завершено модулей</small><strong>{completed} / {total}</strong></div><span className="mentee-progress-bar"><i style={{ width: `${percent}%` }} /></span></div>
      <div className="mentee-module-list"><h4>Прогресс по учебным модулям</h4>{modules.map((module) => <article className={`mentee-module-row ${module.status}`} key={module.id}>
        <b className="mentee-module-title">{module.title}</b>
        <span className="mentee-module-status"><span>{statusLabels[module.status]}</span>{module.score !== null && <strong>{module.score}%</strong>}</span>
        <span className="mentee-module-time"><small>Время:</small><b>{module.timeMinutes === null ? 'не начато' : <ModuleDuration minutes={module.timeMinutes} />}</b></span>
      </article>)}</div>
    </section>
  </div>;
}

function ModuleDuration({ minutes }) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return <>{hours > 0 && <>{hours} ч </>}{remainder > 0 && <>{remainder} мин</>}{minutes === 0 && '0 мин'}</>;
}
function Store({ points, onNotify }) { return <section className="panel"><div className="section-head"><div><span className="eyebrow">НАГРАДЫ ЗА РАЗВИТИЕ</span><h2>DemirStore</h2></div><span className="pill">✦ {points} бонусов</span></div><p className="muted panel-intro">Обменивайте бонусы за обучение на подарки.</p><div className="product-grid">{[['Кофе-брейк', '150', '☕'], ['Фирменный блокнот', '250', '✎'], ['День без дресс-кода', '500', '✦']].map(([n, p, i]) => <article className="product-card" key={n}><div className="product-art">{i}</div><b>{n}</b><span>{p} бонусов</span><button className="outline-btn" onClick={() => onNotify(points >= Number(p) ? 'Награда добавлена в демо-корзину' : 'Пока недостаточно бонусов')}>Выбрать <span>→</span></button></article>)}</div></section> }
function Profile({ done, points }) {
  const statusLabels = { mentor: 'Наставник', mentee: 'Подопечный', 'not-assigned': 'Не назначен' };
  const roleLabels = { employee: 'Сотрудник', hr_admin: 'HR / Администратор' };
  const fullName = [currentEmployee.firstName, currentEmployee.lastName].filter(Boolean).join(' ');
  const mentor = findAssignedMentor(employeeRecords, currentEmployee.id);
  return <section className="panel profile-panel"><div className="profile-cover" /><div className="profile-card"><span className="avatar huge">{currentEmployee.firstName?.[0] || '?'}</span><span className="eyebrow">ВАШ ПРОФИЛЬ</span><h2>{fullName}</h2><p className="muted">Демонстрационная учётная запись</p><div className="profile-facts">
    <div><small>Имя</small><b>{currentEmployee.firstName || 'Не указано'}</b></div>
    <div><small>Фамилия</small><b>{currentEmployee.lastName || 'Не указана'}</b></div>
    <div><small>Должность</small><b>{currentEmployee.position}</b></div>
    <div><small>Филиал</small><b>{currentEmployee.branch || 'Не указан'}</b></div>
    <div><small>Регион</small><b>{currentEmployee.region || 'Не указан'}</b></div>
    <div><small>Отдел</small><b>{currentEmployee.department || 'Не указано'}</b></div>
    <div><small>Системная роль</small><b className="profile-role">{roleLabels[currentEmployee.systemRole] || currentEmployee.systemRole}</b></div>
    <div><small>Статус наставничества</small><b className={`profile-status ${currentEmployee.mentorshipStatus}`}>{statusLabels[currentEmployee.mentorshipStatus] || currentEmployee.mentorshipStatus}</b></div>
  </div>{mentor && <div className="assigned-mentor"><span className="eyebrow">ВАШ НАСТАВНИК</span><b>{mentor.firstName} {mentor.lastName}</b><span>{mentor.position} · {mentor.branch || 'Филиал не указан'}</span></div>}
    <div className="profile-stats"><div><b>{done} / 4</b><small>тем пройдено</small></div><div><b>{points}</b><small>бонусов</small></div></div></div></section>;
}

createRoot(document.getElementById('root')).render(<App />);
