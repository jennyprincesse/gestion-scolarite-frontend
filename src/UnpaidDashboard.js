// UnpaidDashboard.js
// Shows 3 tabs: Incomplete Registration | Unpaid Pension | Both Pending
// Speciality + Level filter (level depends on speciality, shows only available levels)
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

const BASE = 'http://localhost:8000/api/Fees';

function UnpaidDashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [tab, setTab]                   = useState('registration');
  const [students, setStudents]         = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels]             = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState(() => sessionStorage.getItem('unpaidDash_speciality') || '');
  const [selectedLevel, setSelectedLevel]           = useState(() => sessionStorage.getItem('unpaidDash_level') || '');
  const [yearId, setYearId]             = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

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

  // Specialities
  // FIX: was `${BASE}/specialities/?year_id=...` — a Fees-only endpoint.
  // Specialities are a global shared catalog (not year-scoped), so this
  // now uses the master endpoint like every other module, and drops the
  // year_id param (master ignores it, and specialities/levels don't
  // belong to a specific year anyway).
  useEffect(() => {
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => { if (d.success) setSpecialities(d.specialities); })
      .catch(() => {});
  }, [yearId]);

  // Levels — only levels in selected speciality & year
  const isFirstLevelLoad = React.useRef(true);
  useEffect(() => {
    if (!selectedSpeciality || !yearId) {
      setLevels([]);
      if (!isFirstLevelLoad.current) setSelectedLevel('');
      return;
    }
    // FIX: was `${BASE}/levels/?speciality_id=...&year_id=...` — the same
    // Fees-only endpoint fixed earlier in PensionConfig.js/updatestudent.js.
    // Now uses the shared master endpoint.
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}`)
      .then(r => r.json())
      .then(d => { if (d.success) setLevels(d.levels); else setLevels([]); })
      .catch(() => setLevels([]));

    if (!isFirstLevelLoad.current) {
      setSelectedLevel('');
    }
    isFirstLevelLoad.current = false;
  }, [selectedSpeciality, yearId]);

  // Persist selections
  useEffect(() => {
    sessionStorage.setItem('unpaidDash_speciality', selectedSpeciality || '');
  }, [selectedSpeciality]);

  useEffect(() => {
    sessionStorage.setItem('unpaidDash_level', selectedLevel || '');
  }, [selectedLevel]);

  // Fetch data
  const fetchData = useCallback(async () => {
    if (!yearId || !selectedSpeciality || !selectedLevel) {
      setStudents([]); return;
    }
    setLoading(true); setError('');
    try {
      let url = `${BASE}/overview/?year_id=${yearId}&speciality_id=${selectedSpeciality}&level_id=${selectedLevel}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) {
        let filtered = data.students;
        if (tab === 'registration') {
          filtered = filtered.filter(s => !s.registration_complete);
        } else if (tab === 'pension') {
          filtered = filtered.filter(s => s.pension_status !== 'PAID');
        } else {
          filtered = filtered.filter(s => !s.registration_complete && s.pension_status !== 'PAID');
        }
        setStudents(filtered);
      } else setError(data.error || 'Error');
    } catch { setError('Cannot connect to server'); }
    finally { setLoading(false); }
  }, [yearId, selectedSpeciality, selectedLevel, tab]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const tabStyle = (active) => ({
    padding: '10px 20px', border: 'none', cursor: 'pointer',
    fontWeight: 700, fontSize: 13,
    background: active ? '#1e3a8a' : '#f1f5f9',
    color: active ? 'white' : '#475569',
    borderRadius: '8px 8px 0 0',
    transition: 'all 0.2s',
  });

  const TABS = [
    { key: 'registration', label: t('incompleteRegistration') },
    { key: 'pension',      label: t('unpaidPension') },
    { key: 'both',         label: t('bothPending') },
  ];

  const noDataMsg = tab === 'registration' ? t('noIncomplete')
    : tab === 'pension' ? t('noUnpaid') : t('noBoth');

  return (
    <div className="all-courses-container">
      <style>{`
        @media print {
          .no-print { display:none !important; }
          .unpaid-print-title { display:block !important; }

          /* FIX: .table-wrapper had overflow-x:auto for on-screen
             horizontal scrolling — during print that produced a visible
             scrollbar artifact and silently cut off whichever columns
             (Speciality/Level) fell past the visible width, since the
             table's minWidth (800px) is wider than a printed page.
             Print must let the table flow freely and shrink to the
             page width instead of scrolling. */
          .table-wrapper, .table-container {
            height:auto !important; min-height:0 !important;
            overflow:visible !important;
            box-shadow:none !important; border:none !important; border-radius:0 !important;
          }
          table {
            width:100% !important; min-width:0 !important; table-layout:auto !important;
            font-size: 10px !important;
          }
          th, td { padding: 5px 6px !important; }
          thead tr, thead th {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page { size: A4 landscape; margin: 10mm; }
          .print-only-logo-header { display:flex !important; justify-content:center; margin-bottom:8px; }
        }
        .unpaid-print-title { display:none; }
      `}</style>
      <div className="courses-header">
        {/* Print-only logo header — same icon as the sidebar/transcript,
            so every printed document carries the same institution mark. */}
        <div className="print-only-logo-header" style={{ display:'none' }}>
          <img src="/logo.png" alt="Logo" style={{ width:44, height:44, objectFit:'contain' }} />
        </div>
        <div className="courses-header-title no-print">
          {/* Back arrow (item #2) */}
          <button className="teachers-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
        </div>
        <h2>{t('unpaidStudents')} {selectedYear && `— ${selectedYear}`}</h2>
        {/* Print-only subtitle — shows WHICH of the 3 lists this is
            (Incomplete Registration / Unpaid Pension / Both Pending),
            since the tab buttons themselves are hidden on paper. */}
        <p className="unpaid-print-title" style={{ margin:'2px 0 10px', fontWeight:700, fontSize:14 }}>
          {TABS.find(tb => tb.key === tab)?.label}
          {selectedSpeciality && selectedLevel
            ? ` — ${specialities.find(s => String(s.id) === String(selectedSpeciality))?.name || ''} ${levels.find(l => String(l.id) === String(selectedLevel))?.name || ''}`
            : ''}
        </p>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          {students.length > 0 && (
            <button className="no-print" onClick={() => window.print()} style={{
              background:'#991b1b', color:'white', border:'none',
              padding:'8px 16px', borderRadius:8, cursor:'pointer', fontSize:13, fontWeight:700
            }}>🖨️ {t('print') || 'Print'}</button>
          )}
        </div>
        {students.length > 0 && (
          <div className="header-count">
            <strong>{students.length}</strong> {t('studentsCount')}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="filter-section no-print">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}</label>
            <select className="filter-select" value={selectedSpeciality}
              onChange={e => { setSelectedSpeciality(e.target.value); setSelectedLevel(''); }}>
              <option value="">{t('allSpecialities')}</option>
              {specialities.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>{t('level')}</label>
            <select className="filter-select" value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              disabled={!selectedSpeciality}>
              <option value="">{t('allLevels')}</option>
              {levels.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
        </div>
        {(!selectedSpeciality || !selectedLevel) && (
          <p style={{ color:'#94a3b8', fontSize:13, marginTop:10 }}>
            {t('noSelection')}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="no-print" style={{ display:'flex', gap:4, padding:'0 25px', marginBottom:0 }}>
        {TABS.map(tb => (
          <button key={tb.key} style={tabStyle(tab === tb.key)}
            onClick={() => setTab(tb.key)}>
            {tb.label}
          </button>
        ))}
      </div>

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error   && <div className="error-container"><p>{error}</p></div>}

      {!loading && !error && selectedSpeciality && selectedLevel && (
        <div className="table-container" style={{ borderRadius:'0 12px 12px 12px' }}>
          <div className="table-wrapper">
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:800 }}>
              <thead style={{ background:'#991b1b', position:'sticky', top:0, zIndex:10 }}>
                <tr>
                  {['#', t('studentName'), t('regNumber'), t('speciality'), t('level'),
                    tab !== 'pension' ? t('missingItems') : null,
                    tab !== 'registration' ? t('pensionRemaining') : null,
                    t('action')
                  ].filter(Boolean).map(h => (
                    <th key={h} className={h === t('action') ? 'no-print' : ''} style={{ padding:'12px 10px', color:'white',
                      fontSize:11, textTransform:'uppercase', textAlign:'center' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr><td colSpan="8" className="no-data">{noDataMsg}</td></tr>
                ) : students.map((s, i) => (
                  <tr key={s.id} style={{ borderBottom:'1px solid #e2e8f0',
                    background: i%2===0 ? '#fff5f5' : 'white' }}>
                    <td className="text-center" style={{ padding:'10px' }}>{i+1}</td>
                    <td style={{ padding:'10px', fontWeight:600 }}>{s.name}</td>
                    <td className="text-center" style={{ padding:'10px' }}>{s.registration_number}</td>
                    <td className="text-center" style={{ padding:'10px' }}>{s.speciality}</td>
                    <td className="text-center" style={{ padding:'10px' }}>{s.level}</td>
                    {tab !== 'pension' && (
                      <td className="text-center" style={{ padding:'10px' }}>
                        <span style={{ background:'#fee2e2', color:'#991b1b',
                          padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                          {s.total_items - s.brought_items} {t('missingItems')}
                        </span>
                      </td>
                    )}
                    {tab !== 'registration' && (
                      <td className="text-center" style={{ padding:'10px',
                        fontWeight:700, color:'#dc2626' }}>
                        {s.pension_remaining.toLocaleString()} F
                      </td>
                    )}
                    <td className="text-center no-print" style={{ padding:'10px' }}>
                      <button className="view-btn"
                        onClick={() => navigate(`/fees/student/${s.id}`)}>
                        {t('manage')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default UnpaidDashboard;
