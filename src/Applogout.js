// Applogout.js — Password Reset page — bilingual
import React, { useState } from 'react';
import { useLanguage } from './LanguageContext';
import './Login.css';

function ResetPassword() {
  const { t, lang } = useLanguage();
  // FIX: the username is no longer free text — it's locked to whoever
  // is currently logged in (localStorage 'user'), so each person can
  // only reset their OWN password, never someone else's, and there's
  // no risk of a typo pointing the reset at the wrong account.
  const currentUser = localStorage.getItem('user') || '';
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    if (newPassword !== confirmPassword) {
      setMessage({
        text: lang === 'fr' ? 'Les mots de passe ne correspondent pas.' : 'Passwords do not match.',
        type: 'error'
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/reset-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Le backend ne modifie plus que le mot de passe — le nom
        // d'utilisateur reste fixe pour ne jamais casser le menu
        // déroulant de connexion (ADMIN / FEES / ACADEMIC).
        body: JSON.stringify({
          current_username: currentUser,
          current_password: oldPassword,
          new_password: newPassword
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({
          text: lang === 'fr' ? '✅ Mot de passe modifié avec succès !' : '✅ Password changed successfully!',
          type: 'success'
        });
        setOldPassword(''); setNewPassword(''); setConfirmPassword('');
      } else {
        setMessage({ text: data.error || data.message || (lang === 'fr' ? 'Erreur' : 'Error'), type: 'error' });
      }
    } catch {
      setMessage({ text: t('cannotConnect'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems:'center',
      minHeight: '100vh', padding: '20px',
      background: '#bfdbfe'
    }}>
      <form onSubmit={handleSubmit} style={{
        background: 'white', color: '#1e293b',
        borderRadius: 16, padding: '48px 44px', maxWidth: 480, width: '100%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)'
      }}>
        <h2 style={{ textAlign: 'center', fontSize: 24, fontWeight: 800 }}>
          🔑 {t('passwordReset')}
        </h2>

        {message.text && (
          <div style={{
            padding: '10px 14px', borderRadius: 8, marginBottom: 16,
            background: message.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: message.type === 'success' ? '#166534' : '#991b1b',
            fontWeight: 600, fontSize: 13, textAlign: 'center'
          }}>{message.text}</div>
        )}

        <div className="user">
          <label>{t('username')}:</label>
          <input
            type="text"
            value={currentUser}
            readOnly
            disabled
            style={{ background: '#f1f5f9', color: '#475569', cursor: 'not-allowed', fontWeight: 700 }}
          />
        </div>

        <div className="password">
          <label>{lang === 'fr' ? 'Ancien mot de passe' : 'Old Password'}:</label>
          <input type="password" value={oldPassword}
            onChange={e => setOldPassword(e.target.value)}
            placeholder={lang === 'fr' ? 'Ancien mot de passe' : 'Old password'} required disabled={loading} />
        </div>

        <div className="password">
          <label>{lang === 'fr' ? 'Nouveau mot de passe' : 'New Password'}:</label>
          <input type="password" value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder={lang === 'fr' ? 'Nouveau mot de passe' : 'New password'} required disabled={loading} />
        </div>

        <div className="password">
          <label>{lang === 'fr' ? 'Confirmer le mot de passe' : 'Confirm Password'}:</label>
          <input type="password" value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder={lang === 'fr' ? 'Confirmer le mot de passe' : 'Confirm password'} required disabled={loading} />
        </div>

        <button type="submit" className="send" disabled={loading}>
          {loading
            ? (lang === 'fr' ? 'Modification...' : 'Updating...')
            : (lang === 'fr' ? 'Changer le mot de passe' : 'Change Password')}
        </button>
      </form>
    </div>
  );
}

export default ResetPassword;