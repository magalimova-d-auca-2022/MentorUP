import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { ROLE, workspaceForRole, visibleEmployees } from '../data/workspaces.js';
import { personalStatistics } from '../data/statistics.js';
import { feedbackSchedule, mentorFeedbackSchedules, submitFeedback, qualityInbox, reviewFeedback } from '../data/feedback.js';
import { trainingModules, learning } from '../data/learningModules.js';
import * as deposit from '../data/depositTraining.js';
import './account-pages.css';

const nameOf = (person, language) => [person?.firstName, person?.lastName].filter(Boolean).map(v => t(v, language)).join(' ');
export function formatAccountDate(value, language) {
  if (!value || Number.isNaN(new Date(value).getTime())) return t('Дата не указана', language);
  return new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    dateStyle: 'medium', timeZone: 'Asia/Bishkek'
  }).format(new Date(value));
}
export function AccountProfile({ actor, session, language, points, onLanguage, onNavigate }) {
  const tr = v => t(v, language);
  const contact = actor.corporateContact || actor.contactInformation || actor.email;
  const contactText = typeof contact === 'string' ? contact : [contact?.email, contact?.phone].filter(Boolean).join(' · ');
  const fields = [
    ['Полное имя', nameOf(actor, language)], ['Должность', actor.position], ['Отдел', actor.department], ['Филиал', actor.branch],
    ['Регион', actor.region], ['Текущая роль', workspaceForRole(session.role)?.label],
    ['Корпоративный контакт', contactText]
  ];
  return <section className="panel profile-panel account-profile">
    <div className="profile-cover" /><div className="profile-card">
      <span className="avatar huge">{actor.avatar ? <img src={actor.avatar} alt="" /> : nameOf(actor, language).split(' ').map(s => s[0]).join('')}</span>
      <span className="eyebrow">{tr('ВАШ ПРОФИЛЬ')}</span><h2>{nameOf(actor, language)}</h2>
      <h3>{tr('Данные сотрудника')}</h3>
      <div className="profile-facts">{fields.map(([label, value]) => <div key={label}><small>{tr(label)}</small><b>{tr(value || 'Не указано')}</b></div>)}</div>
      <div className="account-preferences"><h3>{tr('Личные настройки')}</h3>
        <label>{tr('Язык интерфейса')}<select value={language} onChange={e => onLanguage(e.target.value)}>
          <option value="ru">Русский</option><option value="en">English</option>
        </select></label></div>
      <div className="profile-stats"><div><b>{points}</b><small>{tr('Личные бонусы')}</small></div>
        <button className="text-link" onClick={() => onNavigate('statistics')}>{tr('Моя статистика')} →</button></div>
    </div>
  </section>;
}

