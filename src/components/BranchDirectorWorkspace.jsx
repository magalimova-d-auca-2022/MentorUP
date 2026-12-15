import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { directorWorkspace, directorEmployees } from '../data/branchDirectorWorkspace.js';
import { availableMentors, eligiblePlans, saveMentorAssignment, assignmentHistory } from '../data/mentorshipAssignments.js';
import { employeeForId } from '../data/workspaces.js';
import { bankDate, formatBankDate, onboardingPrograms, programForEmployee } from '../data/menteeWorkspace.js';
import { branchLabel } from '../data/bankLocations.js';
import { WelcomeBanner } from './WelcomeBanner.jsx';

const fullName = (p, lang) => p ? [p.firstName, p.lastName].filter(Boolean).map(v => t(v, lang)).join(' ') : '—';
const statusLabels = { mentor: 'Наставник', mentee: 'Подопечный', 'not-assigned': 'Ожидает назначения' };
function Metric({ label, value }) {
  return <article className="panel director-metric"><span className="muted">{label}</span><strong>{value}</strong></article>;
}
function History({ events, language }) {
  const tr = v => t(v, language);
  return <section className="panel diary-stack"><h3>{tr('История назначений')}</h3>
    {events.length ? events.map(e => <article className="quality-row" key={e.id}>
      <b>{fullName(employeeForId(e.menteeId), language)}</b>
      <span>{fullName(employeeForId(e.previousMentorId), language)} → {fullName(employeeForId(e.mentorId), language)}</span>
      <small>{formatBankDate(e.date, language, true)} · {fullName(employeeForId(e.actorId), language)}</small>
      {e.reason && <p>{e.reason}</p>}
    </article>) : <p className="muted">{tr('Назначений пока нет.')}</p>}</section>;
}
export function DirectorDashboard({ session, actor, language, learningState, onNavigate }) {
  const tr = v => t(v, language);
  const model = directorWorkspace(session, learningState, localStorage);
  if (!model) return null;
  return <div className="content-stack"><WelcomeBanner name={t(actor.firstName, language)} language={language} label="Поддержка и развитие"
    description="Организация наставничества в вашем филиале." actionLabel="Назначить наставника" onAction={() => onNavigate('director-assignment')} />
    <section className="panel diary-stack"><div className="section-head"><div><span className="eyebrow">{tr('Филиал')}</span><h2>{branchLabel(actor.branch, language)}</h2></div></div>
      <div className="director-metrics">
        {[
          ['Новые сотрудники', model.notifications.length], ['Ожидают назначения', model.awaiting.length],
          ['Активные наставники', model.mentors.length], ['Активные подопечные', model.active],
          ['Доступные наставники', model.available.length], ['Завершённые программы', model.completed],
          ['Средний прогресс', model.average + '%']
        ].map(([label, value]) => <Metric key={label} label={tr(label)} value={value} />)}
      </div>
      <div className="progress" role="progressbar" aria-label={tr('Прогресс обучения')} aria-valuenow={model.average} aria-valuemin="0" aria-valuemax="100"><i style={{ width: model.average + '%' }} /></div>
      <button className="primary-btn" onClick={() => onNavigate('director-assignment')}>{tr('Назначить наставника')} →</button>
    </section>
    <div className="director-columns"><section className="panel diary-stack"><h3>{tr('Нагрузка наставников')}</h3>
      {model.mentors.map(p => <article key={p.id} className="quality-row"><b>{fullName(p, language)}</b><span>{p.count}/2</span></article>)}
      {!model.mentors.length && <p className="muted">{tr('Наставников пока нет.')}</p>}
    </section><section className="panel diary-stack"><h3>{tr('Новые сотрудники из Fabrica')}</h3>
      <p className="muted">{tr('Демонстрационная синхронизация')}</p>
      {model.notifications.map(n => <article className="quality-row" key={n.employeeId}><b>{fullName(employeeForId(n.employeeId), language)}</b><small>{formatBankDate(n.date, language)}</small></article>)}
      {!model.notifications.length && <p className="muted">{tr('Новых сотрудников нет.')}</p>}
      <button className="text-link" onClick={() => onNavigate('employees')}>{tr('Сотрудники')} →</button>
    </section></div>
    <History events={model.history.slice(0, 5)} language={language} />
  </div>;
}
export function DirectorEmployees({ session, language }) {
  const tr = v => t(v, language);
  const [query, setQuery] = useState('');
  const people = directorEmployees(session).filter(p => [fullName(p, language), p.position, tr(p.position), p.department, tr(p.department)]
    .join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <section className="panel diary-stack"><h2>{tr('Сотрудники')}</h2>
    <label className="diary-field">{tr('Поиск сотрудников')}<input value={query} onChange={e => setQuery(e.target.value)} /></label>
    {people.map(p => <article className="quality-row" key={p.id}><b>{fullName(p, language)}</b>
      <span>{tr(p.position)} · {tr(p.department)}</span><small>{branchLabel(p.branch, language)} · {tr('Дата начала работы')}: {formatBankDate(p.employmentStartDate, language)}</small>
      <span className="pill">{tr(statusLabels[p.mentorshipStatus] || 'Ожидает назначения')}</span></article>)}
    {!people.length && <p className="muted">{tr('Ничего не найдено.')}</p>}
  </section>;
}
export function DirectorMentorship({ session, language, learningState, onNavigate }) {
  const tr = v => t(v, language);
  const model = directorWorkspace(session, learningState, localStorage);
  if (!model) return null;
  return <div className="content-stack"><section className="panel diary-stack"><h2>{tr('Наставничество')}</h2>
    {model.relationships.map(r => <article className="quality-row" key={r.person.id}>
      <b>{fullName(r.person, language)}</b><span>{tr('Наставник')}: {fullName(r.mentor, language)}</span>
      <small>{tr('Период адаптации')}: {formatBankDate(r.start, language)} — {formatBankDate(r.end, language)}</small>
      <span>{tr('Прогресс обучения')}: {r.percent}% · {r.completed}/{r.total}</span>
      <div className="progress" role="progressbar" aria-label={tr('Прогресс обучения')} aria-valuenow={r.percent} aria-valuemin="0" aria-valuemax="100"><i style={{ width: r.percent + '%' }} /></div>
    </article>)}
    {!model.relationships.length && <p className="muted">{tr('Назначений пока нет.')}</p>}
    <button className="outline-btn" onClick={() => onNavigate('director-assignment')}>{tr('Назначение наставников')}</button>
  </section><History events={model.history} language={language} /></div>;
}
export function DirectorAssignment({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const people = directorEmployees(session).filter(p => p.mentorshipStatus !== 'mentor');
  const [personId, setPersonId] = useState(''), [mentorId, setMentorId] = useState('');
  const [startDate, setStartDate] = useState(bankDate()), [programId, setProgramId] = useState('general');
  const [reason, setReason] = useState(''), [message, setMessage] = useState('');
  const person = people.find(p => p.id === personId);
  const mentors = person ? availableMentors(session, person.id) : [];
  const reassignment = !!person?.mentorId;
  function submit(e) {
    e.preventDefault();
    const ok = saveMentorAssignment(session, personId, mentorId, localStorage, { startDate, programId, reason });
    setMessage(ok ? 'Назначение сохранено.' : 'Не удалось сохранить назначение.');
    if (ok) { setPersonId(''); setMentorId(''); setReason(''); onChanged(); }
  }
  return <section className="panel diary-stack"><h2>{tr('Назначение наставников')}</h2>
    <p className="muted">{tr('До двух подопечных на наставника в одной точке.')}</p>
    <form className="diary-editor" onSubmit={submit}>
      <label className="diary-field">{tr('Подопечный')}<select required value={personId} onChange={e => {
        const p = people.find(x => x.id === e.target.value); setPersonId(p?.id || ''); setMentorId(''); setReason(''); setMessage('');
        setProgramId(programForEmployee(p));
      }}><option value="">{tr('Выберите сотрудника')}</option>{people.map(p => <option key={p.id} value={p.id}>{fullName(p, language)} · {tr(statusLabels[p.mentorshipStatus])}</option>)}</select></label>
      {person && <><label className="diary-field">{tr('Наставник')}<select required value={mentorId} onChange={e => setMentorId(e.target.value)}>
        <option value="">{tr('Выберите наставника')}</option>{mentors.filter(m => m.person.id !== person.mentorId).map(({person: p, count}) =>
          <option key={p.id} value={p.id}>{fullName(p, language)} · {tr(p.position)} · {tr(p.department)} · {count}/2</option>)}</select></label>
        {!mentors.some(m => m.person.id !== person.mentorId) && <p className="muted">{tr('Нет доступных наставников в этой точке.')}</p>}
        {reassignment ? <label className="diary-field">{tr('Причина переназначения')}<textarea required value={reason} onChange={e => setReason(e.target.value)} /></label> :
          <><label className="diary-field">{tr('Дата начала')}<input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
          <label className="diary-field">{tr('План обучения')}<small className="muted">{tr('Рекомендованный план')}: {tr(onboardingPrograms[programForEmployee(person)].title)}</small><select value={programId} onChange={e => setProgramId(e.target.value)}>
            {eligiblePlans(person).map(id => <option key={id} value={id}>{tr(onboardingPrograms[id].title)}</option>)}</select></label></>}
      </>}
      <button className="primary-btn" disabled={!person || !mentorId || (reassignment && !reason.trim())}>{tr('Сохранить')}</button>
      {message && <p role="status">{tr(message)}</p>}
    </form>
    <History events={assignmentHistory(session, localStorage)} language={language} />
  </section>;
}
