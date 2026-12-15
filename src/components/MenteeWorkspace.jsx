import React, { useState } from 'react';
import { translateText } from '../i18n.jsx';
import { formatBankDate } from '../data/menteeWorkspace.js';
import { learning, trainingModules } from '../data/learningModules.js';
import { learningMentorReply } from '../services/learningMentor.js';
import './mentee-workspace.css';

const fullName = (person, language) => [person?.firstName, person?.lastName].filter(Boolean)
  .map(part => translateText(part, language)).join(' ');

function MentorContact({ mentor, language }) {
  const tr = value => translateText(value, language);
  if (!mentor) return <p className="muted">{tr('Наставник пока не назначен.')}</p>;
  const contact = mentor.corporateContact || mentor.contactInformation || mentor.email;
  const details = typeof contact === 'string' ? contact : [contact?.email, contact?.phone].filter(Boolean).join(' · ');
  return <><strong>{fullName(mentor, language)}</strong><span>{tr(mentor.position)}</span>
    {details && <small>{details}</small>}</>;
}

export function MenteeDashboardExtras({ model, language, onNavigate }) {
  if (!model) return null;
  const tr = value => translateText(value, language);
  return <section className="panel mentee-overview">
    <div className="section-head"><div><span className="eyebrow">{tr('АДАПТАЦИЯ')}</span><h2>{tr('Ваше наставничество')}</h2></div></div>
    <div className="mentee-overview-grid">
      <div><small>{tr('Ваш наставник')}</small><MentorContact mentor={model.mentor} language={language} /></div>
      <div><small>{tr('Текущий этап адаптации')}</small><strong>{tr(model.stage || 'Адаптация завершена')}</strong>
        <button className="text-link" onClick={() => onNavigate('plan')}>{tr('Открыть план обучения')} →</button></div>
    </div>
  </section>;
}

export function MenteeFeedbackSchedule({ schedule, language, onNavigate }) {
  if (!schedule) return null;
  const tr = value => translateText(value, language);
  return <section className="panel mentee-overview">
    <div className="section-head"><h2>{tr('Следующая обратная связь')}</h2></div>
    <p className="muted">{formatBankDate(schedule.due, language)}</p>
    <button className="text-link" onClick={() => onNavigate('help')}>{tr('Помощь и обратная связь')} →</button>
  </section>;
}

export function MenteeLearningMentor({ language, completed, onOpen }) {
  const tr = value => translateText(value, language);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  function send(value) {
    const text = value.trim();
    if (!text) return;
    setMessages(previous => [...previous, { text, reply: learningMentorReply(text, completed) }]);
    setQuestion('');
  }
  return <section className="panel ai-panel mentee-mentor">
    <div className="ai-orb">✦</div><span className="eyebrow">{tr('ВАШ ЦИФРОВОЙ ПОМОЩНИК')}</span>
    <h2>{tr('Учебный помощник')}</h2><p className="muted">{tr('Попросите объяснение, пример или дополнительное упражнение по доступным материалам.')}</p>
    <div className="suggestions">{['Кратко объясни мой текущий модуль', 'Дай пример по депозитам', 'Предложи практику по клиентскому сервису'].map(prompt =>
      <button key={prompt} onClick={() => send(prompt)}>{tr(prompt)}</button>)}</div>
    <div className="mentee-chat" aria-live="polite">{messages.map(({ text, reply }, index) => <article className="demo-answer" key={index}>
      <b>{text}</b>
      {reply.type === 'refusal' ? <p>{tr('Я не раскрываю ключи и ответы экзаменов. Могу помочь повторить материал или предложить отдельное упражнение.')}</p>
        : reply.type === 'locked' ? <p>{tr('Этот модуль пока закрыт. Сначала завершите предыдущий модуль.')}</p>
        : reply.type === 'lesson' && <>
          <p><b>{tr(trainingModules[reply.index].title)}</b></p><p>{tr(learning[reply.index][1])}</p>
          <p><b>{tr('Пример')}</b> · {tr(reply.example)}</p><p><b>{tr('Дополнительная практика')}</b> · {tr(reply.practice)}</p>
          <button className="text-link" onClick={() => onOpen(reply.index, 'learning')}>{tr('Открыть материалы')} →</button>
        </>}
    </article>)}</div>
    <form className="ask-row" onSubmit={event => { event.preventDefault(); send(question); }}>
      <input value={question} onChange={event => setQuestion(event.target.value)} placeholder={tr('Напишите вопрос')} aria-label={tr('Напишите вопрос')} />
      <button className="primary-btn">{tr('Отправить')} →</button>
    </form><small className="muted">{tr('Демонстрационный помощник использует учебный каталог.')}</small>
  </section>;
}
