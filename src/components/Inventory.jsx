import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { values, Field } from '../utils.jsx';

export default function Inventory() {
  const [parts, setParts] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => api('admin/parts').then(setParts).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const save = part => api('admin/parts', part).then(() => { setMsg('Saved ' + part.name); load(); }).catch(e => setMsg(e.message));
  return <>
    {msg && <p role="status">{msg}</p>}
    <form className="card" onSubmit={e => { save(values(e)); e.target.reset(); }}>
      <Field label="Part name" name="name" /><Field label="Stock" name="stock" type="number" min="0" />
      <Field label="Low stock level" name="min_stock" type="number" min="0" /><Field label="Price (₹)" name="price" type="number" min="0" />
      <button>Save part</button></form>
    <div className="card scroll"><table><tbody><tr><th>Part</th><th>Stock</th><th>Price (₹)</th><th>Availability</th></tr>
      {parts.map(p => <tr key={p.id}><td>{p.name}</td>
        {['stock', 'price'].map(k => <td key={k}><input type="number" min="0" aria-label={p.name + ' ' + k} key={p[k]} defaultValue={p[k]}
          onBlur={e => e.target.value !== String(p[k]) && save({ ...p, [k]: e.target.value })} /></td>)}
        <td className={p.stock <= p.min_stock ? 'Cancelled' : 'Completed'}>{p.stock === 0 ? 'Out of stock' : p.stock <= p.min_stock ? 'Low stock' : 'In stock'}</td></tr>)}
    </tbody></table></div>
  </>;
}
