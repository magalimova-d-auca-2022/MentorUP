import React, { useState } from 'react';
import { translateText } from '../i18n.jsx';

export function CbsSimulator({ language, onBack }) {
  const tr = value => translateText(value, language);
  const [operation, setOperation] = useState('account');
  const [completed, setCompleted] = useState(false);
  return <div className="content-stack">
    <button className="back-link" onClick={onBack}>← {tr('Главное меню')}</button>
    <section className="panel">
      <div className="section-head"><h2>{tr('Учебная CBS / 1C')}</h2><span className="pill">{tr('Демо')}</span></div>
      <p className="muted">{tr('Тестовая рабочая среда. Данные не отправляются в банковские системы.')}</p>
      <div className="sim-window" key={language}>
        <div><b>CBS / 1C</b><span>{tr('Учебная среда')}</span></div>
        <label>{tr('Операция')}<select value={operation} onChange={e => { setOperation(e.target.value); setCompleted(false); }}>
          <option value="account">{tr('Открыть счёт')}</option>
          <option value="request">{tr('Запрос клиента')}</option>
          <option value="product">{tr('Запрос информации о продукте')}</option>
        </select></label>
        <p className="muted">{tr('Используйте только демонстрационные данные.')}</p>
        <button className="primary-btn" onClick={() => setCompleted(true)}>{tr('Выполнить шаг симуляции')}</button>
        {completed && <p role="status" className="success-note">{tr('Шаг выполнен в демо-режиме. Данные не отправлены в CBS.')}</p>}
      </div>
      <p className="muted">{tr('Просмотр не изменяет прогресс, результаты и бонусы.')}</p>
    </section>
  </div>;
}
