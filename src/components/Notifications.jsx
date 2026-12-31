import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { when } from '../utils.jsx';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const load = () => api('notifications').then(setItems).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  const unread = items.filter(n => !n.read).length;
  return <details className="card">
    <summary>Notifications{unread > 0 && ` (${unread} new)`}</summary>
    {items.map(n => <p key={n.id}>{n.read ? n.message : <b>{n.message}</b>}<br /><small>{when(n.created)}</small></p>)}
    {items.length === 0 && <p>No notifications yet.</p>}
    {unread > 0 && <button onClick={() => api('notifications', {}, 'PATCH').then(load)}>Mark all as read</button>}
  </details>;
}
