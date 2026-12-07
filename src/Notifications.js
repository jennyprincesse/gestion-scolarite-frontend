// Notifications.js — Admin-only activity feed. Shows every create/
// update/delete made by the Fees and Academic accounts, including the
// academic year they were working in at the time, so the Admin always
// knows what happened even if currently working in a different year.
import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from './LanguageContext';

// FIX (item #8 — language mixing): entity_label/details coming from the
// backend are now just raw values (a name, a matricule, a mark) — never
// pre-written sentences. The actual bilingual sentence is assembled
// here, per entity_type and action, so it's always fully in the
// language currently selected, never a mix of a translated verb with a
// hardcoded-French fragment.
const MESSAGE_TEMPLATE = {
  student: {
    CREATE: { fr: l => `Nouvel étudiant inscrit : ${l}`, en: l => `New student registered: ${l}` },
    UPDATE: { fr: l => `Étudiant modifié : ${l}`,        en: l => `Student updated: ${l}` },
    DELETE: { fr: l => `Étudiant supprimé : ${l}`,       en: l => `Student deleted: ${l}` },
  },
  grade: {
    CREATE: { fr: l => `Note ajoutée pour ${l}`,   en: l => `Grade added for ${l}` },
    UPDATE: { fr: l => `Note modifiée pour ${l}`,  en: l => `Grade updated for ${l}` },
    DELETE: { fr: (l, d) => `Note${d && /^All \d/.test(d) ? 's' : ''} supprimée${d && /^All \d/.test(d) ? 's' : ''} pour ${l}${d ? ` (${d.replace(/^All (\d+) grade\(s\)$/, '$1')})` : ''}`,
              en: (l, d) => `Grade${d && /^All \d/.test(d) ? 's' : ''} deleted for ${l}${d ? ` (${d.replace(/^All (\d+) grade\(s\)$/, '$1')})` : ''}` },
  },
  course: {
    CREATE: { fr: l => `Nouveau cours créé : ${l}`, en: l => `New course created: ${l}` },
    UPDATE: { fr: l => `Cours modifié : ${l}`,       en: l => `Course updated: ${l}` },
    DELETE: { fr: l => `Cours supprimé : ${l}`,      en: l => `Course deleted: ${l}` },
  },
  teacher: {
    CREATE: { fr: l => `Nouvel enseignant ajouté : ${l}`, en: l => `New teacher added: ${l}` },
    UPDATE: { fr: l => `Enseignant modifié : ${l}`,        en: l => `Teacher updated: ${l}` },
    DELETE: { fr: l => `Enseignant supprimé : ${l}`,       en: l => `Teacher deleted: ${l}` },
  },
  payment: {
    CREATE: { fr: (l, d) => `Paiement enregistré pour ${l}${d ? ` : ${d}` : ''}`, en: (l, d) => `Payment recorded for ${l}${d ? `: ${d}` : ''}` },
    UPDATE: { fr: (l, d) => `Paiement modifié pour ${l}${d ? ` : ${d}` : ''}`,     en: (l, d) => `Payment updated for ${l}${d ? `: ${d}` : ''}` },
    DELETE: { fr: l => `Paiement supprimé pour ${l}`,    en: l => `Payment deleted for ${l}` },
  },
  item: {
    CREATE: { fr: l => `Pièce requise ajoutée : ${l}`,   en: l => `Registration item added: ${l}` },
    UPDATE: { fr: (l, d) => `Pièce requise "${l}" rendue ${d === 'HIDDEN' ? 'masquée' : 'visible'}`, en: (l, d) => `Registration item "${l}" made ${d === 'HIDDEN' ? 'hidden' : 'visible'}` },
    DELETE: { fr: l => `Pièce requise supprimée : ${l}`, en: l => `Registration item deleted: ${l}` },
  },
  pension_config: {
    CREATE: { fr: (l, d) => `Pension configurée pour ${l}${d ? ` : ${d}` : ''}`, en: (l, d) => `Pension configured for ${l}${d ? `: ${d}` : ''}` },
    UPDATE: { fr: (l, d) => `Pension modifiée pour ${l}${d ? ` : ${d}` : ''}`,    en: (l, d) => `Pension updated for ${l}${d ? `: ${d}` : ''}` },
    DELETE: { fr: l => `Pension supprimée : ${l}`,   en: l => `Pension deleted: ${l}` },
  },
};

// Some `details` values are neutral status codes rather than free text
// (e.g. an item being hidden/shown) — translate those specifically;
// anything else is shown as-is.
const DETAIL_CODE = {
  HIDDEN:  { fr: 'Masquée', en: 'Hidden' },
  VISIBLE: { fr: 'Visible', en: 'Visible' },
};

const ACTION_COLOR = {
  CREATE: '#16a34a',
  UPDATE: '#d97706',
  DELETE: '#dc2626',
};

