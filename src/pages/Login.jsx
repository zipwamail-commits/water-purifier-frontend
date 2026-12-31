import { useState } from 'react';
import { api } from '../api.js';
import { values, Field } from '../utils.jsx';
import { sendOtp } from '../firebase.js';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    const data = values(e);
    setError('');
    setBusy(true);
    try {
      if (!confirmation) {
        setConfirmation(await sendOtp(data.mobile));
      } else {
        const result = await confirmation.confirm(data.otp);
        const idToken = await result.user.getIdToken();
        onLogin(await api('login-otp', { idToken }));
      }
    } catch (x) {
      setError(x.message);
    }
    setBusy(false);
  };

  return <div className="auth">
    <section className="hero"><img src="/logo.png" alt="" /><h1>Purifier Admin</h1><p>Pure Water. Pure Trust.</p></section>
    <form onSubmit={submit}>
      <h2>Log in</h2>
      <Field label="Mobile number" name="mobile" inputMode="numeric" pattern="\d{10}" />
      {confirmation && <>
        <Field label="OTP" name="otp" inputMode="numeric" pattern="\d{6}" />
        <button type="button" onClick={() => { setConfirmation(null); setError(''); }}>Change number</button>
      </>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{confirmation ? 'Verify OTP' : 'Login with OTP'}</button>
      <a href="#register">New here? Create an account</a>
    </form>
  </div>;
}