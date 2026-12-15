import React, { useState } from 'react';
import { translateText } from '../i18n.jsx';
import { bankDate, formatBankDate } from '../data/menteeWorkspace.js';
import { trainingModules, learning } from '../data/learningModules.js';
import { depositTranscript, depositDetails, depositProducts, depositFlashcards, depositCalculations, depositScenarios } from '../data/depositTraining.js';
import { learningMentorReply } from '../services/learningMentor.js';
import { WelcomeBanner } from './WelcomeBanner.jsx';
import { mentorAttention } from '../data/mentorWorkspace.js';
import './mentor-workspace.css';

const name = (p, lang) => [p?.firstName, p?.lastName].filter(Boolean).map(v => translateText(v, lang)).join(' ');
const trFor = language => value => translateText(value, language);
export function MentorDashboard({ model, actor, points, language, schedules, onNavigate, onMentee }) {
  const tr = trFor(language);
  if (!model) return null;
  const attention = mentorAttention(model.mentees);
  return <div className="content-stack mentor-workspace">
    <WelcomeBanner language={language} name={name(actor, language)} label="ПОДДЕРЖКА И РАЗВИТИЕ"
      description="Сопровождайте развитие своих подопечных." actionLabel="Ваши подопечные" onAction={() => onNavigate('mentor')} />
    <section className="stats-grid home-stats-grid">
      <article className="stat-card"><div className="stat-top"><span>{tr('Активные подопечные')}</span><span className="stat-icon">♧</span></div>
        <strong>{model.mentees.length}</strong><button className="text-link" onClick={() => onNavigate('mentor')}>{tr('Наставничество')} →</button></article>
      <article className="stat-card bonus-card"><div className="stat-top"><span>{tr('Мои бонусы')}</span><span className="stat-icon">✦</span></div>
        <strong>{points}</strong><button className="text-link" onClick={() => onNavigate('store')}>DemirStore →</button></article>
    </section>
    <section className="panel"><div className="section-head"><h2>{tr('Прогресс подопечных')}</h2></div>
      <div className="mentor-workspace-list">{model.mentees.map(m => <button className="mentor-workspace-row" key={m.person.id} onClick={() => onMentee(m.person.id)}>
        <span><b>{name(m.person, language)}</b><small>{tr(m.person.position)} · {tr(m.person.branch || 'Филиал не указан')}</small></span><strong>{m.percent}% →</strong>
      </button>)}</div></section>
    <div className="bottom-grid mentor-dashboard-summary">
      <section className="panel"><h3>{tr('Требует внимания')}</h3>
        {attention.length ? <ul className="mentor-summary-list mentor-action-list">{attention.map((item, i) => <li key={i}>
          <button onClick={() => onMentee(item.person.id)}><span><b>{name(item.person, language)}</b>
            <small>{item.isDemo || item.reason === 'assessment' ? tr(item.title) : item.title} · {tr(item.reason === 'assessment' ? 'Повторить тест' : 'Повторить по записи в дневнике')}</small></span><span aria-hidden="true">→</span></button>
        </li>)}</ul> : <p className="muted">{tr('Нет отмеченных тем для повторения.')}</p>}
      </section>
      <section className="panel"><h3>{tr('Последняя активность')}</h3>
        {model.recent.length ? <ul className="mentor-summary-list mentor-action-list">{model.recent.map(e => <li key={e.id}>
          <button onClick={() => onMentee(e.person.id)}><span><b>{name(e.person, language)}</b><small>{e.isDemo ? tr(e.topic) : e.topic}</small></span><time dateTime={e.activityDate}>{formatBankDate(e.activityDate, language)}</time></button>
        </li>)}</ul> : <p className="muted">{tr('Записей пока нет.')}</p>}
        <button className="text-link" onClick={() => onNavigate('diary')}>{tr('Личный дневник')} →</button></section>
    </div>
    {!!schedules.length && <section className="panel"><h3>{tr('Опросы по наставничеству')}</h3>
      {schedules.map(s => <p className="muted" key={s.menteeId}>{name(model.mentees.find(m => m.person.id === s.menteeId)?.person, language)} · {formatBankDate(s.due, language)}</p>)}
      <button className="text-link" onClick={() => onNavigate('help')}>{tr('Открыть опрос')} →</button></section>}
  </div>;
}

export function MentorPlans({ model, language, onPreview, onNavigate }) {
  const tr = trFor(language);
  return <section className="panel mentor-workspace"><div className="section-head"><h2>{tr('Планы подопечных')}</h2></div>
    <p className="muted">{tr('Материалы доступны в режиме просмотра.')}</p>
    {model.mentees.map(m => <article className="mentor-plan-group" key={m.person.id}>
      <h3>{name(m.person, language)}</h3>
      {m.modules.map((module, index) => <div className="mentor-workspace-row" key={module.id}>
        <span><b>{tr(module.title)}</b><small>{tr(statusLabel(module.status))}</small></span>
        <button className="outline-btn" onClick={() => onPreview(m.person.id, module.index)}>{tr('Просмотреть материал')} →</button></div>)}
      <button className="text-link" onClick={() => onNavigate(m.person.id)}>{tr('Профиль подопечного')} →</button>
    </article>)}
    {!model.mentees.length && <p className="muted">{tr('Нет назначенных подопечных')}</p>}
  </section>;
}
export function statusLabel(status) {
  return ({ passed: 'Сдано', 'needs-review': 'Пробел: тест', 'in-progress': 'В процессе', 'not-started': 'Не начато' })[status] || 'Не начато';
}

