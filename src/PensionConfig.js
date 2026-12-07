// PensionConfig.js — full edit (speciality + level + amount), delete, bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

const BASE = 'http://localhost:8000/api/Fees';

function PensionConfig() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const [configs, setConfigs]           = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels]             = useState([]);
  const [yearId, setYearId]             = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [message, setMessage]           = useState({ text:'', type:'' });

  // For ADD form
  const [form, setForm] = useState({ speciality_id:'', level_id:'', total_amount:'' });

  // NEW: "+ Add new speciality/level" modals — same pattern as
  // RegisterStudent.js / addnewcourse.js, with duplicate-name rejection
  // handled server-side.
  const [showNewSpecModal, setShowNewSpecModal] = useState(false);
  const [newSpecName, setNewSpecName]           = useState('');
  const [newSpecCode, setNewSpecCode]           = useState('');
  const [showNewLevelModal, setShowNewLevelModal] = useState(false);
  const [newLevelName, setNewLevelName]           = useState('');

  // For EDIT inline
  const [editingId, setEditingId]             = useState(null);
  const [editAmount, setEditAmount]           = useState('');
  const [editSpecialityId, setEditSpecialityId] = useState('');
  const [editLevelId, setEditLevelId]         = useState('');
  const [editLevels, setEditLevels]           = useState([]);

  // Year
  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  useEffect(() => {
    if (!selectedYear) return;
    const yv = selectedYear.split('-')[0];
    fetch('http://localhost:8000/api/academic-years/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const f = d.years.find(y => String(y.raw_year || y.name) === yv);
          if (f) setYearId(f.id);
        }
      }).catch(() => {});
  }, [selectedYear]);

  const fetchConfigs = useCallback(async () => {
    if (!yearId) return;
    const res  = await fetch(`${BASE}/pension-config/?year_id=${yearId}`);
    const data = await res.json();
    if (data.success) setConfigs(data.configs);
  }, [yearId]);

  useEffect(() => { fetchConfigs(); }, [fetchConfigs]);

  // Specialities (deduplicated)
  const fetchSpecialities = useCallback(() => {
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          d.specialities.forEach(s => {
            const key = s.name.toUpperCase().trim();
            if (!unique.has(key)) unique.set(key, { id: s.id, name: s.name.trim() });
          });
          setSpecialities(Array.from(unique.values()).sort((a,b) => a.name.localeCompare(b.name)));
        }
      }).catch(() => {});
  }, []);
  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  // NEW: create a brand-new speciality on the fly, then select it.
  const handleCreateSpeciality = async () => {
    if (!newSpecName.trim()) {
      setMessage({ text: lbl('Entrez un nom de filière', 'Enter a speciality name'), type:'error' }); return;
    }
    if (!newSpecCode.trim()) {
      setMessage({ text: lbl('Entrez un code de filière (ex: GL, INFO)', 'Enter a speciality code (e.g. GL, INFO)'), type:'error' }); return;
    }
    try {
      const res  = await fetch('http://localhost:8000/api/Register/speciality/create/', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ name: newSpecName.trim(), code: newSpecCode.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Filière créée !', '✅ Speciality created!'), type:'success' });
        fetchSpecialities();
        setForm(p => ({ ...p, speciality_id: String(data.id), level_id: '' }));
        setShowNewSpecModal(false);
        setNewSpecName(''); setNewSpecCode('');
      } else {
        setMessage({ text: `❌ ${data.error}`, type:'error' });
      }
    } catch { setMessage({ text: lbl('❌ Erreur serveur', '❌ Server error'), type:'error' }); }
  };

  // NEW: create a brand-new level on the fly, then select it.
  const handleCreateLevel = async () => {
    if (!newLevelName.trim()) {
      setMessage({ text: lbl('Entrez un numéro de niveau', 'Enter a level number'), type:'error' }); return;
    }
    if (!/^\d+$/.test(newLevelName.trim())) {
      setMessage({ text: lbl('Le niveau doit être un nombre (ex: 1, 2, 3)', 'Level must be a number (e.g. 1, 2, 3)'), type:'error' }); return;
    }
    try {
      const res  = await fetch('http://localhost:8000/api/Register/level/create/', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ name: newLevelName.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Niveau créé !', '✅ Level created!'), type:'success' });
        // Refresh the levels list for the currently selected speciality
        if (form.speciality_id) {
          fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${form.speciality_id}`)
            .then(r => r.json())
            .then(d => { if (d.success) setLevels(d.levels); });
        }
        setForm(p => ({ ...p, level_id: String(data.id) }));
        setShowNewLevelModal(false);
        setNewLevelName('');
      } else {
        setMessage({ text: `❌ ${data.error}`, type:'error' });
      }
    } catch { setMessage({ text: lbl('❌ Erreur serveur', '❌ Server error'), type:'error' }); }
  };

  // ADD form — levels depend on speciality
  // FIX (bug #8): was calling `${BASE}/levels/` (i.e. /api/Fees/levels/),
  // a Fees-specific endpoint that filtered levels down to only those
  // already used in `register` for that speciality — so a brand-new
  // speciality showed an empty level dropdown. Now uses the shared master
  // endpoint, same as every other module.
  useEffect(() => {
    if (!form.speciality_id) { setLevels([]); return; }
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${form.speciality_id}`)
      .then(r => r.json())
      .then(d => { if (d.success) setLevels(d.levels); else setLevels([]); })
      .catch(() => setLevels([]));
  }, [form.speciality_id, yearId]);

  // EDIT inline — levels depend on edit speciality
  // FIX (bug #8): same fix as the ADD form above — use the shared master
  // endpoint instead of the Fees-specific '/levels/' endpoint.
  useEffect(() => {
    if (!editSpecialityId) { setEditLevels([]); return; }
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${editSpecialityId}`)
      .then(r => r.json())
      .then(d => { if (d.success) setEditLevels(d.levels); else setEditLevels([]); })
      .catch(() => setEditLevels([]));
  }, [editSpecialityId, yearId]);

  // Save new config
  const handleSave = async () => {
    if (!form.speciality_id || !form.level_id || !form.total_amount) {
      setMessage({ text: lbl('Tous les champs sont requis.', 'All fields are required.'), type:'error' }); return;
    }
    if (!yearId) { setMessage({ text: lbl('Sélectionner une année d\'abord.', 'Select a year first.'), type:'error' }); return; }
    try {
      const res  = await fetch(`${BASE}/pension-config/save/`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          ...form, year_id: yearId,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Pension sauvegardée !', '✅ Pension saved!'), type:'success' });
        setForm({ speciality_id:'', level_id:'', total_amount:'' });
        fetchConfigs();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  // Update existing config (speciality + level + amount)
  const handleUpdate = async (config) => {
    if (!editAmount || parseFloat(editAmount) <= 0) {
      setMessage({ text: lbl('Montant invalide.', 'Invalid amount.'), type:'error' }); return;
    }
    const specId  = editSpecialityId || String(config.speciality_id);
    const levelId = editLevelId      || String(config.level_id);
    try {
      // Save with new values
      const res  = await fetch(`${BASE}/pension-config/save/`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          speciality_id: specId,
          level_id:      levelId,
          year_id:       yearId,
          total_amount:  parseFloat(editAmount),
          old_speciality_id: config.speciality_id,
          old_level_id:      config.level_id,
          old_total_amount:  config.total_amount,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        // If speciality or level changed, remove old record
        if (String(specId) !== String(config.speciality_id) ||
            String(levelId) !== String(config.level_id)) {
          const actorRole = localStorage.getItem('userRole') || '';
          const actorUser  = localStorage.getItem('user') || '';
          // silent=1 — the save call above already sent one combined
          // "moved from X to Y" notification, so this cleanup step
          // doesn't need its own separate "deleted" message too.
          await fetch(
            `${BASE}/pension-config/delete/${config.config_id}/?actor_role=${encodeURIComponent(actorRole)}&actor_username=${encodeURIComponent(actorUser)}&silent=1`,
            { method:'DELETE' }
          );
        }
        setMessage({ text: lbl('✅ Mis à jour !', '✅ Updated!'), type:'success' });
        setEditingId(null); setEditAmount('');
        setEditSpecialityId(''); setEditLevelId(''); setEditLevels([]);
        fetchConfigs();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  // Delete config
  const handleDelete = async (configId) => {
    if (!window.confirm(lbl('Supprimer ce montant de pension ?', 'Delete this pension amount?'))) return;
    try {
      const res  = await fetch(`${BASE}/pension-config/delete/${configId}/`, { method:'DELETE' });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Supprimé !', '✅ Deleted!'), type:'success' });
        setConfigs(prev => prev.filter(c => c.config_id !== configId));
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  const openEdit = (c) => {
    setEditingId(c.config_id);
    setEditAmount(c.total_amount);
    setEditSpecialityId(String(c.speciality_id));
    setEditLevelId(String(c.level_id));
  };

  const cancelEdit = () => {
    setEditingId(null); setEditAmount('');
    setEditSpecialityId(''); setEditLevelId(''); setEditLevels([]);
  };

  const inp = { width:'100%', padding:'10px 14px', border:'2px solid #e2e8f0', borderRadius:8, fontSize:14, boxSizing:'border-box' };
  const card = { background:'white', borderRadius:14, boxShadow:'0 4px 15px rgba(0,0,0,0.1)', overflow:'hidden', marginBottom:20 };

  return (
    <div style={{ padding:'24px 28px 80px', background:'#f8fafc', minHeight:'100vh' }}>

      {/* Header */}
      <div style={{ background:'linear-gradient(135deg,#6c3483,#9b59b6)', color:'white', borderRadius:14, padding:'16px 24px', marginBottom:24, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <div style={{ fontSize:20, fontWeight:700 }}>{t('pensionConfig')}</div>
          <div style={{ opacity:0.85, fontSize:13 }}>{selectedYear}</div>
        </div>
        <button onClick={() => navigate(-1)} style={{ background:'rgba(255,255,255,0.2)', color:'white', border:'none', padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13 }}>
          {t('back')}
        </button>
      </div>

      {message.text && (
        <div style={{ padding:'12px 18px', borderRadius:10, marginBottom:16, fontWeight:600, background: message.type==='success' ? '#dcfce7' : '#fee2e2', color: message.type==='success' ? '#166534' : '#991b1b' }}>
          {message.text}
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* ─── ADD NEW ─── */}
        <div style={card}>
          <div style={{ background:'#1e293b', color:'white', padding:'14px 20px', fontWeight:700, fontSize:15 }}>
            ➕ {lbl('Ajouter / Mettre à jour', 'Add / Update')}
          </div>
          <div style={{ padding:24, display:'flex', flexDirection:'column', gap:16 }}>

            <div>
              <label style={{ fontWeight:600, color:'#1e293b', fontSize:13, display:'block', marginBottom:6 }}>{t('speciality')} *</label>
              <select value={form.speciality_id}
                onChange={e => {
                  if (e.target.value === 'add_new') { setShowNewSpecModal(true); return; }
                  setForm(p => ({ ...p, speciality_id:e.target.value, level_id:'' }));
                }}
                style={inp}>
                <option value="">{t('selectSpeciality')}</option>
                {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>
                  ➕ {lbl('Ajouter une nouvelle filière', 'Add new speciality')}
                </option>
              </select>
            </div>

            <div>
              <label style={{ fontWeight:600, color:'#1e293b', fontSize:13, display:'block', marginBottom:6 }}>{t('level')} *</label>
              <select value={form.level_id}
                onChange={e => {
                  if (e.target.value === 'add_new') { setShowNewLevelModal(true); return; }
                  setForm(p => ({ ...p, level_id:e.target.value }));
                }}
                disabled={!form.speciality_id}
                style={{ ...inp, opacity: form.speciality_id ? 1 : 0.5 }}>
                <option value="">{t('selectLevel')}</option>
                {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>
                  ➕ {lbl('Ajouter un nouveau niveau', 'Add new level')}
                </option>
              </select>
            </div>

            <div>
              <label style={{ fontWeight:600, color:'#1e293b', fontSize:13, display:'block', marginBottom:6 }}>{t('totalAmount')} *</label>
              <input type="number" min="0" value={form.total_amount}
                onChange={e => setForm(p => ({ ...p, total_amount:e.target.value }))}
style={inp} />
            </div>

            <button onClick={handleSave} style={{ background:'#9b59b6', color:'white', border:'none', padding:'13px', borderRadius:8, fontWeight:700, fontSize:14, cursor:'pointer' }}>
              {lbl('Sauvegarder', 'Save')}
            </button>
          </div>
        </div>

        {/* ─── EXISTING CONFIGS ─── */}
        <div style={card}>
          <div style={{ background:'#1e293b', color:'white', padding:'14px 20px', fontWeight:700, fontSize:15 }}>
            {lbl('Montants configurés', 'Configured Amounts')} — {selectedYear}
          </div>

          {configs.length === 0 ? (
            <div style={{ textAlign:'center', padding:'40px', color:'#94a3b8', fontStyle:'italic' }}>
              {t('noConfigYet')}
            </div>
          ) : configs.map(c => (
            <div key={c.config_id} style={{ padding:'14px 20px', borderBottom:'1px solid #f1f5f9', background: editingId === c.config_id ? '#fef9ec' : 'white' }}>

              {editingId === c.config_id ? (
                /* ─ EDIT MODE: full form ─ */
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <div style={{ fontWeight:700, color:'#e67e22', fontSize:13, marginBottom:4 }}>
                    ✏️ {lbl('Modifier', 'Edit')} — {c.speciality} / {lbl('Niveau','Level')} {c.level}
                  </div>

                  <div>
                    <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:4 }}>
                      {lbl('Changer la filière', 'Change speciality')}
                    </label>
                    <select value={editSpecialityId}
                      onChange={e => { setEditSpecialityId(e.target.value); setEditLevelId(''); }}
                      style={{ ...inp, fontSize:12, padding:'6px 10px' }}>
                      <option value={c.speciality_id}>{c.speciality} ← {lbl('actuelle','current')}</option>
                      {specialities.filter(s => s.id !== c.speciality_id).map(s =>
                        <option key={s.id} value={s.id}>{s.name}</option>
                      )}
                    </select>
                    {/* FIX (item #12): a typo in the speciality's own
                        name/code should be fixed at the source, not by
                        reassigning to a different speciality here. */}
                    <button type="button"
                      onClick={() => navigate('/students/manage-academics', { state: { highlightSpecId: c.speciality_id } })}
                      style={{ marginTop:4, fontSize:11, color:'#0f766e', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
                      ✎ {lbl('corriger le nom/code de cette filière', "fix this speciality's name/code")}
                    </button>
                  </div>

                  <div>
                    <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:4 }}>
                      {lbl('Changer le niveau', 'Change level')}
                    </label>
                    <select value={editLevelId}
                      onChange={e => setEditLevelId(e.target.value)}
                      style={{ ...inp, fontSize:12, padding:'6px 10px' }}>
                      <option value={c.level_id}>{c.level} ← {lbl('actuel','current')}</option>
                      {editLevels.filter(l => l.id !== c.level_id).map(l =>
                        <option key={l.id} value={l.id}>{l.name}</option>
                      )}
                    </select>
                    <button type="button"
                      onClick={() => navigate('/students/manage-academics', { state: { highlightLevelId: c.level_id } })}
                      style={{ marginTop:4, fontSize:11, color:'#0f766e', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
                      ✎ {lbl('corriger ce niveau', 'fix this level')}
                    </button>
                  </div>

                  <div>
                    <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:4 }}>
                      {lbl('Nouveau montant *', 'New amount *')}
                    </label>
                    <input type="number" min="1" value={editAmount}
                      onChange={e => setEditAmount(e.target.value)}
                              style={{ ...inp, fontSize:13, padding:'8px 12px', border:'2px solid #e67e22' }}
                      autoFocus />
                  </div>

                  <div style={{ display:'flex', gap:8 }}>
                    <button onClick={() => handleUpdate(c)} style={{ flex:1, background:'#e67e22', color:'white', border:'none', padding:'8px', borderRadius:6, fontWeight:700, fontSize:13, cursor:'pointer' }}>
                      {lbl('Sauver', 'Save')}
                    </button>
                    <button onClick={cancelEdit} style={{ background:'#6c757d', color:'white', border:'none', padding:'8px 14px', borderRadius:6, fontSize:13, cursor:'pointer' }}>
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                /* ─ DISPLAY MODE ─ */
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                  <div>
                    <div style={{ fontWeight:700, color:'#1e293b' }}>{c.speciality} — {lbl('Niveau','Level')} {c.level}</div>
                    <div style={{ fontSize:20, fontWeight:800, color:'#9b59b6', marginTop:4 }}>
                      {c.total_amount.toLocaleString()} F
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => openEdit(c)} style={{ background:'#e67e22', color:'white', border:'none', padding:'5px 12px', borderRadius:6, fontSize:12, fontWeight:700, cursor:'pointer' }}>
                      ✏️ {lbl('Modifier','Edit')}
                    </button>
                    <button onClick={() => handleDelete(c.config_id)} style={{ background:'#e74c3c', color:'white', border:'none', padding:'5px 12px', borderRadius:6, fontSize:12, fontWeight:700, cursor:'pointer' }}>
                      🗑️
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ─── NEW SPECIALITY MODAL ─── */}
      {showNewSpecModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'white', borderRadius:14, padding:24, width:'90%', maxWidth:400 }}>
            <h3 style={{ margin:'0 0 16px' }}>➕ {lbl('Ajouter une Nouvelle Filière', 'Add New Speciality')}</h3>
            <input type="text" value={newSpecName} onChange={e => setNewSpecName(e.target.value)}
              placeholder={lbl('Nom de la filière', 'Speciality name')}
              style={{ ...inp, marginBottom:10 }} autoFocus />
            <input type="text" value={newSpecCode} onChange={e => setNewSpecCode(e.target.value.toUpperCase())}
              placeholder={lbl('Code', 'Code')}
              style={{ ...inp, marginBottom:16 }} />
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={handleCreateSpeciality} style={{ flex:1, background:'#0f766e', color:'white', border:'none', padding:'10px', borderRadius:8, fontWeight:700, cursor:'pointer' }}>
                {lbl('Ajouter', 'Add')}
              </button>
              <button onClick={() => { setShowNewSpecModal(false); setNewSpecName(''); setNewSpecCode(''); }}
                style={{ background:'#6c757d', color:'white', border:'none', padding:'10px 16px', borderRadius:8, cursor:'pointer' }}>
                {lbl('Annuler', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── NEW LEVEL MODAL ─── */}
      {showNewLevelModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'white', borderRadius:14, padding:24, width:'90%', maxWidth:400 }}>
            <h3 style={{ margin:'0 0 16px' }}>➕ {lbl('Ajouter un Nouveau Niveau', 'Add New Level')}</h3>
            <input type="text" value={newLevelName} onChange={e => setNewLevelName(e.target.value)}
              placeholder={lbl('Numéro du niveau', 'Level number')}
              style={{ ...inp, marginBottom:16 }} autoFocus />
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={handleCreateLevel} style={{ flex:1, background:'#0f766e', color:'white', border:'none', padding:'10px', borderRadius:8, fontWeight:700, cursor:'pointer' }}>
                {lbl('Ajouter', 'Add')}
              </button>
              <button onClick={() => { setShowNewLevelModal(false); setNewLevelName(''); }}
                style={{ background:'#6c757d', color:'white', border:'none', padding:'10px 16px', borderRadius:8, cursor:'pointer' }}>
                {lbl('Annuler', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PensionConfig;
