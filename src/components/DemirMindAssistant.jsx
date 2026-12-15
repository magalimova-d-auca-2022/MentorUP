import React, { useEffect, useRef, useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { requestDemirMindAnswer } from '../services/demirMind.js';
import '../demirMind.css';

const welcomeKey = 'Здравствуйте! Я DemirMind, ваш ИИ-помощник. Чем могу помочь?';

export function DemirMindAssistant({ language }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([{ id: 'welcome', role: 'assistant', key: welcomeKey }]);
  const messageListRef = useRef(null);
  const nextMessageId = useRef(0);

  useEffect(() => {
    if (open && messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  async function handleSubmit(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || loading) return;

    const id = () => `message-${nextMessageId.current++}`;
    setMessages((current) => [...current, { id: id(), role: 'user', text: message }]);
    setDraft('');
    setLoading(true);
    try {
      const response = await requestDemirMindAnswer(message);
      setMessages((current) => [...current, { id: id(), role: 'assistant', key: response.answerKey, demo: response.mode === 'demo' }]);
    } catch {
      setMessages((current) => [...current, {
        id: id(),
        role: 'assistant',
        key: 'Демо-ответ. Интеграция с DemirMind пока не подключена. Для точных сведений обратитесь к утверждённым материалам банка.',
        demo: true,
      }]);
    } finally {
      setLoading(false);
    }
  }

  return <>
    <button
      className="demirmind-launcher"
      type="button"
      aria-label={t('Открыть чат DemirMind', language)}
      aria-expanded={open}
      onClick={() => setOpen(true)}
    >
      <span aria-hidden="true">?</span>
    </button>

    {open && <section className="demirmind-window" role="dialog" aria-modal="false" aria-labelledby="demirmind-title">
      <header className="demirmind-header">
        <span className="demirmind-mark" aria-hidden="true">✦</span>
        <div className="demirmind-heading">
          <b id="demirmind-title">{t('DemirMind AI', language)}</b>
          <small>{t('ИИ-помощник', language)}</small>
        </div>
        <button className="demirmind-close" type="button" aria-label={t('Закрыть чат DemirMind', language)} onClick={() => setOpen(false)}>×</button>
      </header>

      <div className="demirmind-demo-note">
        <b>{t('Демо-режим', language)}</b>
        <span>{t('Подключение к DemirMind пока не настроено.', language)}</span>
      </div>

      <div className="demirmind-messages" ref={messageListRef} role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map((message) => <article className={`demirmind-message ${message.role}`} key={message.id}>
          {message.demo && <small>{t('Демо-режим', language)}</small>}
          <p>{message.key ? t(message.key, language) : message.text}</p>
        </article>)}
        {loading && <article className="demirmind-message assistant demirmind-typing" aria-label={t('Генерируется ответ...', language)}>
          <span className="demirmind-dots" aria-hidden="true"><i /><i /><i /></span>
          <small>{t('Генерируется ответ...', language)}</small>
        </article>}
      </div>

      <form className="demirmind-form" onSubmit={handleSubmit}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('Задайте свой вопрос...', language)}
          aria-label={t('Сообщение', language)}
          autoComplete="off"
        />
        <button className="primary-btn" type="submit" disabled={!draft.trim() || loading} aria-label={t('Отправить', language)}>
          {t('Отправить', language)} <span aria-hidden="true">→</span>
        </button>
      </form>
    </section>}
  </>;
}