export function MentorDetailExtras({ summary, language, onPreview, onJournal }) {
  const tr = trFor(language);
  if (!summary) return null;
  return <>
    <div className="mentor-detail-facts"><span>{tr('Начало адаптации')}: <b>{formatBankDate(summary.start, language)}</b></span>
      <span>{tr('Ожидаемое завершение')}: <b>{formatBankDate(summary.expected, language)}</b></span></div>
    <div className="mentee-module-list"><h4>{tr('План обучения')}</h4>
      {summary.modules.map((m, i) => <div className="mentor-workspace-row" key={m.id}>
        <span><b>{tr(m.title)}</b><small>{m.results.length ? m.results.map(r => r.percent + '%').join(' · ') : tr('Нет результатов тестов')}</small></span>
        <button className="outline-btn" onClick={() => onPreview(summary.person.id, m.index)}>{tr('Просмотр')} →</button></div>)}</div>
    <button className="outline-btn" onClick={() => onJournal(summary.person.id)}>{tr('Добавить запись о наставничестве')} →</button>
  </>;
}

export function MentorCalendar({ model, language, onPreview }) {
  const tr = trFor(language);
  const [month, setMonth] = useState(() => bankDate().slice(0, 7));
  const [selected, setSelected] = useState(() => bankDate());
  const first = new Date(month + '-01T12:00:00Z');
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const events = model.mentees.flatMap(m => m.activities.map(a => ({ day: a.date, person: m.person, type: trainingModules[a.index].title, index: a.index })));
  function shift(delta) {
    const date = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + delta, 1, 12));
    const next = date.toISOString().slice(0, 7); setMonth(next); setSelected(next + '-01');
  }
  return <section className="panel mentor-workspace">
    <div className="section-head"><h2>{new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)}</h2>
      <div><button className="outline-btn" onClick={() => shift(-1)} aria-label={tr('Предыдущий месяц')}>←</button> <button className="outline-btn" onClick={() => shift(1)} aria-label={tr('Следующий месяц')}>→</button></div></div>
    <div className="calendar-grid">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d => <b key={d}>{tr(d)}</b>)}
      {Array.from({ length: offset }, (_, i) => <span key={'blank' + i} />)}
      {Array.from({ length: count }, (_, i) => {
        const day = month + '-' + String(i + 1).padStart(2, '0');
        return <button key={day} className={(selected === day ? 'selected ' : '') + (events.some(e => e.day === day) ? 'has-event' : '')} onClick={() => setSelected(day)}>{i + 1}{events.some(e => e.day === day) && <i />}</button>;
      })}</div>
    <div className="mentor-workspace-list"><b>{formatBankDate(selected, language)}</b>
      {events.filter(e => e.day === selected).map((e, i) => <div className="mentor-workspace-row" key={i}><span><b>{tr(e.type)}</b><small>{name(e.person, language)}</small></span>
        {e.index !== undefined && <button className="outline-btn" onClick={() => onPreview(e.person.id, e.index)}>{tr('Просмотр')}</button>}</div>)}
      {!events.some(e => e.day === selected) && <p className="muted">{tr('На этот день событий нет.')}</p>}</div>
  </section>;
}

