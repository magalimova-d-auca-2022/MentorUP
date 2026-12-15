import { DirectorStoreControls } from './DirectorStoreControls.jsx';
import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { employeeForId, ROLE } from '../data/workspaces.js';
import { formatBankDate } from '../data/menteeWorkspace.js';
import { qualityOverview, qualityRelationships, filterRelationships, qualityReportRows, reportCsv } from '../data/qualityWorkspace.js';
import { allocateBonus, bonusRecipients } from '../data/bonusAllocations.js';
import { storeCatalog, storeActivity, updateStoreProduct } from '../data/storeManagement.js';
import { qualityInbox, qualityFeedbackSchedules, updateFeedbackStatus } from '../data/feedback.js';
import './quality-workspace.css';

const statuses = { completed: 'Завершено', 'in-progress': 'В процессе', 'not-started': 'Не начато' };
const moduleStatuses = { passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' };
const name = (person, language) => person ? [person.firstName, person.lastName].filter(Boolean).map(v => t(v, language)).join(' ') : '—';
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const blankFilters = { search: '', region: '', city: '', branch: '', department: '', position: '', mentor: '', status: '', from: '', to: '', min: '', max: '' };

export function QualityDashboard({ session, language, learningState, onNavigate }) {
  const tr = v => t(v, language);
  const model = qualityOverview(session, learningState, localStorage);
  if (!model) return null;
  const metrics = [['Участвующие филиалы', model.branches], ['Активные наставники', model.mentors], ['Активные подопечные', model.mentees],
    ['Завершённые программы адаптации', model.completed], ['Средний прогресс', model.average == null ? '—' : model.average + '%'],
    ['Требуют внимания', model.attention], ['Новые отзывы', model.feedbackNew], ['Нерешённые отзывы', model.feedbackUnresolved]];
  return <div className="content-stack quality-workspace">
    <section className="panel"><h2>{tr('Обзор ОКК')}</h2><div className="quality-metrics">{metrics.map(([label, value]) => <article key={label}><span>{tr(label)}</span><strong>{value}</strong></article>)}</div>
      <button className="text-link" onClick={() => onNavigate('quality-mentorship')}>{tr('Наставничество')} →</button></section>
    <div className="bottom-grid quality-panels"><section className="panel"><h3>{tr('Последние начисления')}</h3>
      {model.recentAllocations.length ? model.recentAllocations.map(a => <p key={a.id}>{name(employeeForId(a.recipientId), language)} · +{a.amount} · {formatBankDate(a.date, language)}</p>) : <p className="muted">{tr('Начислений пока нет.')}</p>}
      <button className="text-link" onClick={() => onNavigate('bonus-admin')}>{tr('Бонусы и награды')} →</button></section>
      <section className="panel"><h3>{tr('Активность магазина')}</h3>
      {model.storeEvents.length ? model.storeEvents.map(e => <p key={e.id}>{tr('Изменение товара')} · {e.productId} · {formatBankDate(e.date, language)}</p>) : <p className="muted">{tr('Изменений пока нет.')}</p>}
      <button className="text-link" onClick={() => onNavigate('store-management')}>{tr('Управление магазином')} →</button></section></div>
  </div>;
}

function Filters({ values, onChange, records, language, datesOnly = false }) {
  const tr = v => t(v, language);
  const set = (key, value) => onChange(old => ({ ...old, [key]: value }));
  const fields = [['region','Регион'],['city','Город'],['branch','Филиал'],['department','Отдел'],['position','Должность'],['mentor','Наставник'],['status','Статус программы']];
  return <div className="quality-filters">
    {!datesOnly && <><label>{tr('Поиск')}<input value={values.search} onChange={e => set('search', e.target.value)} /></label>
      {fields.map(([key, label]) => {
        const options = key === 'status' ? Object.keys(statuses).map(v => [v, tr(statuses[v])]) : key === 'mentor' ?
          [...new Map(records.map(r => [r.mentor.id, name(r.mentor, language)])).entries()] :
          [...new Set(records.map(r => r[key]).filter(Boolean))].sort().map(v => [v, tr(v)]);
        return <label key={key}>{tr(label)}<select value={values[key]} onChange={e => set(key, e.target.value)}><option value="">{tr('Все')}</option>
          {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>;
      })}
      <label>{tr('Прогресс от, %')}<input type="number" min="0" max="100" value={values.min} onChange={e => set('min', e.target.value)} /></label>
      <label>{tr('Прогресс до, %')}<input type="number" min="0" max="100" value={values.max} onChange={e => set('max', e.target.value)} /></label></>}
    {[['from','Дата с'],['to','Дата по']].map(([key, label]) => <label key={key}>{tr(label)}<input type="date" value={values[key]} onChange={e => set(key, e.target.value)} /></label>)}
    <button className="text-link" onClick={() => onChange(blankFilters)}>{tr('Сбросить фильтры')}</button>
  </div>;
}

export function QualityMentorship({ session, language, learningState, initialBranch = '' }) {
  const tr = v => t(v, language);
  const [filters, setFilters] = useState({ ...blankFilters, branch: initialBranch });
  const [selected, setSelected] = useState(null);
  const records = qualityRelationships(session, learningState, localStorage);
  const filtered = filterRelationships(records, filters, tr);
  const detail = records.find(r => r.id === selected);
  if (detail) return <section className="panel quality-workspace diary-stack">
    <button className="back-link" onClick={() => setSelected(null)}>← {tr('Наставничество')}</button>
    <h2>{name(detail.person, language)}</h2><p>{tr(detail.position)} · {tr(detail.branch)} · {tr(detail.region)}</p>
    <p><b>{tr('Наставник')}</b> · {name(detail.mentor, language)} · {tr(detail.mentor.position)}</p>
    <div className="quality-progress"><strong>{detail.percent == null ? '—' : detail.percent + '%'}</strong><progress value={detail.percent || 0} max="100" /></div>
    <p>{tr('Завершённые модули')}: {detail.completed} / {detail.total} · {tr(statuses[detail.status])}</p>
    <h3>{tr('Период адаптации')}</h3><p>{formatBankDate(detail.start, language)} — {formatBankDate(detail.end, language)}</p>
    <h3>{tr('Учебные модули и результаты тестов')}</h3>
    {detail.modules.map(m => <article className="quality-row" key={m.id}><b>{tr(m.title)}</b><span>{tr(moduleStatuses[m.status] || m.status)}</span>
      {m.deadline && <small>{tr('Срок')}: {formatBankDate(m.deadline, language)}</small>}
      {m.completedAt && <small>{tr('Дата завершения')}: {formatBankDate(m.completedAt, language)}</small>}
      <small>{m.results.length ? m.results.map(r => `${r.percent}% · ${formatBankDate(r.date, language)}`).join(' / ') : m.demoScore != null ? m.demoScore + '%' : '—'}</small></article>)}
    {[['Что изучил подопечный', detail.learned], ['Чему обучил наставник', detail.taught]].map(([label, entries]) => <section className="diary-stack" key={label}>
      <h3>{tr(label)}</h3>{entries.length ? entries.map(e => <article className="quality-row" key={e.id}>
        <b>{e.isDemo ? tr(e.topic) : e.topic}</b><small>{formatBankDate(e.activityDate, language)}</small>
        <p>{e.isDemo ? tr(e.description) : e.description}</p></article>) : <p className="muted">{tr('Нет записей, доступных ОКК.')}</p>}
    </section>)}
  </section>;
  return <section className="panel quality-workspace diary-stack"><h2>{tr('Наставничество')}</h2>
    <Filters values={filters} onChange={setFilters} records={records} language={language} />
    <span className="muted">{filtered.length} / {records.length}</span>
    {filtered.length ? filtered.map(r => <button className="quality-row quality-row-button" key={r.id} onClick={() => setSelected(r.id)}>
      <span><b>{name(r.person, language)}</b><small>{tr(r.position)} · {tr(r.branch)}</small><small>{tr('Наставник')}: {name(r.mentor, language)}</small></span>
      <span><strong>{r.percent == null ? '—' : r.percent + '%'}</strong><small>{tr(statuses[r.status])} · {r.completed}/{r.total}</small></span><span>→</span>
    </button>) : <p className="muted">{tr('Совпадений не найдено')}</p>}
  </section>;
}

export function BonusAdministration({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const [fields, setFields] = useState({ recipientId: '', amount: '', reason: '', comment: '', requestId: uid() });
  const [recipientSearch, setRecipientSearch] = useState('');
  const [message, setMessage] = useState('');
  const set = (key, value) => setFields(old => ({ ...old, [key]: value }));
  const model = qualityOverview(session, {}, localStorage);
  if (!model) return null;
  const recipients = bonusRecipients(session);
  const query = recipientSearch.trim().toLocaleLowerCase();
  const matches = recipients.filter(p => {
    const raw = [p.firstName, p.lastName].filter(Boolean).join(' ');
    return !query || [raw, name(p, language), [p.lastName, p.firstName].filter(Boolean).join(' '),
      [p.lastName, p.firstName].filter(Boolean).map(tr).join(' ')].join(' ').toLocaleLowerCase().includes(query);
  });
  function searchRecipient(value) {
    setRecipientSearch(value);
    const exact = recipients.filter(p => [name(p, language), [p.firstName, p.lastName].filter(Boolean).join(' ')]
      .some(n => n.toLocaleLowerCase() === value.trim().toLocaleLowerCase()));
    set('recipientId', exact.length === 1 ? exact[0].id : '');
  }
  function submit(e) {
    e.preventDefault();
    const transaction = allocateBonus(session, fields, localStorage);
    if (!transaction) { setMessage('Не удалось начислить бонусы.'); return; }
    setFields({ recipientId: '', amount: '', reason: '', comment: '', requestId: uid() });
    setRecipientSearch('');
    setMessage('Бонусы начислены.'); onChanged();
  }
  return <section className="panel quality-workspace diary-stack"><h2>{tr('Бонусы и награды')}</h2>
    <form className="diary-editor" onSubmit={submit}>
      <label className="diary-field">{tr('Поиск по имени')}<input type="search" value={recipientSearch}
        onChange={e => searchRecipient(e.target.value)} placeholder={tr('Введите имя или фамилию')} /></label>
      <label className="diary-field">{tr('Сотрудник')}<select required value={fields.recipientId} onChange={e => set('recipientId', e.target.value)}>
        <option value="">{tr('Выберите сотрудника')}</option>{matches.map(p => <option key={p.id} value={p.id}>{name(p, language)} · {tr(p.branch || 'Филиал не указан')} · {tr(p.mentorshipStatus === 'mentor' ? 'Наставник' : 'Подопечный')}</option>)}</select></label>
      {!matches.length && <p className="muted">{tr('Совпадений не найдено')}</p>}
      <label className="diary-field">{tr('Количество баллов')}<input required type="number" min="1" max="100000" step="1" value={fields.amount} onChange={e => set('amount', e.target.value)} /></label>
      <label className="diary-field">{tr('Причина')}<input required maxLength="200" value={fields.reason} onChange={e => set('reason', e.target.value)} /></label>
      <label className="diary-field">{tr('Комментарий (необязательно)')}<textarea maxLength="1000" value={fields.comment} onChange={e => set('comment', e.target.value)} /></label>
      <button className="primary-btn">{tr('Начислить бонусы')}</button>{message && <p role="status">{tr(message)}</p>}
    </form><h3>{tr('История начислений')}</h3>
    {model.allocations.length ? model.allocations.slice().reverse().map(a => <article className="quality-row" key={a.id}>
      <b>{name(employeeForId(a.recipientId), language)} · +{a.amount}</b><span>{a.reason}</span><small>{name(employeeForId(a.adminId), language)} · {formatBankDate(a.date, language, true)} · {a.id}</small>
    </article>) : <p className="muted">{tr('Начислений пока нет.')}</p>}
  </section>;
}

export function StoreAdministration({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const catalog = storeCatalog(session, localStorage), events = storeActivity(session, localStorage);
  const [prices, setPrices] = useState({});
  const [message, setMessage] = useState('');
  const director = session.role === ROLE.DIRECTOR;
  function update(id, patch) {
    const saved = updateStoreProduct(session, id, patch, localStorage);
    setMessage(saved ? 'Изменения сохранены в этом браузере.' : 'Не удалось сохранить изменения.');
    if (saved) onChanged();
  }
  return <div className="content-stack"><section className="panel quality-workspace diary-stack"><h2>{tr('Управление магазином')}</h2>
    {director && <p className="muted">{tr('Филиал')}: {tr(employeeForId(session.employeeId)?.branch)}</p>}
    {catalog.map(p => <article className="quality-row" key={p.id}><b>{tr(p.name)}</b><span>{p.price} {tr('бонусов')}</span>
      <label className="diary-check"><input type="checkbox" checked={p.available} onChange={e => update(p.id, { available: e.target.checked })} />{tr('Доступен')}</label>
      {!director && <form className="quality-price" onSubmit={e => { e.preventDefault(); update(p.id, { price: Number(prices[p.id] ?? p.price) }); }}>
        <input aria-label={tr('Цена в бонусах')} type="number" min="1" max="100000" step="1" required value={prices[p.id] ?? p.price} onChange={e => setPrices(old => ({ ...old, [p.id]: e.target.value }))} />
        <button className="outline-btn">{tr('Сохранить')}</button></form>}
    </article>)}
    {message && <p role="status">{tr(message)}</p>}<h3>{tr('История изменений магазина')}</h3>
    {events.length ? events.map(e => <p key={e.id}>{e.productId} · {name(employeeForId(e.adminId), language)} · {formatBankDate(e.date, language, true)}</p>) : <p className="muted">{tr('Изменений пока нет.')}</p>}
  </section>{director && <DirectorStoreControls session={session} language={language} onChanged={onChanged} />}</div>;
}

export function QualityReports({ session, language, learningState }) {
  const tr = v => t(v, language);
  const [filters, setFilters] = useState(blankFilters);
  const [kind, setKind] = useState('');
  const records = qualityRelationships(session, learningState, localStorage);
  const rows = qualityReportRows(session, learningState, localStorage, filters, tr).filter(row => !kind || row.kind === kind);
  const kinds = { onboarding: 'Адаптация и обучение', activity: 'Передача знаний', feedback: 'Обратная связь', bonus: 'Бонусные начисления' };
  function exportReport() {
    const url = URL.createObjectURL(new Blob([reportCsv(rows, language, tr)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'mentorup-quality-report.csv'; link.click(); URL.revokeObjectURL(url);
  }
  return <section className="panel quality-workspace diary-stack"><h2>{tr('Отчётность')}</h2>
    <Filters values={filters} onChange={setFilters} records={records} language={language} />
    <label className="diary-field">{tr('Тип отчёта')}<select value={kind} onChange={e => setKind(e.target.value)}><option value="">{tr('Все')}</option>
      {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{tr(label)}</option>)}</select></label>
    <button className="outline-btn" disabled={!rows.length} onClick={exportReport}>{tr('Экспорт CSV')}</button>
    <p className="muted">{tr('Записей')}: {rows.length}</p>
    {rows.slice(0, 100).map((r, i) => <article className="quality-row" key={i}><b>{tr(kinds[r.kind])}</b>
      <span>{r.employee ? name(employeeForId(r.employee), language) : ''} · {formatBankDate(r.date, language)}</span>
      {r.branch && <small>{tr(r.branch)}</small>}{r.percent != null && <strong>{r.percent}%</strong>}{r.topic && <span>{r.topic}</span>}{r.amount != null && <span>+{r.amount} · {r.reason}</span>}
    </article>)}
  </section>;
}

export function FeedbackAdministration({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const [search, setSearch] = useState(''), [status, setStatus] = useState(''), [type, setType] = useState('');
  const [drafts, setDrafts] = useState({}), [message, setMessage] = useState('');
  const messages = qualityInbox(session, localStorage);
  const schedules = qualityFeedbackSchedules(session, localStorage);
  const labels = { new: 'Новый', 'in-review': 'На рассмотрении', resolved: 'Решён' };
  const visible = messages.filter(m => (!status || m.status === status) && (!type || m.type === type) &&
    [m.message, name(employeeForId(m.employeeId), language)].join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  function save(item) {
    const patch = drafts[item.id] || {};
    const ok = updateFeedbackStatus(session, item.id, { status: patch.status || item.status, followUp: patch.followUp ?? item.followUp }, localStorage);
    setMessage(ok ? 'Изменения сохранены в этом браузере.' : 'Не удалось сохранить изменения.');
    if (ok) { setDrafts(old => { const next = { ...old }; delete next[item.id]; return next; }); onChanged(); }
  }
  const change = (id, key, value) => setDrafts(old => ({ ...old, [id]: { ...old[id], [key]: value } }));
  return <section className="panel quality-workspace diary-stack"><h2>{tr('Обратная связь')}</h2>
    <div className="quality-metrics">{Object.entries(labels).map(([key, label]) => <article key={key}><span>{tr(label)}</span><strong>{messages.filter(m => m.status === key).length}</strong></article>)}</div>
    <div className="quality-filters"><label>{tr('Поиск')}<input value={search} onChange={e => setSearch(e.target.value)} /></label>
      <label>{tr('Статус')}<select value={status} onChange={e => setStatus(e.target.value)}><option value="">{tr('Все')}</option>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}</select></label>
      <label>{tr('Тип обращения')}<select value={type} onChange={e => setType(e.target.value)}><option value="">{tr('Все')}</option>
        <option value="platform">{tr('Отзыв о платформе')}</option><option value="mentorship">{tr('Опрос по наставничеству')}</option></select></label></div>
    <h3>{tr('Входящие отзывы')}</h3>
    {visible.length ? visible.slice().reverse().map(m => <article className="quality-row" key={m.id}>
      <b>{tr(m.type === 'platform' ? 'Отзыв о платформе' : 'Опрос по наставничеству')}</b>
      <small>{name(employeeForId(m.employeeId), language)} · {formatBankDate(m.date, language, true)}</small>
      {m.menteeId && <small>{tr('Подопечный')}: {name(employeeForId(m.menteeId), language)}</small>}
      {m.type === 'mentorship' && <span>{tr('Полезность')}: {m.rating}/5 · {tr('Ясность')}: {m.clarity ?? '—'}/5 · {tr('Поддержка')}: {m.support ?? '—'}/5</span>}
      <p className="diary-body">{m.message}</p>
      <label className="diary-field">{tr('Статус')}<select value={drafts[m.id]?.status || m.status} onChange={e => change(m.id, 'status', e.target.value)}>
        {Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}</select></label>
      <label className="diary-field">{tr('Внутренняя заметка')}<textarea maxLength="3000" value={drafts[m.id]?.followUp ?? m.followUp} onChange={e => change(m.id, 'followUp', e.target.value)} /></label>
      <button className="outline-btn" onClick={() => save(m)}>{tr('Сохранить')}</button>
    </article>) : <p className="muted">{tr('Отзывов пока нет.')}</p>}
    {message && <p role="status">{tr(message)}</p>}
    <h3>{tr('Запланированные опросы')}</h3>{schedules.length ? schedules.map(s => <p key={s.employeeId + s.role + s.menteeId}>
      {name(employeeForId(s.employeeId), language)} · {s.menteeId && name(employeeForId(s.menteeId), language) + ' · '}{formatBankDate(s.due, language)}</p>) : <p className="muted">{tr('Опросов пока нет.')}</p>}
  </section>;
}
