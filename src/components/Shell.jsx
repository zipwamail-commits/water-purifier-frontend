import Notifications from './Notifications.jsx';

export default function Shell({ tabs, tab, setTab, logout, children }) {
  return <div className="shell">
    <nav><b><img src="/logo.png" alt="" />Purifier Admin</b>
      {tabs.map(t => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
      <button onClick={logout}>Log out</button></nav>
    <main><Notifications /><h2>{tab}</h2>{children}</main>
  </div>;
}
