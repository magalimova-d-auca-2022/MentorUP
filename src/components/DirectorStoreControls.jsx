import React, { useState } from 'react';
import { translateText as t } from '../i18n.jsx';
import { directorOrders, directorStock, setDirectorStock, fulfillDirectorOrder } from '../data/branchStore.js';
import { storeProducts } from '../data/storeManagement.js';
import { employeeForId } from '../data/workspaces.js';
import { formatBankDate } from '../data/menteeWorkspace.js';

export function DirectorStoreControls({ session, language, onChanged }) {
  const tr = v => t(v, language);
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState('');
  const orders = directorOrders(session, localStorage);
  function save(id) {
    const ok = setDirectorStock(session, id, Number(quantities[id]), localStorage);
    setMessage(ok ? 'Изменения сохранены в этом браузере.' : 'Не удалось сохранить изменения.');
    if (ok) { setQuantities(q => ({ ...q, [id]: undefined })); onChanged(); }
  }
  return <section className="panel diary-stack"><h3>{tr('Остатки филиала')}</h3>
    {storeProducts.map(([name, , id]) => {
      const stock = directorStock(session, id, localStorage);
      return <form className="quality-price" key={id} onSubmit={e => { e.preventDefault(); save(id); }}>
        <label className="diary-field">{tr(name)} · {stock === null ? tr('Без лимита') : stock}
          <input type="number" min="0" max="100000" step="1" required value={quantities[id] ?? stock ?? ''}
            onChange={e => setQuantities(q => ({ ...q, [id]: e.target.value }))} /></label>
        <button className="outline-btn">{tr('Сохранить')}</button>
      </form>;
    })}
    <h3>{tr('Заказы филиала')}</h3>
    {orders.map(o => <article key={o.id} className="quality-row">
      <b>{[employeeForId(o.employeeId)?.firstName, employeeForId(o.employeeId)?.lastName].filter(Boolean).map(tr).join(' ')}</b>
      <small>{formatBankDate(o.date, language, true)} · {o.products.map(id => tr(storeProducts.find(p => p[2] === id)?.[0] || id)).join(', ')}</small>
      {o.status === 'pending' ? <button className="outline-btn" onClick={() => {
        const ok = fulfillDirectorOrder(session, o.id, localStorage); setMessage(ok ? 'Заказ выполнен.' : 'Не удалось сохранить изменения.'); if (ok) onChanged();
      }}>{tr('Отметить выполненным')}</button> : <span className="pill">{tr('Выполнено')}</span>}
    </article>)}
    {!orders.length && <p className="muted">{tr('Заказов пока нет.')}</p>}
    {message && <p role="status">{tr(message)}</p>}
  </section>;
}
