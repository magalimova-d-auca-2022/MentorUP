import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { bankLocations, bankLocation, branchLabel } from '../data/bankLocations.js';
import { employeeRecords, findAssignedMentees } from '../data/employeeDirectory.js';
import { availableMentors, saveMentorAssignment } from '../data/mentorshipAssignments.js';
import { ROLE } from '../data/workspaces.js';

export function MentorAssignmentAdmin({ session, language, onChanged }) {
  const tr = value => t(value, language);
  const [branch, setBranch] = useState('');
  const [menteeId, setMenteeId] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [message, setMessage] = useState('');
  if (session?.role !== ROLE.HR) return null;
  const name = p => [p.firstName, p.lastName].filter(Boolean).map(tr).join(' ');
  const people = employeeRecords.filter(p => p.mentorshipStatus !== 'mentor' && !p.workspaceRole &&
    bankLocation(p.branch) && (!branch || bankLocation(p.branch)?.id === branch));
  const selected = people.find(p => p.id === menteeId);
  const mentors = selected ? availableMentors(session, selected.id) : [];
  const branchMentors = employeeRecords.filter(p => p.mentorshipStatus === 'mentor' && (!branch || bankLocation(p.branch)?.id === branch));
  function submit(event) {
    event.preventDefault();
    const ok = saveMentorAssignment(session, menteeId, mentorId || null, localStorage);
    setMessage(ok ? 'Назначение сохранено.' : 'Не удалось сохранить назначение.');
    if (ok) onChanged();
  }
  return <section className="panel diary-stack">
    <h2>{tr('Назначение наставников')}</h2>
    <p className="muted">{tr('До двух подопечных на наставника в одной точке.')}</p>
    <form className="diary-editor" onSubmit={submit}>
      <label className="diary-field">{tr('Филиал')}<select value={branch} onChange={e => {
        setBranch(e.target.value); setMenteeId(''); setMentorId(''); setMessage('');
      }}><option value="">{tr('Все филиалы')}</option>{bankLocations.map(l =>
        <option key={l.id} value={l.id}>{branchLabel(l.id, language)} · {l.address[language]}</option>)}</select></label>
      <label className="diary-field">{tr('Подопечный')}<select required value={menteeId} onChange={e => {
        const person = people.find(p => p.id === e.target.value);
        setMenteeId(person?.id || ''); setMentorId(person?.mentorId || ''); setMessage('');
      }}><option value="">{tr('Выберите сотрудника')}</option>{people.map(p =>
        <option key={p.id} value={p.id}>{name(p)} · {branchLabel(p.branch, language)}</option>)}</select></label>
      {selected && <label className="diary-field">{tr('Наставник')}<select value={mentorId} onChange={e => { setMentorId(e.target.value); setMessage(''); }}>
        <option value="">{tr('Без наставника')}</option>{mentors.map(({ person, count }) =>
          <option key={person.id} value={person.id}>{name(person)} · {count + (selected.mentorId === person.id ? 1 : 0)}/2</option>)}
      </select></label>}
      {selected && !mentors.length && <p className="muted">{tr('Нет доступных наставников в этой точке.')}</p>}
      <button className="primary-btn" disabled={!selected}>{tr('Сохранить')}</button>
      {message && <p role="status">{tr(message)}</p>}
    </form>
    <h3>{tr('Нагрузка наставников')}</h3>
    {branchMentors.map(p => <article className="quality-row" key={p.id}>
      <b>{name(p)} · {findAssignedMentees(employeeRecords, p.id).length}/2</b>
      <small>{branchLabel(p.branch, language)}</small>
    </article>)}
    {!branchMentors.length && <p className="muted">{tr('Наставники не назначены.')}</p>}
  </section>;
}
