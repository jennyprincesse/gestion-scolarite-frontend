// SectionView.js — Anglophone/Francophone section view with filters per tab
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

function SectionView() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const lbl = useCallback((fr, en) => lang === 'fr' ? fr : en, [lang]);

  // NEW: multi-user roles — the Fees manager should only see the Fees
  // tab in this section view, and the Academic manager (grades/students/
  // courses/teachers) should never see Fees. Admin sees everything.
  const role = localStorage.getItem('userRole') || 'ADMIN';
  const isFees     = role === 'FEES';
  const isAcademic = role === 'ACADEMIC';

  const [selectedSection, setSelectedSection] = useState('Anglophone');
  const [selectedYear] = useState(sessionStorage.getItem('selectedAcademicYear') || '');
  const [activeTab, setActiveTab] = useState(isFees ? 'fees' : 'students');

  // Shared filter state per tab
  const [specialities, setSpecialities] = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [availableLevels, setAvailableLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState('');

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const year = selectedYear ? selectedYear.split('-')[0] : '';
  const color = selectedSection === 'Anglophone' ? '#1e3a8a' : '#0f766e';

  // Load specialities — same source as all other modules
  useEffect(() => {
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          d.specialities.forEach(s => {
            const k = s.name.toUpperCase().trim();
            if (!unique.has(k)) unique.set(k, { id: s.id, name: s.name.trim() });
          });
          setSpecialities(Array.from(unique.values()).sort((a,b) => a.name.localeCompare(b.name)));
        }
      }).catch(() => {});
  }, []);

  // When speciality changes → fetch levels
  useEffect(() => {
    if (!selectedSpeciality) { setAvailableLevels([]); setSelectedLevel(''); return; }
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}${year ? `&year=${year}` : ''}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          (d.levels||[]).forEach(l => { const k = String(l.name).toUpperCase(); if(!unique.has(k)) unique.set(k,{id:l.id,name:l.name}); });
          setAvailableLevels(Array.from(unique.values()).sort((a,b) => (parseInt(a.name)||0)-(parseInt(b.name)||0)));
        }
      }).catch(() => {});
    setSelectedLevel('');
  }, [selectedSpeciality, year]);

  const fetchData = useCallback(async () => {
    setLoading(true); setError(''); setData([]);
    try {
      let url = `http://localhost:8000/api/Register/by-section/?section=${encodeURIComponent(selectedSection)}&year=${year}&type=${activeTab}`;
      if (selectedSpeciality) url += `&speciality_id=${selectedSpeciality}`;
      if (selectedLevel) url += `&level_id=${selectedLevel}`;
      const res = await fetch(url);
      const d = await res.json();
      if (d.success) setData(d.results || []);
      else setError(d.error || lbl('Erreur','Error'));
    } catch { setError(lbl('Connexion impossible','Cannot connect')); }
    finally { setLoading(false); }
  }, [selectedSection, selectedSpeciality, selectedLevel, activeTab, year, lbl]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Reset filters when tab or section changes
  useEffect(() => {
    setSelectedSpeciality(''); setSelectedLevel(''); setAvailableLevels([]);
  }, [activeTab, selectedSection]);

  const allTabs = [
    { key:'students', icon:'👨‍🎓', label: lbl('Étudiants','Students') },
    { key:'courses',  icon:'📚', label: lbl('Cours','Courses') },
    { key:'teachers', icon:'👨‍🏫', label: lbl('Enseignants','Teachers') },
    { key:'grades',   icon:'📝', label: lbl('Notes','Grades') },
    // FIX (item #18): icon removed in front of "Fees" specifically.
    { key:'fees',     icon:'', label: lbl('Frais','Fees') },
  ];
  // Fees manager → only the Fees tab. Academic manager → everything
  // except Fees. Admin → all tabs.
  const tabs = isFees
    ? allTabs.filter(t => t.key === 'fees')
    : isAcademic
      ? allTabs.filter(t => t.key !== 'fees')
      : allTabs;

  // Safety net: if activeTab is somehow set to a tab this role can't see
  // (e.g. restored from a previous session under a different role),
  // fall back to the first tab this role is actually allowed to view.
  useEffect(() => {
    if (!tabs.some(t => t.key === activeTab) && tabs.length > 0) {
      setActiveTab(tabs[0].key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const inp = { padding:'8px 12px', border:`2px solid #e2e8f0`, borderRadius:8, fontSize:13, background:'white', cursor:'pointer', minWidth:160 };

  const renderTable = () => {
    if (loading) return <div style={{ textAlign:'center', padding:40, color:'#64748b' }}>⏳ {lbl('Chargement...','Loading...')}</div>;
    if (error) return <div style={{ textAlign:'center', padding:40, color:'#dc2626' }}>❌ {error}</div>;
    if (!data.length) return (
      <div style={{ textAlign:'center', padding:40, color:'#94a3b8', fontStyle:'italic' }}>
        {lbl(`Aucun résultat pour la section ${selectedSection}`, `No results for ${selectedSection} section`)}
      </div>
    );

    const th = (txt) => <th style={{ padding:'10px 12px', color:'white', fontSize:11, textTransform:'uppercase', textAlign:'left', background: color }}>{txt}</th>;
    const td = (txt, opts={}) => <td style={{ padding:'10px 12px', ...opts }}>{txt || '—'}</td>;

    if (activeTab === 'students') return (
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>{[lbl('#','#'), lbl('Matricule','Matricule'), lbl('Prénom','First Name'), lbl('Nom','Last Name'), lbl('Filière','Speciality'), lbl('Niveau','Level'), lbl('Contact','Contact')].map(h => <React.Fragment key={h}>{th(h)}</React.Fragment>)}</tr></thead>
        <tbody>{data.map((s,i) => <tr key={s.id} style={{ borderBottom:'1px solid #f1f5f9', background:i%2?'#f8fafc':'white' }}>
          {td(i+1)}{td(s.registration_number,{fontWeight:700,color})}
          {td(s.first_name)}{td(s.last_name)}{td(s.speciality)}{td(s.level)}{td(s.contact)}
        </tr>)}</tbody>
      </table>
    );

    if (activeTab === 'courses') return (
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>{['#', lbl('Code','Code'), lbl('Cours','Course'), lbl('Crédits','Credits'), lbl('Filière','Speciality'), lbl('Niveau','Level'), lbl('Semestre','Semester')].map(h => <React.Fragment key={h}>{th(h)}</React.Fragment>)}</tr></thead>
        <tbody>{data.map((c,i) => <tr key={c.id} style={{ borderBottom:'1px solid #f1f5f9', background:i%2?'#f8fafc':'white' }}>
          {td(i+1)}{td(c.course_code,{fontWeight:700})}{td(c.name)}{td(c.credit,{textAlign:'center'})}{td(c.speciality)}{td(c.level)}{td(c.semester)}
        </tr>)}</tbody>
      </table>
    );

    if (activeTab === 'teachers') return (
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>{['#', lbl('Prénom','First Name'), lbl('Nom','Last Name'), lbl('Contact','Contact'), lbl('Cours Assignés','Assigned Courses')].map(h => <React.Fragment key={h}>{th(h)}</React.Fragment>)}</tr></thead>
        <tbody>{data.map((t,i) => <tr key={t.id} style={{ borderBottom:'1px solid #f1f5f9', background:i%2?'#f8fafc':'white' }}>
          {td(i+1)}{td(t.first_name)}{td(t.last_name,{fontWeight:700})}{td(t.contact)}{td(t.courses)}
        </tr>)}</tbody>
      </table>
    );

    if (activeTab === 'grades') return (
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>{['#', lbl('Matricule','Matricule'), lbl('Étudiant','Student'), lbl('Cours','Course'), 'CC', lbl('Exam','Exam'), lbl('Moy.','Avg.')].map(h => <React.Fragment key={h}>{th(h)}</React.Fragment>)}</tr></thead>
        <tbody>{data.map((g,i) => {
          const avg = ((g.cc_mark*0.3)+(g.exam_mark*0.7)).toFixed(2);
          return <tr key={i} style={{ borderBottom:'1px solid #f1f5f9', background:i%2?'#f8fafc':'white' }}>
            {td(i+1)}{td(g.registration_number,{fontWeight:700,color})}{td(g.student_name)}{td(g.course_name)}
            {td(g.cc_mark,{textAlign:'center'})}{td(g.exam_mark,{textAlign:'center'})}
            <td style={{ padding:'10px 12px', textAlign:'center', fontWeight:700, color:parseFloat(avg)>=10?'#16a34a':'#dc2626' }}>{avg}</td>
          </tr>;
        })}</tbody>
      </table>
    );

    if (activeTab === 'fees') return (
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>{['#', lbl('Matricule','Matricule'), lbl('Étudiant','Student'), lbl('Filière','Speciality'), lbl('Niveau','Level'), lbl('Total Payé','Total Paid'), lbl('Solde','Balance')].map(h => <React.Fragment key={h}>{th(h)}</React.Fragment>)}</tr></thead>
        <tbody>{data.map((f,i) => <tr key={i} style={{ borderBottom:'1px solid #f1f5f9', background:i%2?'#f8fafc':'white' }}>
          {td(i+1)}{td(f.registration_number,{fontWeight:700,color})}{td(f.student_name)}{td(f.speciality)}{td(f.level)}
          {td(`${(f.total_paid||0).toLocaleString()} F`,{fontWeight:700,color:'#0f766e'})}
          {td(`${(f.balance||0).toLocaleString()} F`,{fontWeight:700,color:f.balance>0?'#dc2626':'#16a34a'})}
        </tr>)}</tbody>
      </table>
    );
    return null;
  };

  return (
    <div style={{ padding:'24px 28px', background:'#f8fafc', minHeight:'100vh' }}>

      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,${color},${color}cc)`, color:'white', borderRadius:14, padding:'14px 22px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          {/* FIX (item #8): the 🇬🇧 flag emoji renders as literal text
              "GB" on systems without flag-glyph support (common on
              Windows), which looked unprofessional. Using plain "EN"
              text instead, which always renders consistently. */}
          <div style={{ fontSize:20, fontWeight:800 }}>{selectedSection === 'Anglophone' ? 'EN' : '🇫🇷'} {selectedSection} Section</div>
          <div style={{ opacity:0.85, fontSize:12 }}>{lbl('Données séparées par section','Separate data by section')} — {selectedYear}</div>
        </div>
        <button onClick={() => navigate(-1)} style={{ background:'rgba(255,255,255,0.2)', color:'white', border:'none', padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13 }}>← {lbl('Retour','Back')}</button>
      </div>

      {/* Section toggle */}
      <div style={{ display:'flex', gap:10, marginBottom:18 }}>
        {['Anglophone','Francophone'].map(s => (
          <button key={s} onClick={() => setSelectedSection(s)} style={{
            padding:'10px 24px', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer',
            background: selectedSection===s ? color : 'white',
            color: selectedSection===s ? 'white' : '#475569',
            boxShadow: selectedSection===s ? `0 4px 12px ${color}44` : '0 2px 6px rgba(0,0,0,0.06)',
            transition:'all 0.2s'
          }}>
            {s==='Anglophone' ? 'EN' : '🇫🇷'} {s}
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding:'9px 18px', border:'none', borderRadius:8, fontWeight:700, fontSize:13, cursor:'pointer',
            background: activeTab===tab.key ? color : 'white',
            color: activeTab===tab.key ? 'white' : '#475569',
            boxShadow: activeTab===tab.key ? `0 4px 12px ${color}44` : '0 2px 6px rgba(0,0,0,0.06)',
          }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background:'white', borderRadius:10, padding:'14px 18px', marginBottom:16, display:'flex', gap:14, flexWrap:'wrap', alignItems:'flex-end', boxShadow:'0 2px 8px rgba(0,0,0,0.06)' }}>
        <div>
          <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', marginBottom:4 }}>{lbl('Filière','Speciality')}</label>
          <select value={selectedSpeciality} onChange={e => setSelectedSpeciality(e.target.value)} style={inp}>
            <option value="">{lbl('Toutes','All')}</option>
            {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', marginBottom:4 }}>{lbl('Niveau','Level')}</label>
          <select value={selectedLevel} onChange={e => setSelectedLevel(e.target.value)} disabled={!selectedSpeciality} style={{ ...inp, opacity:selectedSpeciality?1:0.5 }}>
            <option value="">{lbl('Tous','All')}</option>
            {availableLevels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        {(selectedSpeciality||selectedLevel) && (
          <button onClick={() => { setSelectedSpeciality(''); setSelectedLevel(''); }} style={{ padding:'8px 14px', border:'none', borderRadius:8, background:'#f1f5f9', color:'#475569', fontWeight:600, cursor:'pointer', fontSize:13 }}>
            ✕ {lbl('Réinitialiser','Reset')}
          </button>
        )}
        {!loading && data.length > 0 && (
          <div style={{ marginLeft:'auto', fontWeight:700, color, fontSize:14 }}>
            {data.length} {tabs.find(t=>t.key===activeTab)?.label}
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ background:'white', borderRadius:14, boxShadow:'0 4px 20px rgba(0,0,0,0.08)', overflow:'hidden' }}>
        <div style={{ overflowX:'auto' }}>{renderTable()}</div>
      </div>
    </div>
  );
}

export default SectionView;
