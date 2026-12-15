import React, { useEffect, useId, useRef, useState } from 'react';
import { accountForEmployee, workspaceForRole } from '../data/workspaces.js';
import { translateText as t } from '../i18n.jsx';
import './role-switcher.css';

export function RoleSwitcher({ actor, session, language, onSelect, onProfile, onLogout, mobile = false }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const menuId = useId();
  const tr = value => t(value, language);
  const roles = accountForEmployee(session.employeeId)?.roles || [];
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const close = action => { setOpen(false); action(); };
  return <div ref={root} className={'role-switcher ' + (mobile ? 'mobile-role-switcher' : 'sidebar-foot')}>
    <button ref={trigger} type="button" className="role-switch-trigger" aria-label={tr('Меню учётной записи')}
      aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen(v => !v)}>
      <span className="avatar small">{tr(actor.firstName)?.[0] || '?'}</span>
      <span className="role-trigger-copy"><b>{[actor.firstName, actor.lastName].filter(Boolean).map(tr).join(' ')}</b><small>{tr(workspaceForRole(session.role).label)}</small></span>
      <span className="role-trigger-chevron" aria-hidden="true">⌃</span>{!mobile && <span className="online-dot" aria-hidden="true" />}
    </button>
    {open && <div id={menuId} className="role-switch-menu">
      {roles.length > 1 && <><div className="role-menu-heading">{tr('Назначенные роли')}</div>
        {roles.map(role => <button type="button" key={role} aria-pressed={session.role === role}
          onClick={() => close(() => onSelect(role))}>{tr(workspaceForRole(role).label)} <span>{session.role === role ? '✓' : ''}</span></button>)}</>}
      <button type="button" onClick={() => close(onProfile)}>{tr('Личный кабинет')} ↗</button>
      <button type="button" className="role-menu-profile" onClick={() => close(onLogout)}>{tr('Выйти')}</button>
    </div>}
  </div>;
}
