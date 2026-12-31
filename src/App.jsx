import { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('purifier')));
  const [page, setPage] = useState(location.hash);
  useEffect(() => {
    const change = () => setPage(location.hash);
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  const login = u => { localStorage.setItem('purifier', JSON.stringify(u)); setUser(u); location.hash = 'dashboard'; };
  const logout = () => { localStorage.removeItem('purifier'); setUser(null); location.hash = 'login'; };
  if (!user) return page === '#register' ? <Register onLogin={login} /> : <Login onLogin={login} />;
  return user.role === 'admin' ? <AdminDashboard logout={logout} /> : <CustomerDashboard user={user} logout={logout} />;
}
