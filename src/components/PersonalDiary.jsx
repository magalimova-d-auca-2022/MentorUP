import React, { useEffect, useRef, useState } from 'react';
import { employeeRecords } from '../data/employeeDirectory.js';
import { categories, stages, activityTypes, activityTypeLabels as activityLabels, entryActivityType, requiresPractice, noteCategories, trainingModules, localDate, diaryAssignments, getDiary,
  saveEntry, deleteEntry, saveNote, deleteNote, pinNote, readDraft, writeDraft, isDiaryStorageEvent } from '../data/personalDiary.js';
import { translateText } from '../i18n.jsx';
import './personal-diary.css';

const categoryLabels = {
  products: 'Знание продуктов', practice: 'Практические навыки', systems: 'Банковские системы',
  processes: 'Внутренние процессы', service: 'Обслуживание клиентов', other: 'Другое',
};
const stageLabels = {
  intro: 'Ознакомление с темой', guided: 'Практика с наставником',
  independent: 'Самостоятельная практика', revisit: 'Требуется дополнительная практика',
};
const noteLabels = {
  mentoring: 'Подготовка к наставничеству', materials: 'Материалы для обучения', ideas: 'Идеи', personal: 'Личные заметки',
  learning: 'Заметки по обучению', questions: 'Вопросы', information: 'Полезная информация',
};
const emptyFilters = { search: '', category: '', stage: '', activityType: '', from: '', to: '' };
const emptyEntry = role => ({ activityDate: localDate(), topic: '', description: '', activityType: role === 'mentor' ? 'explained' : 'guided', practiceRequired: false, shareWithQuality: false, category: '', stage: '', notes: '', trainingId: '' });
const emptyNote = () => ({ title: '', content: '', category: '', pinned: false });
const personName = person => [person?.firstName, person?.lastName].filter(Boolean).join(' ');
const localizedName = (person, language) => personName(person).split(' ').map(part => translateText(part, language)).join(' ');
const findPerson = id => employeeRecords.find(p => p.id === id);
function formatDate(value, language) {
  if (!value) return '';
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
function displayContent(value, isDemo, language) {
  return isDemo ? translateText(value, language) : value;
}
function Avatar({ person, language }) {
  const name = personName(person).split(' ').map(part => translateText(part, language)?.[0] || '').join('');
  return <span className="diary-avatar">{person?.avatar ? <img src={person.avatar} alt="" /> : name || '?'}</span>;
}
function ProfileStrip({ assignment, language, tr }) {
  const partner = assignment.role === 'mentor' ? assignment.mentee : assignment.mentor;
  if (!partner) return <p className="muted">{tr('Наставник пока не назначен.')}</p>;
  return <div className="diary-partner">
    <Avatar person={partner} language={language} />
    <div><small>{tr(assignment.role === 'mentor' ? 'Выбранный подопечный' : 'Ваш наставник')}</small>
      <strong>{localizedName(partner, language)}</strong>
      <span>{translateText(partner.position, language)} · {translateText(partner.branch || 'Филиал не указан', language)}</span>
    </div>
  </div>;
}
function SelectField({ label, value, onChange, options, placeholder, tr }) {
  return <label className="diary-field"><span>{tr(label)}</span><select value={value} onChange={e => onChange(e.target.value)}>
    {placeholder && <option value="">{tr(placeholder)}</option>}
    {options.map(([key, name]) => <option key={key} value={key}>{tr(name)}</option>)}
  </select></label>;
}
function useDraftForm(key, initial, editing) {
  const [fields, setFields] = useState(() => ({ ...initial(), ...(readDraft(key) || {}) }));
  useEffect(() => {
    try {
      if (editing || Object.entries(fields).some(([k, v]) => !['activityDate', 'pinned'].includes(k) && !!v)) writeDraft(key, fields);
    } catch { /* The save action reports storage errors. */ }
  }, [key, fields, editing]);
  const change = (field, value) => setFields(prev => ({ ...prev, [field]: value }));
  const clear = () => { try { writeDraft(key, null); } catch { /* Storage may be unavailable. */ } };
  return [fields, change, clear];
}
function EntryForm({ actorId, activeRole, assignment, entry, language, tr, onCancel, onSaved, onError }) {
  const key = 'entry:' + actorId + ':' + assignment.mentee.id + ':' + (entry?.id || 'new');
  const initial = () => entry ? { ...entry, topic: displayContent(entry.topic, entry.isDemo, language),
    description: displayContent(entry.description, entry.isDemo, language), notes: displayContent(entry.notes || '', entry.isDemo, language),
    activityType: entryActivityType(entry), practiceRequired: requiresPractice(entry) } : emptyEntry(assignment.role);
  const [fields, change, clear] = useDraftForm(key, initial, !!entry);
  function submit(e) {
    e.preventDefault();
    try { saveEntry(actorId, assignment.mentee.id, fields, entry?.id, activeRole); clear(); onSaved(); }
    catch (error) { onError(error.message); }
  }
  return <form className="diary-editor" onSubmit={submit}>
    <h3>{tr(entry ? 'Редактировать запись' : assignment.role === 'mentor' ? 'Добавить запись о наставничестве' : 'Добавить запись об обучении')}</h3>
    <p className="diary-info">{tr('По умолчанию запись видна только вам. Не указывайте данные клиентов или пароли.')}</p>
    <div className="diary-form-grid">
      <label className="diary-field"><span>{tr('Дата')}</span><input type="date" value={fields.activityDate} onChange={e => change('activityDate', e.target.value)} /></label>
      <label className="diary-field"><span>{tr('Тема')} *</span><input required value={fields.topic} onChange={e => change('topic', e.target.value)} placeholder={tr('Например, работа с CBS')} /></label>
      <label className="diary-field diary-wide"><span>{tr(assignment.role === 'mentor' ? 'Что вы объяснили или продемонстрировали своему менти?' : 'Что вы изучили или отработали на практике?')} *</span>
        <textarea required value={fields.description} onChange={e => change('description', e.target.value)}
          placeholder={tr(assignment.role === 'mentor' ? 'Опишите, что вы показали или объяснили.' : 'Опишите, что вы узнали или попробовали.')} /></label>
      <SelectField label="Тип активности" value={fields.activityType} onChange={v => change('activityType', v)} options={activityTypes.map(k => [k, activityLabels[k]])} tr={tr} />
      <SelectField label="Этап освоения" value={fields.stage} onChange={v => change('stage', v)} options={stages.map(k => [k, stageLabels[k]])} placeholder="Не выбран" tr={tr} />
      <label className="diary-check"><input type="checkbox" checked={!!fields.practiceRequired} onChange={e => change('practiceRequired', e.target.checked)} />{tr('Требуется дополнительная практика')}</label>
    </div>
    <details className="diary-optional"><summary>{tr('Дополнительные параметры')}</summary><div className="diary-form-grid">
      <label className="diary-check"><input type="checkbox" checked={!!fields.shareWithQuality} onChange={e => change('shareWithQuality', e.target.checked)} />{tr('Поделиться записью с ОКК')}</label>
      {fields.shareWithQuality && <p className="muted">{tr('ОКК увидит тему, описание и сведения о практике. Личные заметки останутся приватными.')}</p>}
      <SelectField label="Категория" value={fields.category} onChange={v => change('category', v)} options={categories.map(k => [k, categoryLabels[k]])} placeholder="Не выбрана" tr={tr} />
      <SelectField label="Связанный тренинг" value={fields.trainingId} onChange={v => change('trainingId', v)} options={trainingModules.map(m => [m.id, m.title])} placeholder="Не выбран" tr={tr} />
    </div></details>
    <div className="diary-actions"><button className="primary-btn" type="submit">{tr('Сохранить запись')}</button>
      <button className="outline-btn" type="button" onClick={() => { clear(); onCancel(); }}>{tr('Отмена')}</button></div>
  </form>;
}
function NoteForm({ actorId, note, role, tr, onCancel, onSaved, onError }) {
  const [fields, change, clear] = useDraftForm('note:' + actorId + ':' + (note?.id || 'new'), () => note ? { ...note } : emptyNote(), !!note);
  function submit(e) {
    e.preventDefault();
    try { saveNote(actorId, fields, note?.id); clear(); onSaved(); } catch (error) { onError(error.message); }
  }
  return <form className="diary-editor" onSubmit={submit}>
    <h3>{tr(note ? 'Редактировать заметку' : 'Добавить заметку')}</h3>
    <div className="diary-form-grid">
      <label className="diary-field"><span>{tr('Заголовок')}</span><input value={fields.title} onChange={e => change('title', e.target.value)} /></label>
      <SelectField label="Категория" value={fields.category} onChange={v => change('category', v)} options={(noteCategories[role] || noteCategories.mentee).map(k => [k, noteLabels[k]])} placeholder="Не выбрана" tr={tr} />
      <label className="diary-field diary-wide"><span>{tr('Текст заметки')} *</span><textarea required value={fields.content} onChange={e => change('content', e.target.value)} /></label>
      <label className="diary-check"><input type="checkbox" checked={fields.pinned} onChange={e => change('pinned', e.target.checked)} />{tr('Закрепить заметку')}</label>
    </div>
    <div className="diary-actions"><button className="primary-btn" type="submit">{tr('Сохранить заметку')}</button>
      <button className="outline-btn" type="button" onClick={() => { clear(); onCancel(); }}>{tr('Отмена')}</button></div>
  </form>;
}
function EntryContent({ entry, language, tr, onOpenTraining, canOpenTraining }) {
  const training = trainingModules.find(m => m.id === entry.trainingId);
  return <>
    <p className="diary-body">{displayContent(entry.description, entry.isDemo, language)}</p>
    <div className="diary-tags">
      <span>{tr(activityLabels[entryActivityType(entry)])}</span>
      {requiresPractice(entry) && <span>{tr('Требуется дополнительная практика')}</span>}
      {entry.category && <span>{tr('Категория')}: {tr(categoryLabels[entry.category])}</span>}
      {entry.stage && <span>{tr('Этап освоения')}: {tr(stageLabels[entry.stage])}</span>}
      {training && <button type="button" className="diary-training-link" disabled={!canOpenTraining?.(training.id, entry.menteeId)}
        title={!canOpenTraining?.(training.id, entry.menteeId) ? tr('Тренинг пока закрыт') : undefined}
        onClick={() => onOpenTraining?.(training.id, entry.menteeId)}>{tr('Связанный тренинг')}: {tr(training.title)} ↗</button>}
    </div>
    {entry.notes && <p className="diary-body"><b>{tr('Дополнительные заметки')}: </b>{displayContent(entry.notes, entry.isDemo, language)}</p>}
  </>;
}
function EntryDialog({ entry, language, tr, onClose, onOpenTraining, canOpenTraining }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className="diary-dialog" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="diary-dialog-inner"><button className="diary-close" onClick={onClose} aria-label={tr('Закрыть')}>×</button>
      <h3>{displayContent(entry.topic, entry.isDemo, language)}</h3>
      <p className="muted">{formatDate(entry.activityDate, language)} · {localizedName(findPerson(entry.authorId), language)} · {tr(entry.authorRole === 'mentor' ? 'Наставник' : 'Подопечный')}</p>
      <EntryContent entry={entry} language={language} tr={tr} onOpenTraining={onOpenTraining} canOpenTraining={canOpenTraining} />
      <button className="outline-btn" onClick={onClose}>{tr('Закрыть')}</button>
    </div>
  </dialog>;
}
function EntryCard({ entry, actorId, language, tr, onOpen, onEdit, onDelete, onOpenTraining, canOpenTraining }) {
  const author = findPerson(entry.authorId);
  return <article className="diary-card">
    <div className="diary-card-top"><span>{formatDate(entry.activityDate, language)}</span><div className="diary-tags">
      <i>{tr(entry.authorRole === 'mentor' ? 'Наставник' : 'Подопечный')}</i></div></div>
    <h3>{displayContent(entry.topic, entry.isDemo, language)}</h3>
    <div className="diary-author"><Avatar person={author} language={language} /><span>{localizedName(author, language)}</span></div>
    <EntryContent entry={entry} language={language} tr={tr} onOpenTraining={onOpenTraining} canOpenTraining={canOpenTraining} />
    <div className="diary-actions"><button className="text-link" onClick={onOpen}>{tr('Открыть запись')} ↗</button>
      {entry.authorId === actorId && <><button className="text-link" onClick={onEdit}>{tr('Редактировать')}</button>
        <button className="text-link diary-danger" onClick={onDelete}>{tr('Удалить')}</button></>}</div>
  </article>;
}
function NoteContent({ content }) {
  return content.split(/(https?:\/\/[^\s<>]+)/g).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return <React.Fragment key={index}>{part}</React.Fragment>;
    const link = part.replace(/[.,;:!?]+$/, '');
    return <React.Fragment key={index}><a href={link} target="_blank" rel="noopener noreferrer">{link}</a>{part.slice(link.length)}</React.Fragment>;
  });
}
export function PersonalDiary({ actorId, activeRole, language, initialMenteeId, onOpenTraining, canOpenTraining }) {
  return <DiaryView key={actorId + (activeRole || '') + (initialMenteeId || '')} initialMenteeId={initialMenteeId} actorId={actorId} activeRole={activeRole} language={language} onOpenTraining={onOpenTraining} canOpenTraining={canOpenTraining} />;
}
function DiaryView({ actorId, activeRole, language, initialMenteeId, onOpenTraining, canOpenTraining }) {
  const tr = value => translateText(value, language);
  const assignments = diaryAssignments(actorId, employeeRecords, activeRole);
  const [menteeId, setMenteeId] = useState(assignments.find(a => a.mentee.id === initialMenteeId)?.mentee.id || assignments[0]?.mentee.id || '');
  const [tab, setTab] = useState('journal');
  const [filters, setFilters] = useState(emptyFilters);
  const [noteSearch, setNoteSearch] = useState('');
  const [editor, setEditor] = useState(null);
  const [opened, setOpened] = useState(null);
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const sync = event => { if (isDiaryStorageEvent(event)) setRevision(n => n + 1); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  let data;
  try { data = getDiary(actorId, menteeId, activeRole); } catch { data = { entries: [], notes: [], assignment: assignments.find(a => a.mentee.id === menteeId) }; }
  const { assignment, entries, notes } = data;
  const role = assignment?.role || findPerson(actorId)?.mentorshipStatus || 'mentee';
  const refresh = text => { setRevision(revision + 1); setEditor(null); setMessage(text); };
  const error = code => setMessage(code === 'required' ? 'Заполните обязательные поля.' : 'Не удалось сохранить изменения. Проверьте доступ и хранилище браузера.');
  const updateFilter = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));
  const matches = value => String(value || '').toLocaleLowerCase().includes(filters.search.trim().toLocaleLowerCase());
  const visible = entries.filter(e => matches([displayContent(e.topic, e.isDemo, language), displayContent(e.description, e.isDemo, language),
    displayContent(e.notes, e.isDemo, language), tr(categoryLabels[e.category] || ''), tr(stageLabels[e.stage] || '')].join(' '))
    && (!filters.category || e.category === filters.category)
    && (!filters.stage || e.stage === filters.stage) && (!filters.activityType || entryActivityType(e) === filters.activityType)
    && (!filters.from || e.activityDate >= filters.from) && (!filters.to || e.activityDate <= filters.to))
    .sort((a, b) => b.activityDate.localeCompare(a.activityDate) || b.createdAt.localeCompare(a.createdAt));
  const visibleNotes = notes.filter(n => (n.title + ' ' + n.content).toLocaleLowerCase().includes(noteSearch.trim().toLocaleLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  function removeEntry(entry) {
    if (!window.confirm(tr('Удалить эту запись? Это действие нельзя отменить.'))) return;
    try { deleteEntry(actorId, menteeId, entry.id, activeRole); refresh('Запись удалена.'); } catch (e) { error(e.message); }
  }
  function removeNote(note) {
    if (!window.confirm(tr('Удалить эту заметку? Это действие нельзя отменить.'))) return;
    try { deleteNote(actorId, note.id); refresh('Заметка удалена.'); } catch (e) { error(e.message); }
  }
  return <section className="panel diary-page">
    <div className="section-head"><div><span className="eyebrow">{tr('ПОДДЕРЖКА И РАЗВИТИЕ')}</span><h2>{tr('Личный дневник')}</h2></div></div>
    <p className="muted panel-intro">{tr('Ваши записи и личные заметки доступны только вам.')}</p>
    <div className="diary-tabs" role="tablist" aria-label={tr('Разделы дневника')}>
      {[['journal', 'Дневник развития'], ['notes', 'Личные заметки']].map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id}
        onClick={() => { setTab(id); setEditor(null); setMessage(''); }}>{tr(label)}</button>)}
    </div>
    {message && <p className="diary-message" role="status">{tr(message)}</p>}
    {tab === 'journal' && <div role="tabpanel" className="diary-stack">
      {assignment ? <>
        {assignments.length > 1 && <SelectField label="Выберите подопечного" value={menteeId} onChange={v => { setMenteeId(v); setEditor(null); setMessage(''); }}
          options={assignments.map(a => [a.mentee.id, localizedName(a.mentee, language)])} tr={tr} />}
        <ProfileStrip assignment={assignment} language={language} tr={tr} />
        <div className="diary-heading"><h3>{tr(role === 'mentor' ? 'Мои записи о наставничестве' : 'Мои записи об обучении')}</h3>
          <button className="primary-btn" onClick={() => { setEditor({ type: 'entry' }); setMessage(''); }}>{tr(role === 'mentor' ? 'Добавить запись о наставничестве' : 'Добавить запись об обучении')}</button></div>
        {editor?.type === 'entry' && <EntryForm key={editor.entry?.id || 'new'} actorId={actorId} activeRole={activeRole} assignment={assignment} entry={editor.entry} language={language} tr={tr}
          onCancel={() => setEditor(null)} onSaved={() => refresh('Запись сохранена.')} onError={error} />}
        <div className="diary-filters">
          <label className="diary-field diary-wide"><span>{tr('Поиск записей')}</span><input value={filters.search} onChange={e => updateFilter('search', e.target.value)} placeholder={tr('Тема или описание')} /></label>
          <SelectField label="Категория" value={filters.category} onChange={v => updateFilter('category', v)} options={categories.map(k => [k, categoryLabels[k]])} placeholder="Все категории" tr={tr} />
          <SelectField label="Тип активности" value={filters.activityType} onChange={v => updateFilter('activityType', v)} options={activityTypes.map(k => [k, activityLabels[k]])} placeholder="Все типы" tr={tr} />
          <SelectField label="Этап освоения" value={filters.stage} onChange={v => updateFilter('stage', v)} options={stages.map(k => [k, stageLabels[k]])} placeholder="Все этапы" tr={tr} />
          {[[ 'from', 'Дата с' ], [ 'to', 'Дата по' ]].map(([key, label]) => <label className="diary-field" key={key}><span>{tr(label)}</span>
            <input type="date" value={filters[key]} onChange={e => updateFilter(key, e.target.value)} /></label>)}
          <button className="text-link" onClick={() => setFilters(emptyFilters)}>{tr('Сбросить фильтры')}</button>
        </div>
        {visible.length ? visible.map(entry => <EntryCard key={entry.id} entry={entry} actorId={actorId} language={language} tr={tr} onOpenTraining={onOpenTraining} canOpenTraining={canOpenTraining}
          onOpen={() => setOpened(entry)} onEdit={() => { setEditor({ type: 'entry', entry }); setMessage(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} onDelete={() => removeEntry(entry)} />)
          : <p className="diary-empty">{tr('Записей по выбранным условиям нет.')}</p>}
      </> : <p className="diary-empty">{tr('У вас пока нет назначенной пары наставничества.')}</p>}
    </div>}
    {tab === 'notes' && <div role="tabpanel" className="diary-stack">
      <div className="diary-heading"><div><h3>{tr('Личные заметки')}</h3><p className="muted">{tr('Личные записи — доступны только вам')}</p></div>
        <button className="primary-btn" onClick={() => { setEditor({ type: 'note' }); setMessage(''); }}>{tr('Добавить заметку')}</button></div>
      {editor?.type === 'note' && <NoteForm key={editor.note?.id || 'new'} actorId={actorId} note={editor.note} role={role} tr={tr}
        onCancel={() => setEditor(null)} onSaved={() => refresh('Заметка сохранена.')} onError={error} />}
      <label className="diary-field"><span>{tr('Поиск заметок')}</span><input value={noteSearch} onChange={e => setNoteSearch(e.target.value)} /></label>
      {visibleNotes.length ? visibleNotes.map(note => <article className="diary-card" key={note.id}>
        <div className="diary-card-top"><span>{formatDate(note.createdAt, language)}</span>{note.pinned && <i>{tr('Закреплено')}</i>}</div>
        {note.title && <h3>{note.title}</h3>}<p className="diary-body"><NoteContent content={note.content} /></p>
        {note.category && <div className="diary-tags"><span>{tr(noteLabels[note.category] || '')}</span></div>}
        <div className="diary-actions"><button className="text-link" onClick={() => { try { pinNote(actorId, note.id); refresh('Заметка обновлена.'); } catch (e) { error(e.message); } }}>
          {tr(note.pinned ? 'Открепить' : 'Закрепить')}</button>
          <button className="text-link" onClick={() => setEditor({ type: 'note', note })}>{tr('Редактировать')}</button>
          <button className="text-link diary-danger" onClick={() => removeNote(note)}>{tr('Удалить')}</button></div>
      </article>) : <p className="diary-empty">{tr('Заметок по выбранным условиям нет.')}</p>}
    </div>}
    {opened && <EntryDialog entry={opened} language={language} tr={tr} onClose={() => setOpened(null)} onOpenTraining={onOpenTraining} canOpenTraining={canOpenTraining} />}
  </section>;
}