// This component has no progress, assessment or reward callbacks.
export function TrainingPreview({ index, language, onBack }) {
  const tr = trFor(language);
  const [tab, setTab] = useState('material');
  const [card, setCard] = useState(0);
  const [choice, setChoice] = useState(null);
  const [scenario, setScenario] = useState(0);
  const deposit = index === 0;
  const tabs = [['material', 'Материал'], ['video', 'Видео'], ...(deposit ? [['transcript', 'Транскрипт'], ['presentation', 'Презентация'], ['cards', 'Карточки']] : []), ['practice', 'Практика']];
  return <div className="content-stack mentor-workspace">
    <button className="back-link" onClick={onBack}>← {tr('Наставничество')}</button>
    <section className="panel"><div className="section-head"><h2>{tr(trainingModules[index].title)}</h2><span className="pill">{tr('Режим просмотра')}</span></div>
      <p className="muted">{tr('Просмотр не изменяет прогресс, результаты и бонусы.')}</p>
      <div className="format-tabs">{tabs.map(([id, label]) => <button key={id} className={tab === id ? 'selected' : ''} onClick={() => { setTab(id); setChoice(null); }}>{tr(label)}</button>)}</div>
      {tab === 'material' && <div className="learning-pane"><p>{tr(learning[index][1])}</p>
        {!deposit && <><h3>{tr('Инструкция · пошагово')}</h3><ol>
          {['Уточните запрос и контекст клиента.', 'Проверьте информацию и утверждённый порядок действий.', 'Объясните следующий шаг и зафиксируйте обращение при необходимости.'].map(s => <li key={s}>{tr(s)}</li>)}
        </ol></>}
        {deposit && depositDetails.map(([title, text]) => <article className="deposit-content-card" key={title}><h3>{tr(title)}</h3><p>{tr(text)}</p></article>)}</div>}
      {tab === 'video' && <div className="learning-pane">{trainingModules[index].videoUrl
        ? <video controls src={trainingModules[index].videoUrl} />
        : <p className="muted">{tr('Видеофайл пока не подключён.')}</p>}
        {deposit && <button className="outline-btn" onClick={() => setTab('transcript')}>{tr('Транскрипт')}</button>}</div>}
      {tab === 'presentation' && <div className="learning-pane"><div className="deposit-table-wrap">
        <table className="deposit-product-table"><thead><tr>{['Депозит', 'Срок', 'Ставка в сомах', 'Мин. сумма', 'Особенности'].map(v => <th key={v}>{tr(v)}</th>)}</tr></thead>
        <tbody>{depositProducts.map(p => <tr key={p.name}>{[p.name, p.term, p.rate, p.minimum, p.features].map((v, i) => <td key={i}>{tr(v)}</td>)}</tr>)}</tbody></table>
      </div></div>}
      {tab === 'transcript' && <div className="learning-pane"><h3>{tr('Полный текст видеоурока')}</h3>{depositTranscript.map(item =>
        <article key={item.time}><h4>{item.time} · {tr(item.title)}</h4><p>{tr(item.text)}</p></article>)}</div>}
      {tab === 'cards' && <div className="learning-pane"><h3>{tr(depositFlashcards[card][0])}</h3><p>{tr(depositFlashcards[card][1])}</p>
        <button className="outline-btn" onClick={() => setCard((card + 1) % depositFlashcards.length)}>{tr('Следующая карточка')} →</button></div>}
      {tab === 'practice' && <div className="learning-pane"><span className="demo-warning">{tr('ДЕМО · НЕТ ПОДКЛЮЧЕНИЯ')}</span>
        {deposit ? <><h3>{tr('Симуляция консультации')}</h3><p>{tr(depositScenarios[scenario].customer)}</p>
          <div className="suggestions">{depositScenarios[scenario].responses.map(([text], i) => <button key={i} className={choice === i ? 'selected' : ''} onClick={() => setChoice(i)}>{tr(text)}</button>)}</div>
          <button className="outline-btn" onClick={() => { setScenario((scenario + 1) % depositScenarios.length); setChoice(null); }}>{tr('Следующий сценарий')} →</button>
          <h4>{tr('Расчётная задача')}</h4><p>{depositCalculations[0].amount} · {depositCalculations[0].rate}% · {depositCalculations[0].months} {tr('мес.')}</p></>
          : <><h3>{tr('Практика CBS')}</h3>
            <label>{tr('Операция')} <select><option>{tr('Запрос клиента')}</option><option>{tr('Запрос информации о продукте')}</option></select></label></>}
      </div>}
    </section></div>;
}

export function MentorAssistant({ language, onNavigate }) {
  const tr = trFor(language);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  function send(text, suggested = false) {
    if (!text.trim()) return;
    const reply = learningMentorReply(text, [0, 1, 2]);
    setMessages(prev => [...prev, { text, reply, suggested }]); setQuestion('');
  }
  return <section className="panel ai-panel mentor-workspace"><div className="ai-orb">✦</div>
    <span className="eyebrow">{tr('ВАШ ЦИФРОВОЙ ПОМОЩНИК')}</span><h2>{tr('Помощник наставника')}</h2>
    <p className="muted">{tr('Подготовьте объяснение или практический пример для подопечного.')}</p>
    <div className="suggestions">{['Кратко объясни материал по депозитам','Дай пример по депозитам','Предложи практику по клиентскому сервису'].map(q =>
      <button key={q} onClick={() => send(q, true)}>{tr(q)}</button>)}</div>
    {messages.map(({ text, reply, suggested }, i) => <article className="demo-answer" key={i}><b>{suggested ? tr(text) : text}</b>
      {reply.type === 'refusal' ? <p>{tr('Я не раскрываю ключи и ответы экзаменов. Могу помочь повторить материал или предложить отдельное упражнение.')}</p>
        : reply.type === 'lesson' && <><b>{tr(trainingModules[reply.index].title)}</b><p>{tr(learning[reply.index][1])}</p>
          <p>{tr(reply.example)}</p><p>{tr(reply.practice)}</p></>}
      <button className="text-link" onClick={() => onNavigate('mentor')}>{tr('Наставничество')} →</button></article>)}
    <form className="ask-row" onSubmit={e => { e.preventDefault(); send(question); }}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder={tr('Напишите вопрос')} />
      <button className="primary-btn">{tr('Отправить')} →</button></form><small className="muted">{tr('Демонстрационный помощник использует учебный каталог.')}</small>
  </section>;
}
