import './Login.css';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

// NEW: since each of the 3 accounts corresponds 1-to-1 with a role
// (USER_NAME = 'ADMIN' / 'FEES' / 'ACADEMIC' in the DB), the login
// screen now offers them as a dropdown instead of free text — this
// avoids typos and makes it obvious which "hat" someone is logging in
// as. If you later rename the accounts in the DB, just update the
// `value` fields below to match the new USER_NAME.
const USER_OPTIONS = [
  { value: 'ADMIN',    fr: 'Administrateur', en: 'Administrator' },
  { value: 'FEES',     fr: 'Frais',          en: 'Fees' },
  { value: 'ACADEMIC', fr: 'Académique',     en: 'Academic' },
];

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage]   = useState('');
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();
  const { lang, toggleLanguage } = useLanguage();

  // bilingual labels — default French
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setMessage('');
    try {
      const response = await fetch('http://localhost:8000/api/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (data.success) {
        localStorage.setItem('user', username);
        const role = data.role || username;
        localStorage.setItem('userRole', role);
        // Fees manager has no Dashboard access anymore — the Fees page
        // is their home directly, since it already covers everything
        // they need. Admin and Academic still land on the Dashboard.
        navigate(role === 'FEES' ? '/fees' : '/dashboard');
      } else {
        setMessage(data.message || lbl('Identifiants incorrects.', 'Invalid credentials.'));
      }
    } catch {
      setMessage(lbl('Impossible de se connecter au serveur.', 'Cannot connect to server.'));
    } finally { setLoading(false); }
  };

  return (
    <div className="App">
      <form onSubmit={handleSubmit}>

        <div className="login-header">
          <h2>{lbl('Connexion', 'Log In')}</h2>
          <button
            type="button"
            className="lang-toggle"
            onClick={() => toggleLanguage()}>
            🌐 {lang === 'fr' ? 'EN' : 'FR'}
          </button>
        </div>

        {message && (
          <div style={{ background:'#fee2e2', color:'#991b1b', padding:'10px 14px', borderRadius:8, marginBottom:16, fontSize:13, fontWeight:600 }}>
            ❌ {message}
          </div>
        )}

        <div className="user">
          <label htmlFor="username">
            {lbl('Se connecter en tant que', 'Log in as')}
          </label>
          <select
            id="username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            disabled={loading}
            autoComplete="username"
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 8,
              border: '1px solid #cbd5e1', fontSize: 14, background: 'white',
              cursor: 'pointer'
            }}
          >
            <option value="" disabled>
              {lbl('-- Choisir un profil --', '-- Choose a profile --')}
            </option>
            {USER_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>
                {lbl(opt.fr, opt.en)}
              </option>
            ))}
          </select>
        </div>

        <div className="password">
          <label htmlFor="password">
            {lbl('Mot de passe', 'Password')}
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder={lbl('Entrer le mot de passe', 'Enter password')}
            required
            disabled={loading}
            autoComplete="current-password"
          />
        </div>

        <button type="submit" className="send" disabled={loading}>
          {loading ? lbl('Connexion...', 'Logging in...') : lbl('Se connecter', 'Log In')}
        </button>

        

      </form>
    </div>
  );
}

export default Login;
