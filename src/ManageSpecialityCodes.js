// ManageSpecialityCodes.js
// Admin sets the 2-3 letter code for each speciality
// e.g. "Génie Logiciel" → "GL"
// This code is used in auto-generating matricules
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

function ManageSpecialityCodes() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [specialities, setSpecialities] = useState([]);
  const [codes, setCodes]               = useState({});
  const [saving, setSaving]             = useState({});
  const [msg, setMsg]                   = useState({});
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    // FIX: was '/api/Grades/specialities-list/' — a Grades-only endpoint,
    // inconsistent with every other module. Now uses the shared master
    // endpoint.
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setSpecialities(d.specialities);
          // fetch existing codes
          d.specialities.forEach(s => {
            // FIX: URL had a stray hyphen ('speciality-code') that doesn't
            // match the actual registered route ('specialitycode', no
            // hyphen — see urls_register.py). This was silently 404ing,
            // so existing codes never loaded on this page.
            fetch(`http://localhost:8000/api/Register/specialitycode/${s.id}/`)
              .then(r => r.json())
              .then(cd => {
                if (cd.success) {
                  setCodes(prev => ({ ...prev, [s.id]: cd.code || '' }));
                }
              }).catch(() => {});
          });
        }
        setLoading(false);
      }).catch(() => setLoading(false));
  }, []);

  // Delete speciality
  const handleDeleteSpeciality = async (specId, specName) => {
    if (!window.confirm(lang === 'fr'
      ? `Supprimer la filière "${specName}" ? Impossible si des étudiants l'utilisent.`
      : `Delete speciality "${specName}"? Impossible if students use it.`)) return;
    try {
      const res  = await fetch(`http://localhost:8000/api/Register/speciality/delete/${specId}/`, { method:'DELETE' });
      const data = await res.json();
      if (data.success) {
        setMsg(p => ({ ...p, [specId]: '✅ ' + (lang==='fr' ? 'Supprimée' : 'Deleted') }));
        setSpecialities(prev => prev.filter(s => s.id !== specId));
      } else {
        setMsg(p => ({ ...p, [specId]: `❌ ${data.error}` }));
      }
    } catch { setMsg(p => ({ ...p, [specId]: '❌ Server error' })); }
  };

  const handleSave = async (specId) => {
    const code = (codes[specId] || '').trim().toUpperCase();
    if (!code) { setMsg(p => ({ ...p, [specId]: '❌ Code required' })); return; }
    setSaving(p => ({ ...p, [specId]: true }));
    try {
      // FIX: same 'speciality-code' -> 'specialitycode' typo as above —
      // this was the actual reason saving a code (and therefore
      // regenerating matricules) never worked.
      const res  = await fetch(`http://localhost:8000/api/Register/specialitycode/update/${specId}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      setMsg(p => ({ ...p, [specId]: data.success ? `✅ ${data.message}` : `❌ ${data.error}` }));
    } catch {
      setMsg(p => ({ ...p, [specId]: '❌ Server error' }));
    } finally {
      setSaving(p => ({ ...p, [specId]: false }));
    }
  };

  return (
    <div style={{ padding: '24px 28px 80px', background: '#f8fafc', minHeight: '100vh' }}>
      <div style={{
        background: 'linear-gradient(135deg,#1e3a8a,#3b82f6)',
        color: 'white', borderRadius: 14, padding: '16px 24px', marginBottom: 24
      }}>
        <button onClick={() => navigate(-1)} style={{
          background:'rgba(255,255,255,0.2)', color:'white', border:'none',
          padding:'6px 14px', borderRadius:20, cursor:'pointer', fontSize:12, marginBottom: 10
        }}>← {lang === 'fr' ? 'Retour' : 'Back'}</button>
        <div style={{ fontSize: 20, fontWeight: 700 }}>
          {lang === 'fr' ? 'Codes des Filières' : 'Speciality Codes'}
        </div>
        <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>
          {lang === 'fr'
            ? 'Ces codes sont utilisés pour générer les matricules automatiquement. Ex: GL → 20GL2026ITS'
            : 'These codes are used to auto-generate student registration numbers. E.g. GL → 20GL2026ITS'}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
          {lang === 'fr' ? 'Chargement...' : 'Loading...'}
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: 14,
          boxShadow: '0 2px 10px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: '#1e293b' }}>
              <tr>
                {['#',
                  lang === 'fr' ? 'Filière' : 'Speciality',
                  lang === 'fr' ? 'Code (2-4 lettres)' : 'Code (2-4 letters)',
                  lang === 'fr' ? 'Exemple de Matricule' : 'Sample Matricule',
                  'Action'
                ].map(h => (
                  <th key={h} style={{ padding: '12px 16px', color: 'white',
                    fontSize: 12, textTransform: 'uppercase', textAlign: 'left' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {specialities.map((s, i) => {
                const code = codes[s.id] || '';
                const year = new Date().getFullYear();
                const sample = code ? `1${code}${year}ITS` : '—';
                return (
                  <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 16px', color: '#64748b' }}>{i + 1}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 600 }}>{s.name}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <input
                        type="text"
                        maxLength={4}
                        value={code}
                        onChange={e => setCodes(p => ({ ...p, [s.id]: e.target.value.toUpperCase() }))}
                        style={{
                          padding: '8px 12px', border: '2px solid #e2e8f0',
                          borderRadius: 8, fontSize: 14, width: 100,
                          fontWeight: 700, textTransform: 'uppercase'
                        }}
                      />
                      {msg[s.id] && (
                        <div style={{ fontSize: 11, marginTop: 4,
                          color: msg[s.id].startsWith('✅') ? '#166534' : '#991b1b' }}>
                          {msg[s.id]}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        background: '#f0fdf4', color: '#166534',
                        padding: '4px 12px', borderRadius: 20,
                        fontSize: 13, fontWeight: 700
                      }}>{sample}</span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display:'flex', gap:6 }}>
                        <button
                          onClick={() => handleSave(s.id)}
                          disabled={saving[s.id]}
                          style={{
                            background: '#0f766e', color: 'white',
                            border: 'none', padding: '8px 18px',
                            borderRadius: 8, fontWeight: 600,
                            fontSize: 13, cursor: 'pointer',
                            opacity: saving[s.id] ? 0.7 : 1
                          }}>
                          {saving[s.id] ? '...' : (lang === 'fr' ? 'Sauvegarder' : 'Save')}
                        </button>
                        <button
                          onClick={() => handleDeleteSpeciality(s.id, s.name)}
                          style={{
                            background: '#ef4444', color: 'white',
                            border: 'none', padding: '8px 14px',
                            borderRadius: 8, fontWeight: 600,
                            fontSize: 13, cursor: 'pointer'
                          }}>
                          {lang === 'fr' ? 'Supprimer' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ManageSpecialityCodes;
