import React from 'react';
import { translateText as t } from '../i18n.jsx';

export function WelcomeBanner({ language, name, label, description, actionLabel, onAction }) {
  const tr = value => t(value, language);
  return <section className="hero">
    <div className="hero-pattern" />
    <div className="hero-copy">
      <span className="hero-label">{tr(label)}</span>
      <h2>{tr('Добро пожаловать,')}<br />{name}</h2>
      <p>{tr(description)}</p>
      <button className="hero-btn" onClick={onAction}>{tr(actionLabel)} <span>→</span></button>
    </div>
    <div className="hero-art" aria-hidden="true">
      <div className="art-ring ring-one" /><div className="art-ring ring-two" />
      <div className="art-card"><span>✦</span><b>{tr('Знания')}<br />{tr('открывают')}<br />{tr('возможности')}</b></div>
    </div>
  </section>;
}
