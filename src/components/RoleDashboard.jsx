import React, { useState } from 'react';
import { ROLE, workspaceForRole, visibleEmployees } from '../data/workspaces.js';
import { trainingModules, learning } from '../data/learningModules.js';
import { effectiveLearningModules } from '../data/learningState.js';
import { depositDetails, depositTranscript } from '../data/depositTraining.js';
import { readReviews, updateReview, workspaceStats, readBranchReview, saveBranchReview } from '../data/roleWork.js';
import { translateText as t } from '../i18n.jsx';
import { WelcomeBanner } from './WelcomeBanner.jsx';
import './role-dashboard.css';

const labels = {
  mentees: 'Назначенные подопечные', completed: 'Завершённые модули', total: 'Учебные модули',
  reviewed: 'Проверенные материалы', employees: 'Сотрудники филиала', drafts: 'Черновики заметок',
};
const shortcutLabels = {
  plan: 'План обучения', courses: 'Тренинги и тесты', mentor: 'Наставничество', diary: 'Личный дневник',
  'quality-review': 'Проверка материалов', 'branch-overview': 'Обзор филиала', 'content-management': 'Управление контентом',
  map: 'Карта филиалов и сотрудников', calendar: 'Календарь',
};
export function RoleDashboard({ session, actor, language, learningState, onNavigate }) {
  const tr = v => t(v, language);
  const stats = workspaceStats(session, learningState, readReviews(localStorage, session));
  const workspace = workspaceForRole(session.role);
  const actorName = [actor.firstName, actor.lastName].filter(Boolean).map(tr).join(' ');
  const primary = workspace.shortcuts[0];
  return <div className="content-stack">
    <WelcomeBanner language={language} name={actorName} label={workspace.name} description={workspace.description}
      actionLabel={shortcutLabels[primary]} onAction={() => onNavigate(primary)} />
    <section className="panel role-dashboard">
    <h2>{tr(workspace.name)}</h2><p className="muted">{tr(workspace.description)}</p>
    {session.role === ROLE.DIRECTOR && <p><b>{tr('Филиал')} · {actor.branch || tr('Не указан')}</b></p>}
    <div className="role-stat-grid">{Object.entries(stats).map(([key, value]) => <article key={key}><strong>{value}</strong><span>{tr(labels[key])}</span></article>)}</div>
    <div className="workspace-shortcuts">{workspace.shortcuts.map(id => <button key={id} className="outline-btn" onClick={() => onNavigate(id)}>
      {tr(shortcutLabels[id])} →</button>)}</div>
  </section></div>;
}

export function RoleActionPage({ session, language, learningState }) {
  const tr = v => t(v, language);
  const [reviews, setReviews] = useState(() => readReviews(localStorage, session));
  const [notes, setNotes] = useState({});
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(null);
  const [branchNote, setBranchNote] = useState(() => readBranchReview(session, localStorage));
  const quality = session.role === ROLE.QUALITY;
  const hr = session.role === ROLE.HR;
  const director = session.role === ROLE.DIRECTOR;
  if (!quality && !hr && !director) return null;
  function save(id, patch) {
    if (!updateReview(session, id, patch, localStorage)) { setMessage('Не удалось сохранить изменения.'); return; }
    setReviews(readReviews(localStorage, session)); setMessage('Изменения сохранены в этом браузере.');
  }
  if (director) return <section className="panel role-dashboard"><h2>{tr('Обзор филиала')}</h2>
    <p className="muted">{tr('Сотрудники доступного филиала')}</p>
    <form className="role-action-list" onSubmit={e => {
      e.preventDefault(); setMessage(saveBranchReview(session, branchNote, localStorage) ? 'Изменения сохранены в этом браузере.' : 'Не удалось сохранить изменения.');
    }}><label>{tr('Заметка об обзоре филиала')}<textarea value={branchNote} maxLength={1000} onChange={e => setBranchNote(e.target.value)} /></label>
      <button className="outline-btn">{tr('Сохранить заметку')}</button></form>
    {message && <p role="status">{tr(message)}</p>}
    <div className="role-action-list">{visibleEmployees(session).map(p => {
      const modules = effectiveLearningModules(p, learningState, trainingModules);
      const done = modules.filter(m => m.status === 'passed').length;
      return <article key={p.id}>
        <b>{[p.firstName, p.lastName].filter(Boolean).map(tr).join(' ')}</b><span>{tr(p.position)} · {p.branch}</span>
        {modules.length > 0 && <><span>{tr('Прогресс обучения')} · {Math.round(done / modules.length * 100)}%</span>
          <div className="progress"><i style={{ width: (done / modules.length * 100) + '%' }} /></div></>}
      </article>;
    })}</div></section>;
  return <section className="panel role-dashboard"><h2>{tr(quality ? 'Проверка материалов' : 'Управление контентом')}</h2>
    {message && <p role="status">{tr(message)}</p>}
    <div className="role-action-list">{trainingModules.map((module, index) => <article key={module.id}>
      <b>{tr(module.title)}</b>
      <button className="outline-btn" onClick={() => setPreview(preview === module.id ? null : module.id)}>
        {tr(preview === module.id ? 'Закрыть просмотр' : 'Просмотреть материал')}</button>
      {preview === module.id && <div className="role-preview">
        <p>{tr(learning[index][1])}</p>
        {index === 0 && <>{depositDetails.map(([title, text]) => <p key={title}><b>{tr(title)}</b><br />{tr(text)}</p>)}
          <h3>{tr('Полный текст видео')}</h3>{depositTranscript.map(item => <p key={item.time}><b>{item.time} · {tr(item.title)}</b><br />{tr(item.text)}</p>)}</>}
      </div>}
      {quality ? <button className="outline-btn" onClick={() => save(module.id, { reviewed: !reviews[module.id]?.reviewed })}>
        {tr(reviews[module.id]?.reviewed ? 'Отменить отметку проверки' : 'Отметить проверенным')}</button> :
        <><label>{tr('Название черновика')}<input value={notes[module.id]?.title ?? reviews[module.id]?.draftTitle ?? ''}
          onChange={e => setNotes(old => ({ ...old, [module.id]: { ...old[module.id], title: e.target.value } }))} /></label>
        <label>{tr('Черновик заметки о контенте')}<textarea value={notes[module.id]?.note ?? reviews[module.id]?.draftNote ?? ''}
          onChange={e => setNotes(old => ({ ...old, [module.id]: { ...old[module.id], note: e.target.value } }))} /></label>
        <button className="outline-btn" onClick={() => save(module.id, {
          draftTitle: notes[module.id]?.title ?? reviews[module.id]?.draftTitle ?? '',
          draftNote: notes[module.id]?.note ?? reviews[module.id]?.draftNote ?? ''
        })}>{tr('Сохранить черновик')}</button></>}
    </article>)}</div></section>;
}