function Notifications() {
  const { lang } = useLanguage();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | unread

  const fetchNotifications = useCallback(() => {
    setLoading(true);
    const url = filter === 'unread'
      ? 'http://localhost:8000/api/Notifications/list/?only_unread=1'
      : 'http://localhost:8000/api/Notifications/list/';
    fetch(url)
      .then(r => r.json())
      .then(d => { if (d.success) setNotifications(d.notifications); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const markRead = async (id) => {
    try {
      await fetch(`http://localhost:8000/api/Notifications/mark-read/${id}/`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await fetch('http://localhost:8000/api/Notifications/mark-all-read/', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {}
  };

  // NEW (item #14): delete one notification, or delete them all.
  const deleteNotification = async (id) => {
    // FIX (item #11): ask first, and only delete if the answer is yes.
    if (!window.confirm(lbl(
      'Voulez-vous vraiment supprimer cette notification ?',
      'Do you really want to delete this notification?'
    ))) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Notifications/delete/${id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) setNotifications(prev => prev.filter(n => n.id !== id));
    } catch {}
  };

  const deleteAllNotifications = async () => {
    if (!window.confirm(lbl(
      'Supprimer TOUTES les notifications ? Cette action est irréversible.',
      'Delete ALL notifications? This cannot be undone.'
    ))) return;
    try {
      const res = await fetch('http://localhost:8000/api/Notifications/delete-all/', { method: 'DELETE' });
      const data = await res.json();
      if (data.success) setNotifications([]);
    } catch {}
  };

  const unreadTotal = notifications.filter(n => !n.is_read).length;

  // Build the full, always-bilingual sentence for one notification.
  // FIX (item #13, more precise): payment/pension/item amounts and
  // status are now folded directly into this one sentence instead of
  // being split into a separate de-emphasized "Details" line — so the
  // whole notification is clear from a single read.
  const FOLDED_DETAILS = new Set(['payment:CREATE', 'payment:UPDATE', 'pension_config:CREATE', 'pension_config:UPDATE', 'item:UPDATE']);
  const detailsAlreadyFolded = (n) => FOLDED_DETAILS.has(`${n.entity_type}:${n.action}`);

  const buildMessage = (n) => {
    const perType = MESSAGE_TEMPLATE[n.entity_type];
    const perAction = perType && perType[n.action];
    if (perAction) return perAction[lang](n.entity_label || '', n.details || '');
    // Fallback for any entity_type/action not covered above — still
    // fully bilingual, just less specific.
    const actionWord = { CREATE: lbl('créé', 'created'), UPDATE: lbl('modifié', 'updated'), DELETE: lbl('supprimé', 'deleted') }[n.action] || n.action.toLowerCase();
    return `${n.entity_label || ''} — ${actionWord}`;
  };

  return (
    <div style={{ padding: '24px 28px 60px', background: '#f8fafc', minHeight: '100vh' }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 20, flexWrap: 'wrap', gap: 12
      }}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>{lbl('Notifications', 'Notifications')}</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>
            {lbl(
              'Actions récentes de Frais et Académique — même sur une autre année académique.',
              'Recent actions by Fees and Academic — even in a different academic year.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={{
            padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13
          }}>
            <option value="all">{lbl('Toutes', 'All')}</option>
            <option value="unread">{lbl('Non lues', 'Unread')}</option>
          </select>
          {unreadTotal > 0 && (
            <button onClick={markAllRead} style={{
              background: '#1e3a8a', color: 'white', border: 'none',
              padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600
            }}>
              {lbl('Tout marquer comme lu', 'Mark all as read')}
            </button>
          )}
          {notifications.length > 0 && (
            <button onClick={deleteAllNotifications} style={{
              background: '#dc2626', color: 'white', border: 'none',
              padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600
            }}>
              {lbl('Tout supprimer', 'Delete all')}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#64748b' }}>{lbl('Chargement...', 'Loading...')}</p>
      ) : notifications.length === 0 ? (
        <div style={{
          background: 'white', borderRadius: 12, padding: 40, textAlign: 'center',
          color: '#94a3b8', border: '1px solid #e2e8f0'
        }}>
          {lbl('Aucune notification pour le moment.', 'No notifications yet.')}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {notifications.map(n => (
            <div key={n.id} style={{
              background: n.is_read ? 'white' : '#eff6ff',
              border: `1px solid ${n.is_read ? '#e2e8f0' : '#bfdbfe'}`,
              borderRadius: 10, padding: '12px 16px',
              display: 'flex', alignItems: 'flex-start', gap: 12
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, color: '#1e293b' }}>
                  <span style={{
                    background: '#f1f5f9', padding: '1px 8px', borderRadius: 10,
                    fontWeight: 700, color: '#1e3a8a', fontSize: 12.5
                  }}>
                    {n.actor_role === 'FEES' ? lbl('Frais', 'Fees') : lbl('Académique', 'Academic')}
                  </span>
                  {/* FIX (item #8): the actor's raw username in
                      parentheses right next to the role badge added
                      nothing clear and confused more than it helped —
                      removed. The role badge alone already identifies
                      who acted. */}
                  {' '}
                  <span style={{ color: ACTION_COLOR[n.action] || '#334155', fontWeight: 600 }}>
                    {buildMessage(n)}
                  </span>
                </div>
                {n.details && !detailsAlreadyFolded(n) && (
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                    {lbl('Détails', 'Details')} : {(DETAIL_CODE[n.details] && DETAIL_CODE[n.details][lang]) || n.details}
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                  {n.created_at}
                  {n.academic_year && ` · ${lbl('Année', 'Year')}: ${n.academic_year}`}
                </div>
              </div>
              {!n.is_read && (
                <button onClick={() => markRead(n.id)} style={{
                  background: 'transparent', border: '1px solid #cbd5e1',
                  borderRadius: 6, padding: '4px 10px', fontSize: 11,
                  cursor: 'pointer', color: '#475569', whiteSpace: 'nowrap'
                }}>
                  {lbl('Lu', 'Read')}
                </button>
              )}
              {/* NEW (item #14): delete this one notification. */}
              <button onClick={() => deleteNotification(n.id)} style={{
                background: 'transparent', border: '1px solid #fecaca',
                borderRadius: 6, padding: '4px 10px', fontSize: 11,
                cursor: 'pointer', color: '#dc2626', whiteSpace: 'nowrap'
              }}>
                {lbl('Supprimer', 'Delete')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notifications;
