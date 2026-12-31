import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { values, when, Field } from '../utils.jsx';
import Shell from '../components/Shell.jsx';

export default function Customer({ user, logout }) {
  const [tab, setTab] = useState('Book service');
  const [data, setData] = useState({ services: [], purifiers: [], bookings: [], complaints: [] });
  const [msg, setMsg] = useState('');
  const load = () => Promise.all(['services', 'purifiers', 'bookings', 'tickets'].map(p => api(p)))
    .then(([services, purifiers, bookings, complaints]) => setData({ services, purifiers, bookings, complaints })).catch(e => setMsg(e.message));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  const send = (path, ok) => e => { const form = e.target; api(path, values(e))
    .then(() => { setMsg(ok); form.reset(); load(); }).catch(x => setMsg(x.message)); };
  return <Shell tabs={['Book service', 'My purifiers', 'My bookings', 'Complaints']} tab={tab} setTab={t => { setTab(t); setMsg(''); }} logout={logout}>
    {msg && <p role="status">{msg}</p>}
    {tab === 'Book service' && (data.purifiers.length === 0 ? <p>Hi {user.name}, add your purifier in “My purifiers” to book a service.</p> :
      <form className="card" onSubmit={send('bookings', 'Service booked')}>
        <label>Purifier<select name="purifier_id">{data.purifiers.map(p => <option key={p.id} value={p.id}>{p.brand} {p.model}</option>)}</select></label>
        <label>Service<select name="service_id">{data.services.map(s => <option key={s.id} value={s.id}>{s.name}, ₹{s.price}</option>)}</select></label>
        <Field label="Date and time" name="slot" type="datetime-local" />
        <Field label="Address" name="address" />
        <button>Book service</button>
      </form>)}
    {tab === 'My purifiers' && <>
      <form className="card" onSubmit={send('purifiers', 'Purifier added')}>
        <Field label="Brand" name="brand" /><Field label="Model" name="model" /><button>Add purifier</button></form>
      {data.purifiers.map(p => <p className="card" key={p.id}>{p.brand} {p.model}</p>)}</>}
    {tab === 'My bookings' && (data.bookings.length === 0 ? <p>No bookings yet.</p> : data.bookings.map(b =>
      <article className="card" key={b.id}><b>{b.service}</b> <span className={b.status}>{b.status}</span>
        <p>{b.purifier}, {when(b.slot)}, ₹{b.amount}</p>{b.technician && <p>Technician: {b.technician}</p>}</article>))}
    {tab === 'Complaints' && <><form className="card" onSubmit={send('tickets', 'Complaint sent')}><Field label="What is the problem?" name="message" /><button>Send complaint</button></form>
      {data.complaints.map(c => <article className="card" key={c.id}><b>TKT-{String(c.id).padStart(4, '0')}</b> <span className={['Resolved', 'Closed'].includes(c.status) ? 'Completed' : 'Pending'}>{c.status}</span>
        <p>{c.message}</p>{c.notes && <p>Resolution: {c.notes}</p>}
        {c.status === 'Resolved' && <form onSubmit={e => { e.preventDefault(); api('tickets/' + c.id + '/close', values(e)).then(() => { setMsg('Ticket closed'); load(); }).catch(x => setMsg(x.message)); }}>
          <label>Feedback (optional)<input name="feedback" /></label><button>Confirm and close</button></form>}</article>)}</>}
  </Shell>;
}
