import React, { useEffect, useId, useRef, useState } from 'react';
import { workspaceForRole } from '../data/workspaces.js';
import { translateText as t } from '../i18n.jsx';
import './role-switcher.css';

const icons = {
  profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  statistics: <><path d="M4 20h16M7 17v-6m5 6V5m5 12V8"/></>,
  help: <><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8m-8 3h5"/></>,
  logout: <><path d="M10 4H5v16h5m4-12 4 4-4 4m-6-4h10"/></>,
};
function MenuIcon({ name }) {
  return <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
export function SidebarIdentity({ actor, session, language }) {
  const tr = value => t(value, language);
  return <div className="sidebar-foot sidebar-identity">
    <span className="avatar small">{actor.avatar ? <img src={actor.avatar} alt="" /> : tr(actor.firstName)?.[0] || '?'}</span>
    <div className="role-trigger-copy"><b>{[actor.firstName, actor.lastName].filter(Boolean).map(tr).join(' ')}</b>
      <small>{tr(workspaceForRole(session.role).label)}</small></div>
    <span className="online-dot" aria-hidden="true" />
  </div>;
}
export function AccountMenu({ actor, language, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null), trigger = useRef(null);
  const menuId = useId();
  const tr = value => t(value, language);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const close = action => { setOpen(false); action(); };
  const items = [['profile', 'Мой профиль'], ['statistics', 'Моя статистика'], ['help', 'Помощь и обратная связь']];
  return <div ref={root} className="role-switcher header-account">
    <button ref={trigger} type="button" className="role-switch-trigger profile-btn"
      aria-label={tr('Меню учётной записи')} aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen(v => !v)}>
      <span className="avatar">{actor.avatar ? <img src={actor.avatar} alt="" /> : tr(actor.firstName)?.[0] || '?'}</span>
      <span className="profile-name">{language === 'en' ? 'Personal Account' : 'Личный кабинет'}</span>
    </button>
    {open && <div id={menuId} className="role-switch-menu">
      {items.map(([page, label]) => <button key={page} type="button" onClick={() => close(() => onNavigate(page))}><MenuIcon name={page} />{tr(label)}</button>)}
      <button type="button" className="role-menu-profile" onClick={() => close(onLogout)}><MenuIcon name="logout" />{tr('Выйти')}</button>
    </div>}
  </div>;
}

export function SharedHeader({ title, actor, language, points, onLanguage, onNavigate, onLogout }) {
  const tr = value => t(value, language);
  return <header className="topbar">
    <div className="title-wrap"><div className="eyebrow">{tr('DEMIRBANK · ОБУЧЕНИЕ СОТРУДНИКОВ')}</div><h1>{tr(title)}</h1></div>
    <div className="top-actions">
      <div className="language-switcher" aria-label={tr('Выбрать язык')}>{['ru', 'en'].map(lang =>
        <button type="button" key={lang} aria-pressed={language === lang} className={language === lang ? 'active' : ''} onClick={() => onLanguage(lang)}>{lang.toUpperCase()}</button>)}</div>
      <div className="points"><span>✦</span> {points} <small>{tr('бонусов')}</small></div>
      <button type="button" className="store-btn" onClick={() => onNavigate('store')}>DemirStore</button>
      <AccountMenu actor={actor} language={language} onNavigate={onNavigate} onLogout={onLogout} />
    </div>
  </header>;
}
