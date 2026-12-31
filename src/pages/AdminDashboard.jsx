import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { values, when, Field } from '../utils.jsx';
import Shell from '../components/Shell.jsx';
import '../admin.css';

const TABS = ['Dashboard', 'Customers', 'Technicians', 'Requests', 'Pricing & Inventory', 'AMC', 'Tickets', 'Reports'];
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const sum = (list, f = b => b.amount) => list.reduce((s, x) => s + f(x), 0);
const group = (list, key, val = () => 1) => Object.entries(list.reduce((m, x) => ({ ...m, [key(x)]: (m[key(x)] || 0) + val(x) }), {}));
const day = d => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const month = b => new Date(b.slot).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

const tno = c => 'TKT-' + String(c.id).padStart(4, '0');
const TICKET_NEXT = { Open: ['In progress', 'Start work'], 'In progress': ['Resolved', 'Mark resolved'], Resolved: ['Closed', 'Close ticket'] };
const Table = ({ head, rows }) => <div className="card scroll">{rows.length === 0 ? <p>Nothing here yet.</p> :
  <table><tbody><tr>{head.map(h => <th key={h}>{h}</th>)}</tr>{rows.map(([k, ...cells]) => <tr key={k}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>}</div>;
const Bars = ({ title, data, format = String }) => { const max = Math.max(1, ...data.map(d => d[1]));
  return <section className="card"><h3>{title}</h3>{data.length === 0 && <p>No data yet.</p>}
    {data.map(([l, v]) => <div className="bar" key={l}><span>{l}</span><i style={{ width: (v / max) * 55 + '%' }} />{format(v)}</div>)}</section>; };
const Stats = ({ items }) => <div className="stats">{items.map(([k, v]) => <div className="card" key={k}>{k}<strong>{v}</strong></div>)}</div>;
const Edit = ({ value, onSave, ...p }) => <input key={value} defaultValue={value} onBlur={e => e.target.value !== String(value) && onSave(e.target.value)} {...p} />;
const Pick = ({ value, options, onSave, empty }) => <select value={value} onChange={e => onSave(e.target.value)}>
  {empty && <option value="">{empty}</option>}{options.map(o => <option key={o}>{o}</option>)}</select>;

export default function AdminDashboard({ logout }) {
  const [tab, setTab] = useState('Dashboard');
  const [d, setD] = useState({ bookings: [], customers: [], complaints: [], technicians: [], purifiers: [], services: [], parts: [], plans: [], jobParts: [], contracts: [] });
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [ticket, setTicket] = useState(null);
  const fail = e => setMsg(e.message);
  const KEYS = ['bookings:admin/requests', 'customers:admin/customers', 'complaints:tickets', 'technicians:admin/technicians',
    'purifiers:admin/customers/purifiers', 'services:admin/pricing', 'parts:admin/inventory', 'plans:admin/amc/plans', 'jobParts:admin/inventory/consumption', 'contracts:admin/amc/contracts'];
  const load = () => Promise.all(KEYS.map(k => api(k.split(':')[1]))).then(r => setD(Object.fromEntries(KEYS.map((k, i) => [k.split(':')[0], r[i]])))).catch(fail);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  const done = () => { setMsg('Saved'); load(); };
  const put = (path, body) => api(path, body, 'PATCH').then(done).catch(fail);
  const add = path => e => { e.preventDefault(); const f = e.target; api(path, values(e)).then(() => { f.reset(); done(); }).catch(fail); };
  const status = (b, ch) => put('admin/requests/' + b.id, { ...b, ...ch });
const extra = (b, ch) => put('admin/requests/' + b.id + '/details', { ...b, ...ch });

  const { customers, complaints, technicians, purifiers, services, parts, plans, jobParts, contracts } = d;
  const bookings = d.bookings.map(b => ({ ...b, base: b.amount, amount: b.amount + b.extra - b.discount + sum(jobParts.filter(j => j.booking_id === b.id), j => j.qty * j.unit_price) }));
  const completed = bookings.filter(b => b.status === 'Completed');
  const paid = bookings.filter(b => b.payment_status === 'Paid');
  const unpaid = completed.filter(b => b.payment_status !== 'Paid');
  const activeTech = technicians.filter(t => t.active);
  const lowParts = parts.filter(p => p.stock <= p.min_stock);
  const monthly = group([...paid].sort((a, b) => new Date(a.slot) - new Date(b.slot)), month, b => b.amount).slice(-6);
  const openJobs = t => bookings.filter(b => b.technician === t.name && ['Pending', 'Confirmed'].includes(b.status)).length;
  const expiry = b => { const x = new Date(b.slot); x.setFullYear(x.getFullYear() + 1); return x; };

  const showInvoice = b => setInvoice(b.id);

  const requests = list => <Table head={['Request', 'Customer', 'Service', 'Slot and address', 'Priority', 'Status', 'Technician', 'Payment', 'Admin notes']}
    rows={list.map(b => [b.id, <>#{b.id}<br />{b.customer}<br />{b.mobile}</>, <>{b.service}<br />{b.purifier}</>, <>{when(b.slot)}<br />{b.address}</>,
      <Pick value={b.priority} options={['Low', 'Normal', 'High']} onSave={v => extra(b, { priority: v })} />,
      <>{b.status === 'Pending' && <p><button onClick={() => status(b, { status: 'Confirmed' })}>Accept</button> <button className="link" onClick={() => status(b, { status: 'Cancelled' })}>Reject</button></p>}
        <Pick value={b.status} options={['Pending', 'Confirmed', 'Completed', 'Cancelled']} onSave={v => status(b, { status: v })} /></>,
      <Pick value={b.technician} empty="Not assigned" options={activeTech.map(t => t.name)} onSave={v => status(b, { technician: v })} />,
      <>{money(b.amount)}<br /><Pick value={b.payment_status} options={['Unpaid', 'Paid']} onSave={v => extra(b, { payment_status: v })} />
        <Pick value={b.payment_method} empty="Method" options={['UPI', 'Card', 'Cash']} onSave={v => extra(b, { payment_method: v })} />
        <button className="link" onClick={() => showInvoice(b)}>Invoice</button></>,
      <Edit value={b.notes} placeholder="Add note" onSave={v => extra(b, { notes: v })} />])} />;

  return <div className="admin"><Shell tabs={TABS} tab={tab} setTab={t => { setTab(t); setMsg(''); }} logout={logout}>
    {msg && <p role="status">{msg}</p>}
    {(() => { const b = bookings.find(x => x.id === invoice); if (!b) return null;
      const gst = services.find(x => x.name === b.service)?.gst || 0, tax = Math.round(b.amount * gst / 100), used = jobParts.filter(j => j.booking_id === b.id);
      return <section className="card invoice"><h3>Invoice INV-{String(b.id).padStart(4, '0')}</h3>
        <p><span>Customer</span>{b.customer}, {b.mobile}</p><p><span>Request</span>#{b.id}, {b.address}</p><p><span>{b.service} ({b.purifier})</span>{money(b.base)}</p>
        {used.map(j => <p key={j.id}><span>{j.part} × {j.qty}</span>{money(j.qty * j.unit_price)}</p>)}
        <p><span>Extra / labour charges</span><Edit type="number" min="0" value={b.extra} onSave={v => extra(b, { extra: v })} /></p>
        <p><span>Reason</span><Edit value={b.extra_reason} onSave={v => extra(b, { extra_reason: v })} /></p>
        <p><span>Discount</span><Edit type="number" min="0" value={b.discount} onSave={v => extra(b, { discount: v })} /></p>
        <p><span>Subtotal</span>{money(b.amount)}</p><p><span>GST {gst}%</span>{money(tax)}</p><p><b>Grand total</b><b>{money(b.amount + tax)}</b></p>
        <p><span>Payment</span>{b.payment_status} {b.payment_method}</p><p><span>Transaction reference</span><Edit value={b.txn_ref} onSave={v => extra(b, { txn_ref: v })} /></p>
        <form onSubmit={e => { const f = e.target; e.preventDefault(); api('admin/requests/' + b.id + '/parts', values(e)).then(() => { f.reset(); done(); }).catch(fail); }}>
          <label>Part used<select name="part_id">{parts.map(p => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}</select></label>
          <Field label="Quantity" name="qty" type="number" min="1" defaultValue="1" /><button>Add part</button></form>
        <button onClick={() => window.print()}>Print</button> <button className="link" onClick={() => setInvoice(null)}>Close</button></section>; })()}

    {tab === 'Dashboard' && <><Stats items={[['Total customers', customers.length], ['Registered purifiers', purifiers.length], ['Total bookings', bookings.length],
      ['Pending bookings', bookings.filter(b => b.status === 'Pending').length], ['Assigned jobs', bookings.filter(b => b.technician && ['Pending', 'Confirmed'].includes(b.status)).length],
      ['Completed jobs', completed.length], ['Revenue (paid)', money(sum(paid))], ['Pending payments', money(sum(unpaid))],
      ['Active technicians', activeTech.length], ['Open tickets', complaints.filter(c => c.status !== 'Resolved').length]]} />
      {lowParts.length > 0 && <p className="card" role="alert">Low stock: {lowParts.map(p => `${p.name} (${p.stock})`).join(', ')}</p>}
      <div className="two"><Bars title="Monthly revenue" data={monthly} format={money} /><Bars title="Jobs by technician" data={group(completed.filter(b => b.technician), b => b.technician)} /></div>
      <h3>Recent requests</h3>{requests([...bookings].sort((a, b) => b.id - a.id).slice(0, 5))}</>}


    {tab === 'Customers' && <><input aria-label="Search customers" placeholder="Search by name or mobile" value={search} onChange={e => setSearch(e.target.value)} />
      <Table head={['Customer ID', 'Name', 'Mobile', 'Email', 'City', 'PIN', 'Purifiers', 'Bookings', 'Paid', 'AMC', 'Account']} rows={customers.filter(c => (c.name + c.mobile).toLowerCase().includes(search.toLowerCase())).map(c => {
        const upd = ch => put('admin/customers/' + c.id, { ...c, ...ch }), mine = bookings.filter(b => b.mobile === c.mobile);
        return [c.id, 'CUS-' + String(c.id).padStart(4, '0'), c.name, c.mobile, <Edit value={c.email || ''} onSave={v => upd({ email: v })} />, <Edit value={c.city} onSave={v => upd({ city: v })} />, <Edit value={c.pin} onSave={v => upd({ pin: v })} />,
          purifiers.filter(p => p.user_id === c.id).map(p => p.brand + ' ' + p.model).join(', '), mine.length, money(sum(mine.filter(b => b.payment_status === 'Paid'))),
          contracts.filter(a => a.user_id === c.id).length, <Pick value={c.active ? 'Active' : 'Blocked'} options={['Active', 'Blocked']} onSave={v => upd({ active: v === 'Active' })} />]; })} /></>}


    {tab === 'Technicians' && <><form className="card" onSubmit={add('admin/technicians')}><Field label="Name" name="name" /><Field label="Mobile" name="mobile" pattern="\d{10}" />
      {['email', 'area', 'pins', 'skills', 'hours', 'weekly_off', 'joined'].map(k => <label key={k}>{k.replace('_', ' ')}<input name={k} type={k === 'joined' ? 'date' : 'text'} /></label>)}
      <label>Role in area<select name="rank"><option value="">Normal</option><option>Primary</option><option>Backup</option></select></label><button>Add technician</button></form>
      <Table head={['Technician', 'Mobile', 'Email', 'Area', 'PIN codes', 'Skills', 'Hours', 'Weekly off', 'Joined', 'Role', 'Status', 'Open jobs']} rows={technicians.map(t => {
        const upd = ch => put('admin/technicians/' + t.id, { ...t, ...ch });
        return [t.id, t.name, t.mobile, ...['email', 'area', 'pins', 'skills', 'hours', 'weekly_off', 'joined'].map(k => <Edit key={k} value={t[k]} onSave={v => upd({ [k]: v })} />),
          <Pick value={t.rank} empty="Normal" options={['Primary', 'Backup']} onSave={v => upd({ rank: v })} />,
          <Pick value={t.active ? 'Active' : 'Inactive'} options={['Active', 'Inactive']} onSave={v => upd({ active: v === 'Active' })} />, openJobs(t)]; })} />
      <h3>Area wise</h3><Table head={['Area', 'Primary', 'Backup', 'Open jobs', 'Open tickets']} rows={[...new Set(activeTech.map(t => t.area || 'No area'))].map(a => {
        const ts = activeTech.filter(t => (t.area || 'No area') === a);
        return [a, a, ts.filter(t => t.rank === 'Primary').map(t => t.name).join(', '), ts.filter(t => t.rank === 'Backup').map(t => t.name).join(', '), sum(ts, openJobs),
          complaints.filter(c => c.area === a && c.status !== 'Resolved').length]; })} /></>}

    {tab === 'Requests' && requests(bookings)}


    {tab === 'Pricing & Inventory' && <><h3>Service pricing</h3>
      <form className="card" onSubmit={add('admin/pricing')}><Field label="Service name" name="name" /><Field label="Base price (₹)" name="price" type="number" min="0" /><button>Add service</button></form>
      <Table head={['Service', 'Category', 'Description', 'Duration', 'Base ₹', 'Labour ₹', 'GST %', 'Emergency ₹', 'Status']} rows={services.map(s => {
        const upd = ch => put('admin/pricing/' + s.id, { ...s, ...ch });
        return [s.id, s.name, ...['category', 'description', 'duration'].map(k => <Edit key={k} value={s[k]} onSave={v => upd({ [k]: v })} />),
          ...['price', 'labour', 'gst', 'emergency'].map(k => <Edit key={k} type="number" min="0" value={s[k]} onSave={v => upd({ [k]: v })} />),
          <Pick value={s.active ? 'Active' : 'Inactive'} options={['Active', 'Inactive']} onSave={v => upd({ active: v === 'Active' })} />]; })} />
      <h3>Spare parts inventory</h3>
      <form className="card" onSubmit={add('admin/inventory')}>{[['name', 'Part name'], ['sku', 'SKU'], ['brand', 'Brand'], ['category', 'Category'], ['supplier', 'Supplier / warehouse']].map(([k, l]) => <label key={k}>{l}<input name={k} required={k === 'name'} /></label>)}
        {[['purchase_price', 'Purchase price'], ['price', 'Selling price'], ['stock', 'Stock'], ['min_stock', 'Minimum stock']].map(([k, l]) => <Field key={k} label={l} name={k} type="number" min="0" />)}<button>Save part</button></form>
      <Table head={['Part', 'SKU', 'Brand', 'Category', 'Supplier', 'Purchase ₹', 'Selling ₹', 'Stock', 'Minimum', 'Status']} rows={parts.map(p => {
        const upd = ch => api('admin/inventory', { ...p, ...ch }).then(done).catch(fail);
        return [p.id, p.name, ...['sku', 'brand', 'category', 'supplier'].map(k => <Edit key={k} value={p[k]} onSave={v => upd({ [k]: v })} />),
          ...['purchase_price', 'price', 'stock', 'min_stock'].map(k => <Edit key={k} type="number" min="0" value={p[k]} onSave={v => upd({ [k]: v })} />), p.stock <= p.min_stock ? 'Low stock' : 'In stock']; })} />
      <h3>Parts consumption</h3><Table head={['Request', 'Part', 'Quantity', 'Technician']} rows={jobParts.map(j => [j.id, '#' + j.booking_id, j.part, j.qty, j.technician])} /></>}


    {tab === 'AMC' && <><h3>AMC plans</h3><form className="card" onSubmit={add('admin/amc/plans')}><Field label="Plan name" name="name" />
      <label>Duration<select name="months"><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
      <Field label="Price (₹)" name="price" type="number" min="0" /><Field label="Included visits" name="visits" type="number" min="0" /><label>Coverage<input name="coverage" /></label><button>Save plan</button></form>
      <Table head={['Plan', 'Duration', 'Price', 'Visits', 'Coverage']} rows={plans.map(p => [p.id, p.name, p.months + ' months', money(p.price), p.visits, p.coverage])} />
      <h3>New AMC contract</h3><form className="card" onSubmit={add('admin/amc/contracts')}><label>Customer<select name="user_id">{customers.map(c => <option key={c.id} value={c.id}>{c.name}, {c.mobile}</option>)}</select></label>
        <label>Purifier<select name="purifier_id">{purifiers.map(p => <option key={p.id} value={p.id}>{(customers.find(c => c.id === p.user_id)?.name || '') + ': ' + p.brand + ' ' + p.model}</option>)}</select></label>
        <label>Plan<select name="plan_id">{plans.map(p => <option key={p.id} value={p.id}>{p.name}, {p.months} months</option>)}</select></label><Field label="Start date" name="start_date" type="date" /><button>Create contract</button></form>
      <Table head={['AMC ID', 'Customer', 'Purifier', 'Plan', 'Start', 'End', 'Visits used / left', 'Status', 'Payment', 'Actions']} rows={contracts.map(a => {
        const left = Math.ceil((new Date(a.end_date) - Date.now()) / 864e5);
        return [a.id, 'AMC-' + a.id, <>{a.customer}<br />{a.mobile}</>, a.purifier, a.plan, day(a.start_date), day(a.end_date), `${a.visits_used} / ${a.visits_total - a.visits_used}`,
          left < 0 ? 'Expired' : left <= 30 ? `Expires in ${left} days` : 'Active', <Pick value={a.payment_status} options={['Unpaid', 'Paid']} onSave={v => put('admin/amc/contracts/' + a.id, { payment_status: v })} />,
          <><button onClick={() => put('admin/amc/contracts/' + a.id, { visit: true })}>Visit done</button> <button className="link" onClick={() => api('admin/amc/remind/' + a.user_id, {}).then(done).catch(fail)}>Remind</button></>]; })} /></>}

    {tab === 'Tickets' && <><form className="card" onSubmit={add('tickets')}><label>Customer<select name="user_id">{customers.map(c => <option key={c.id} value={c.id}>{c.name}, {c.mobile}</option>)}</select></label>
      <label>Category<select name="category">{['Complaint', 'Repeat Issue', 'Billing', 'AMC'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Priority<select name="priority" defaultValue="Normal">{['Low', 'Normal', 'High'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Area<input name="area" /></label><label>Request / AMC ID<input name="request_id" type="number" min="1" /></label><label>Due date<input name="due" type="date" /></label>
      <Field label="Description" name="message" /><button>Raise ticket</button></form>
      {(() => { const c = complaints.find(x => x.id === ticket); if (!c) return null;
        const upd = ch => put('tickets/' + c.id, { ...c, ...ch }), next = TICKET_NEXT[c.status];
        const step = c.status === 'Closed' ? 4 : c.status === 'Resolved' ? 3 : c.status === 'In progress' ? 2 : c.assigned_to ? 1 : 0;
        const techs = activeTech.filter(t => !c.area || t.area === c.area);
        return <section className="card"><h3>{tno(c)}: {c.category}</h3>
          <p>{['Raised', 'Assigned', 'In progress', 'Resolved', 'Closed'].map((l, i) => <span key={l}>{i > 0 && ' › '}{i <= step ? <b>{l}</b> : l}</span>)}</p>
          <p>Customer: {c.name}, {c.mobile}<br />Purifier: {purifiers.filter(p => p.user_id === c.user_id).map(p => p.brand + ' ' + p.model).join(', ') || '-'}<br />
            Request / AMC: {c.request_id ? '#' + c.request_id : '-'}<br />Area: {c.area || '-'}, Due: {c.due || '-'}, Raised: {day(c.created)}</p>
          <p><b>Description:</b> {c.message}</p>
          <label>Priority<Pick value={c.priority} options={['Low', 'Normal', 'High']} onSave={v => upd({ priority: v })} /></label>
          <label>Assigned to<Pick value={c.assigned_to} empty="Unassigned" options={(techs.length ? techs : activeTech).map(t => t.name)} onSave={v => upd({ assigned_to: v })} /></label>
          {c.status === 'Closed' ? <p>Resolution: {c.notes}</p> : <form onSubmit={e => { e.preventDefault(); upd({ notes: e.target.notes.value, status: e.nativeEvent.submitter.value }); }}>
            <label>Resolution notes<input name="notes" key={c.id + c.notes} defaultValue={c.notes} placeholder="What was done to fix it?" /></label>
            <button value={c.status}>Save notes</button>{next && <button value={next[0]}>{next[1]}</button>}</form>}
          {c.feedback && <p>Customer feedback: {c.feedback}</p>}
          <button className="link" onClick={() => setTicket(null)}>Hide details</button></section>; })()}
      <Table head={['Ticket No', 'Customer', 'Category', 'Area', 'Request / AMC', 'Due', 'Priority', 'Assigned to', 'Status', 'Details']} rows={complaints.map(c =>
        [c.id, tno(c), <>{c.name}<br />{c.mobile}</>, c.category, c.area, c.request_id ? '#' + c.request_id : '', c.due, c.priority, c.assigned_to || '-', c.status,
          <button onClick={() => setTicket(c.id)}>Open</button>])} /></>}

    {tab === 'Reports' && <><Stats items={[['Total revenue', money(sum(paid))], ['Pending payments', money(sum(unpaid))], ['Completed jobs', completed.length],
      ['Average bill', money(sum(completed) / (completed.length || 1))]]} />
      <div className="two"><Bars title="Revenue by month" data={monthly} format={money} /><Bars title="Revenue by service" data={group(paid, b => b.service, b => b.amount)} format={money} />
        <Bars title="Service requests by status" data={group(bookings, b => b.status)} /><Bars title="Completed jobs by technician" data={group(completed.filter(b => b.technician), b => b.technician)} /></div>
      <h3>Pending payments</h3><Table head={['Request', 'Customer', 'Service', 'Amount']} rows={unpaid.map(b => [b.id, '#' + b.id, b.customer, b.service, money(b.amount)])} />
      <h3>Inventory report</h3><Table head={['Part', 'Stock', 'Minimum', 'Status']} rows={parts.map(p => [p.id, p.name, p.stock, p.min_stock, p.stock <= p.min_stock ? 'Low stock' : 'In stock'])} /></>}
  </Shell></div>;
}