function StatGroup({ title, children }) {
  return <section className="account-stat-group"><h3>{title}</h3>{children}</section>;
}
function Metric({ label, value }) {
  return <article className="account-metric"><span>{label}</span><strong>{value ?? '—'}</strong></article>;
}
function Rows({ items, empty }) {
  return items.length ? <div className="account-rows">{items.map((item, index) => <div key={index}>{item}</div>)}</div> : <p className="muted">{empty}</p>;
}
function missingTranslations(language) {
  const texts = [];
  const visit = value => {
    if (typeof value === 'string') texts.push(value);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  };
  visit(learning); visit(deposit);
  return [...new Set(texts)].filter(value =>
    (/[А-Яа-яЁё]/.test(value) && /[А-Яа-яЁё]/.test(t(value, 'en'))) ||
    (/^[A-Za-z][A-Za-z ,.!?'-]{20,}$/.test(value) && /[A-Za-z]{3}/.test(t(value, 'ru')) && t(value, 'ru') === value)
  );
}
export function AccountStatistics({ session, language, learningState, orders, onNavigate }) {
  const tr = v => t(v, language);
  let stats;
  try { stats = personalStatistics(session, learningState, orders, localStorage); } catch { stats = null; }
  if (!stats) return null;
  const empty = tr('Данные пока отсутствуют.');
  const unavailable = tr('Нет данных в текущей версии.');
  const date = value => formatAccountDate(value, language);
  const name = p => nameOf(p, language);
  const moduleRows = progress => progress.modules.map(m => <span className="account-row-line">
    <b>{tr(m.title)}</b><span>{tr(({ passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' })[m.status])}</span>
  </span>);
  const activityRows = stats.activities?.map(a => <span className="account-row-line"><b>{a.isDemo ? tr(a.topic) : a.topic}</b><span>{date(a.activityDate)}</span></span>) || [];
  const missing = session.role === ROLE.HR ? missingTranslations(language) : [];
  return <div className="panel account-statistics">
    <div className="section-head"><div><span className="eyebrow">{tr('Личный кабинет')}</span><h2>{tr('Моя статистика')}</h2></div></div>
    {session.role === ROLE.MENTEE && <>
      <StatGroup title={tr('Прогресс обучения')}><div className="account-metrics">
        <Metric label={tr('Общий прогресс')} value={stats.learning.percent == null ? null : stats.learning.percent + '%'} />
        <Metric label={tr('Завершённые модули')} value={stats.learning.completed + ' / ' + stats.learning.total} />
      </div><Rows items={moduleRows(stats.learning)} empty={empty} /></StatGroup>
      <StatGroup title={tr('Результаты тестов')}><Rows empty={unavailable} items={Object.entries(stats.results).flatMap(([index, attempts]) =>
        (Array.isArray(attempts) ? attempts : []).map(a => <span className="account-row-line"><b>{tr(trainingModules[index]?.title || '')}</b><span>{a.percent}% · {date(a.date)}</span></span>))} /></StatGroup>
      <StatGroup title={tr('Практические темы')}><Rows items={stats.topics.map(x => tr(x))} empty={empty} /></StatGroup>
    </>}
    {session.role === ROLE.MENTOR && <>
      <StatGroup title={tr('Наставничество')}><div className="account-metrics">
        <Metric label={tr('Активные подопечные')} value={stats.mentees.length} />
        <Metric label={tr('Завершённые назначения')} value={stats.completedAssignments.length} />
      </div><p className="muted">{tr('Назначение считается завершённым после прохождения всех модулей.')}</p>
      <Rows items={stats.mentees.map(p => <span className="account-row-line"><b>{name(p.person)}</b><span>{p.percent == null ? unavailable : p.percent + '%'}</span></span>)} empty={empty} /></StatGroup>
      <StatGroup title={tr('Передача знаний')}><Rows items={stats.activities.filter(a => a.authorRole === 'mentor').map(a =>
        <span className="account-row-line"><b>{a.isDemo ? tr(a.topic) : a.topic}</b><span>{date(a.activityDate)}</span></span>)} empty={empty} /></StatGroup>
      <StatGroup title={tr('История наставничества')}><Rows items={[
        ...stats.completedAssignments.map(a => <span className="account-row-line"><b>{name(a.person)}</b><span>{date(a.date)}</span></span>),
        ...activityRows
      ]} empty={empty} /></StatGroup>
    </>}
    {session.role === ROLE.QUALITY && <>
      <StatGroup title={tr('Наставничество по стране')}><div className="account-metrics">
        <Metric label={tr('Наставники')} value={stats.mentors} /><Metric label={tr('Подопечные')} value={stats.mentees} />
      </div></StatGroup>
      <StatGroup title={tr('Обучение по филиалам')}><Rows empty={empty} items={stats.branches.map(b =>
        <span className="account-row-line"><b>{b.branch}</b><span>{b.percent == null ? '—' : b.percent + '%'} · {b.count}</span></span>)} /></StatGroup>
      <StatGroup title={tr('Обратная связь и контроль')}><div className="account-metrics">
        <Metric label={tr('Получено отзывов')} value={stats.feedbackCount} /><Metric label={tr('Проверено отзывов')} value={stats.feedbackReviewed} />
      </div><h4>{tr('Отчёты мониторинга качества')}</h4><Rows empty={empty} items={stats.reports.map(r => <span className="account-row-line"><b>{tr(r.title)}</b><span>{date(r.date)}</span></span>)} />
      <button className="outline-btn" onClick={() => onNavigate('feedback-inbox')}>{tr('Входящие отзывы ОКК')}</button></StatGroup>
      <StatGroup title={tr('Начисления бонусов')}><Metric label={tr('Начислено за обучение')} value={stats.allocated} /></StatGroup>
    </>}
    {session.role === ROLE.DIRECTOR && <>
      <StatGroup title={tr('Сотрудники филиала')}><div className="account-metrics">
        <Metric label={tr('Сотрудники')} value={stats.people.length} /><Metric label={tr('Активные наставники')} value={stats.mentors} />
        <Metric label={tr('Подопечные')} value={stats.mentees} /><Metric label={tr('Ожидают наставника')} value={stats.awaiting} />
      </div></StatGroup>
      <StatGroup title={tr('Адаптация и обучение филиала')}><p className="muted">{tr('Показан общий прогресс модулей. Отдельный статус адаптации не отслеживается.')}</p><Rows empty={empty} items={stats.people.filter(p => p.total).map(p =>
        <span className="account-row-line"><b>{name(p.person)}</b><span>{p.percent}%</span></span>)} /></StatGroup>
      <StatGroup title={tr('Нагрузка наставников')}><Rows empty={empty} items={stats.workload.map(w =>
        <span className="account-row-line"><b>{name(w.person)}</b><span>{w.count}</span></span>)} /></StatGroup>
    </>}
    {session.role === ROLE.HR && <>
      <StatGroup title={tr('Учебный контент')}><div className="account-metrics">
        <Metric label={tr('Опубликованные модули')} value={stats.published.length} /><Metric label={tr('Черновики курсов')} value={null} />
        <Metric label={tr('Черновики контента')} value={stats.drafts.length} />
        <Metric label={tr('Шаблоны планов обучения')} value={1} /><Metric label={tr('Учебные задания')} value={stats.exercises} /><Metric label={tr('Тесты')} value={stats.tests} />
      </div></StatGroup>
      <StatGroup title={tr('Недавно обновлённые материалы')}><p className="muted">{unavailable}</p></StatGroup>
      <StatGroup title={tr('Недавние изменения черновиков')}><Rows empty={empty} items={stats.updated.map(m =>
        <span className="account-row-line"><b>{tr(m.title)}</b><span>{date(m.date)}</span></span>)} /></StatGroup>
      <StatGroup title={tr('Возможные пропуски переводов')}><p className="muted">{tr('Автоматическая проверка текстов учебных материалов.')}</p>
        <Rows empty={empty} items={missing.map(v => <span>{v}</span>)} /></StatGroup>
    </>}
    <StatGroup title={tr('История бонусов и наград')}><div className="account-metrics"><Metric label={tr('Личный баланс')} value={stats.rewards.balance} /></div>
      <Rows empty={empty} items={stats.rewards.entries.map(entry => <span className="account-row-line">
        <span><b>{tr(entry.label)}</b><small>{date(entry.date)}</small></span><strong>{entry.amount > 0 ? '+' : ''}{entry.amount}</strong>
      </span>)} /></StatGroup>
  </div>;
}

export function FeedbackReminder({ schedule, language, onNavigate }) {
  if (!schedule?.isDue) return null;
  const tr = v => t(v, language);
  return <aside className="feedback-reminder" role="status"><span>✦</span><div><b>{tr('Опрос по наставничеству готов')}</b>
    <small>{tr('Поделитесь обратной связью с отделом контроля качества.')}</small></div>
    <button className="outline-btn" onClick={() => onNavigate('help')}>{tr('Открыть опрос')} →</button></aside>;
}

export function FeedbackPage({ session, language, onSubmitted, onNavigate }) {
  const tr = v => t(v, language);
  const mentorship = [ROLE.MENTOR, ROLE.MENTEE].includes(session.role);
  const [type, setType] = useState(() => feedbackSchedule(session, localStorage)?.isDue ? 'mentorship' : 'platform');
  const assigned = session.role === ROLE.MENTOR ? visibleEmployees(session).filter(p => p.mentorId === session.employeeId) : [];
  const [menteeId, setMenteeId] = useState(() => feedbackSchedule(session, localStorage)?.menteeId || assigned[0]?.id || '');
  const [message, setMessage] = useState('');
  const [ratings, setRatings] = useState({ rating: '', clarity: '', support: '' });
  const [status, setStatus] = useState('');
  const schedule = session.role === ROLE.MENTOR
    ? mentorFeedbackSchedules(session, localStorage).find(item => item.menteeId === menteeId)
    : feedbackSchedule(session, localStorage);
  function submit(e) {
    e.preventDefault();
    if (!submitFeedback(session, { type, message, menteeId, ...ratings }, localStorage)) { setStatus('Проверьте поля или доступность хранилища.'); return; }
    setMessage(''); setRatings({ rating: '', clarity: '', support: '' }); setStatus('Отзыв отправлен в ОКК.'); onSubmitted();
  }
  return <section className="panel account-statistics"><h2>{tr('Помощь и обратная связь')}</h2>
    <p className="muted">{tr('Все отзывы направляются в отдел контроля качества.')}</p>
    <section className="account-stat-group"><h3>{tr('Быстрая помощь')}</h3>
      <p className="muted">{tr('Используйте кнопку ? внизу экрана, чтобы открыть DemirMind.')}</p>
      <div className="workspace-shortcuts">
        <button className="outline-btn" onClick={() => onNavigate('profile')}>{tr('Мой профиль')}</button>
        <button className="outline-btn" onClick={() => onNavigate('statistics')}>{tr('Моя статистика')}</button>
        <button className="outline-btn" onClick={() => onNavigate('store')}>DemirStore</button>
      </div>
    </section>
    {session.role === ROLE.QUALITY && <button className="outline-btn" onClick={() => onNavigate('feedback-inbox')}>{tr('Входящие отзывы ОКК')}</button>}
    {mentorship && schedule && <p className="muted">{tr('Следующий опрос')} · {formatAccountDate(schedule.due, language)}</p>}
    <form className="account-form" onSubmit={submit}>
      <label>{tr('Тип обращения')}<select value={type} onChange={e => { setType(e.target.value); setStatus(''); }}>
        <option value="platform">{tr('Отзыв о платформе')}</option>
        {mentorship && <option value="mentorship">{tr('Опрос по наставничеству')}</option>}
      </select></label>
      {type === 'mentorship' && session.role === ROLE.MENTOR && <label>{tr('Подопечный')}
        <select required value={menteeId} onChange={e => setMenteeId(e.target.value)}>
          {!assigned.length && <option value="">{tr('Нет назначенных подопечных')}</option>}
          {assigned.map(p => <option key={p.id} value={p.id}>{nameOf(p, language)}</option>)}
        </select></label>}
      {type === 'mentorship' && [['rating', 'Оцените полезность наставничества'], ['clarity', 'Оцените ясность объяснений'], ['support', 'Оцените поддержку в работе']].map(([key, label]) =>
        <label key={key}>{tr(label)}<select required value={ratings[key]} onChange={e => setRatings(old => ({ ...old, [key]: e.target.value }))}>
          <option value="">{tr('Выберите оценку')}</option>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}
        </select></label>)}
      <label>{tr(type === 'platform' ? 'Ваш отзыв' : 'Комментарий (необязательно)')}
        <textarea required={type === 'platform'} maxLength={3000} value={message} onChange={e => setMessage(e.target.value)} /></label>
      <p className="muted">{tr('Не указывайте конфиденциальные данные клиентов или сотрудников.')}</p>
      <button className="primary-btn" type="submit">{tr('Отправить отзыв')}</button>
      {status && <p role="status">{tr(status)}</p>}
    </form></section>;
}
export function QualityFeedbackInbox({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const [revision, setRevision] = useState(0);
  const messages = qualityInbox(session, localStorage);
  if (session.role !== ROLE.QUALITY) return null;
  return <section className="panel account-statistics" data-revision={revision}><h2>{tr('Входящие отзывы ОКК')}</h2>
    <Rows empty={tr('Отзывов пока нет.')} items={messages.slice().reverse().map(m => <article className="feedback-entry">
      <b>{tr(m.type === 'platform' ? 'Отзыв о платформе' : 'Опрос по наставничеству')}</b>
      <small>{formatAccountDate(m.date, language)} · {tr(m.reviewed ? 'Проверено' : 'Новый отзыв')}{m.rating ? ' · ' + m.rating + '/5' : ''}</small>
      {m.type === 'mentorship' && <p>{tr('Полезность')}: {m.rating}/5 · {tr('Ясность')}: {m.clarity ?? '—'}/5 · {tr('Поддержка')}: {m.support ?? '—'}/5</p>}
      <p>{m.message}</p>
      {!m.reviewed && <button className="outline-btn" onClick={() => {
        if (reviewFeedback(session, m.id, localStorage)) { setRevision(n => n + 1); onChanged(); }
      }}>{tr('Отметить проверенным')}</button>}
    </article>)} />
  </section>;
}
