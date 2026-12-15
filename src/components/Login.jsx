import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { demoAccounts, employeeForId, workspaceForRole, accountForEmployee } from '../data/workspaces.js';
import { DEMO_MODE, DEMO_PASSWORD, signInCredentials, signInDemo } from '../data/auth.js';
import { employeeRecords } from '../data/employeeDirectory.js';
import './auth.css';

export function Login({ language, onLanguage, onSignIn }) {
  const tr = value => t(value, language);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const extraAccounts = employeeRecords.filter(p => !demoAccounts.some(a => a.employeeId === p.id) && accountForEmployee(p.id));
  function submit(event) {
    event.preventDefault();
    if (!username.trim() || !password) { setError('Введите имя пользователя и пароль.'); return; }
    const session = signInCredentials(username, password);
    if (!session) { setError(DEMO_MODE ? 'Неверные демо-данные. Корпоративный вход пока не подключён.' : 'Корпоративный вход пока не подключён.'); return; }
    onSignIn(session);
  }
  return <main className="auth-page">
    <header className="auth-header"><span className="brand" translate="no">Mentor<span>Up</span></span>
      <div className="language-switcher" aria-label={tr('Выбрать язык')}>{['ru', 'en'].map(lang =>
        <button key={lang} type="button" className={language === lang ? 'active' : ''} aria-pressed={language === lang} onClick={() => onLanguage(lang)}>{lang.toUpperCase()}</button>)}</div>
    </header>
    <div className="auth-layout">
      <section className="auth-intro"><span className="eyebrow">DEMIRBANK · MentorUp</span>
        <h1>{tr('Корпоративное обучение и наставничество')}</h1>
        <p>{tr('Ваше рабочее пространство для обучения, развития и обмена знаниями.')}</p>
      </section>
      <section className="panel auth-card"><h2>{tr('Вход в MentorUp')}</h2>
        <p className="muted">{tr('Войдите с учётной записью или откройте демонстрационное пространство.')}</p>
        <form className="auth-form" onSubmit={submit} noValidate>
          <label>{tr('Корпоративное имя или email')}<input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} /></label>
          <label>{tr('Пароль')}<span className="password-field"><input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow(v => !v)} aria-pressed={show}>{tr(show ? 'Скрыть' : 'Показать')}</button></span></label>
          {error && <p className="auth-error" role="alert">{tr(error)}</p>}
          <button className="primary-btn" type="submit">{tr('Войти')} <span>→</span></button>
        </form>
        {DEMO_MODE && <div className="auth-demo"><span className="eyebrow">{tr('Демонстрационный режим')}</span>
          <p className="muted">{tr('Синтетические аккаунты для просмотра рабочих мест. Корпоративная аутентификация не подключена.')}</p>
          <div className="demo-account-list">{demoAccounts.map(account => {
            const person = employeeForId(account.employeeId);
            return <button type="button" key={account.employeeId} onClick={() => onSignIn(signInDemo(account.employeeId))}>
              <span><b>{tr(workspaceForRole(account.defaultRole).label)}</b><small>{[person.firstName, person.lastName].filter(Boolean).map(tr).join(' ')}</small></span><span aria-hidden="true">→</span>
            </button>;
          })}</div>
          <details><summary>{tr('Другие демонстрационные профили')}</summary>
            <div className="demo-account-list">{extraAccounts.map(p => <button type="button" key={p.id} onClick={() => onSignIn(signInDemo(p.id))}>
              <span><b>{[p.firstName, p.lastName].filter(Boolean).map(tr).join(' ')}</b><small>{tr(workspaceForRole(accountForEmployee(p.id).defaultRole).label)}</small></span><span>→</span>
            </button>)}</div></details>
          <details><summary>{tr('Данные для демо-входа')}</summary><p>{tr('Имя пользователя указано в данных аккаунтов. Общий демо-пароль')} <code>{DEMO_PASSWORD}</code></p>
            <ul>{demoAccounts.map(a => <li key={a.username}><code>{a.username}</code> · {tr(workspaceForRole(a.defaultRole).label)}</li>)}</ul></details>
        </div>}
        <p className="auth-support">{tr('Нужна помощь? Обратитесь в службу поддержки ИТ банка.')}</p>
      </section>
    </div>
  </main>;
}
