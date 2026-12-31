import { useState } from 'react';
import { api } from '../api.js';
import { values, Field } from '../utils.jsx';
import { sendOtp } from '../firebase.js';

export default function Register({ onLogin }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // details + OTP confirmation
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    const data = values(e);
    setError('');
    setBusy(true);
    try {
      if (!pending) {
        const confirmation = await sendOtp(data.mobile);
        setPending({ name: data.name, mobile: data.mobile, confirmation });
      } else {
        const result = await pending.confirmation.confirm(data.otp);
        const idToken = await result.user.getIdToken();
        try {
          onLogin(await api('register', { name: pending.name, idToken }));
        } catch (x) {
          setPending(null); // used OTP cannot be confirmed again
          throw x;
        }
      }
    } catch (x) {
      setError(x.message);
    }
    setBusy(false);
  };

  return <div className="auth">
    <section className="hero"><img src="/logo.png" alt="" /><h1>Purifier Admin</h1><p>Pure Water. Pure Trust.</p></section>
    <form onSubmit={submit}>
      <h2>Create account</h2>
      <Field label="Full name" name="name" />
      <Field label="Mobile number" name="mobile" inputMode="numeric" pattern="\d{10}" />
      {pending && <>
        <p>OTP sent to +91 {pending.mobile}</p>
        <Field label="OTP" name="otp" inputMode="numeric" pattern="\d{6}" />
        <button type="button" onClick={() => setPending(null)}>Change details</button>
      </>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{pending ? 'Verify and register' : 'Send OTP'}</button>
      <a href="#login">I already have an account</a>
    </form>
  </div>;
}