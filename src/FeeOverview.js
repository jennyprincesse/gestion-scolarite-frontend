// FeeOverview.js — corrected v3
// Speciality + Level filter (level depends on speciality)
// Only shows data when BOTH speciality and level are selected
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

const BASE = 'http://localhost:8000/api/Fees';

function FeeOverview() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [students, setStudents]         = useState([]);
  const [summary, setSummary]           = useState(null);
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels]             = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState(() => sessionStorage.getItem('feeOverview_speciality') || '');
  const [selectedLevel, setSelectedLevel]           = useState(() => sessionStorage.getItem('feeOverview_level') || '');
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
        if (d.success && d.years) {
          // FIX: the backend (get_academic_years) always returns
          // raw_year — matching on it directly. The previous version
          // tried several other field-name guesses and, if none matched,
          // fell back to using the YEAR VALUE ITSELF (e.g. "2025") as the
          // yearId — but yearId must be the internal YEAR_ID, not the
          // year value. That fallback could silently send a wrong id to
          // every fee endpoint below.
          const f = d.years.find(y => String(y.raw_year) === yv);
          if (f) setYearId(f.id);
        }
      }).catch(() => {});
  }, [selectedYear]);

  // Specialities
  useEffect(() => {
    if (!yearId) return;
    // Use the same speciality source as students/courses/teachers/grades
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => { if (d.success) setSpecialities(d.specialities); })
      .catch(() => {});
  }, [yearId]);

  // Levels — only those in selected speciality & year
  // On first run after restore from sessionStorage, keep the saved level.
  const isFirstLevelLoad = React.useRef(true);
  useEffect(() => {
    if (!selectedSpeciality || !yearId) {
      setLevels([]);
      if (!isFirstLevelLoad.current) setSelectedLevel('');
      return;
    }
    // Use the same levels source as students/courses/teachers/grades
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}${yearId ? `&year=${yearId}` : ''}`)
      .then(r => r.json())
      .then(d => { if (d.success) setLevels(d.levels); else setLevels([]); })
      .catch(() => setLevels([]));

    if (!isFirstLevelLoad.current) {
      setSelectedLevel('');
    }
    isFirstLevelLoad.current = false;
  }, [selectedSpeciality, yearId]);

  // Persist filter selections so returning to this page keeps them
  useEffect(() => {
    sessionStorage.setItem('feeOverview_speciality', selectedSpeciality || '');
  }, [selectedSpeciality]);

  useEffect(() => {
    sessionStorage.setItem('feeOverview_level', selectedLevel || '');
  }, [selectedLevel]);

  // Fetch overview — only when both selected
  const fetchOverview = useCallback(async () => {
    if (!yearId || !selectedSpeciality || !selectedLevel) {
      setStudents([]); setSummary(null); return;
    }
    setLoading(true); setError('');
    try {
      const url = `${BASE}/overview/?year_id=${yearId}&speciality_id=${selectedSpeciality}&level_id=${selectedLevel}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (!data.success) { setError(data.error || 'Error'); setLoading(false); return; }

      setSummary(data.summary);

      // For each student, fetch the SAME pension data used on the
      // "Manage" page, so the table always shows identical numbers.
      const withPension = await Promise.all(
        data.students.map(async (s) => {
          try {
            const pRes  = await fetch(`${BASE}/pension/${s.id}/?year_id=${yearId}`);
            const pData = await pRes.json();
            if (pData.success) {
              return {
                ...s,
                pension_total: pData.total_pension,
                pension_paid: pData.total_paid,
                pension_remaining: pData.remaining,
                pension_status: pData.fully_paid
                  ? 'PAID'
                  : (pData.total_paid > 0 ? 'PARTIAL' : 'UNPAID')
              };
            }
          } catch {}
          // Fallback to overview values if the pension call fails
          return s;
        })
      );

      setStudents(withPension);
    } catch { setError('Cannot connect to server'); }
    finally { setLoading(false); }
  }, [yearId, selectedSpeciality, selectedLevel]);

  useEffect(() => { fetchOverview(); }, [fetchOverview]);

  const regColor = ok => ok ? '#16a34a' : '#dc2626';
  const regBg    = ok => ok ? '#dcfce7' : '#fee2e2';

  return (
    <div className="all-courses-container">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .fee-report-print-title { display: block !important; }
          table { font-size: 10px !important; }
          th, td { padding: 5px 6px !important; }
          /* FIX (item #14): the on-screen table area scrolls for
             comfort, but that scrollbar/clipped-height behavior must
             not carry over to the printed page — it was showing as a
             visible cut-off/scroll line on the printout. */
          .table-wrapper, .table-container {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
          }
        }
        .fee-report-print-title { display: none; }
      `}</style>
      {/* Header */}
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #2) — hidden when printing, only the
              back button itself, not the title next to it. */}
          <button className="teachers-back-btn no-print" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('feeOverview')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
        {/* Print-only title — shows which class this report covers, since
            the filters (hidden when printing) won't be visible on paper. */}
        {selectedSpeciality && selectedLevel && (
          <p className="fee-report-print-title" style={{ margin: '2px 0 10px', fontWeight: 700 }}>
            {specialities.find(s => String(s.id) === String(selectedSpeciality))?.name || ''}
            {' — '}
            {levels.find(l => String(l.id) === String(selectedLevel))?.name || ''}
          </p>
        )}
        {summary && selectedSpeciality && selectedLevel && (
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {[
              { label: t('total'),            val: summary.total_students,        color:'#3b82f6' },
              { label: t('completeReg'),       val: summary.registration_complete, color:'#16a34a' },
              { label: t('incompleteReg'),     val: summary.registration_pending,  color:'#dc2626' },
              { label: t('paid'),              val: summary.pension_fully_paid,    color:'#10b981' },
              { label: t('unpaidStudents'),    val: summary.pension_unpaid,        color:'#ef4444' },
            ].map(s => (
              <div key={s.label} style={{
                background:'white', borderRadius:8, padding:'5px 12px',
                border:`2px solid ${s.color}`, textAlign:'center', minWidth:65
              }}>
                <div style={{ fontSize:16, fontWeight:700, color:s.color }}>{s.val}</div>
                <div style={{ fontSize:10, color:'#64748b' }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="filter-section">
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
      </div>

      {/* Action buttons */}
      <div className="no-print" style={{ display:'flex', gap:12, padding:'0 25px 15px', flexWrap:'wrap' }}>
        <button onClick={() => navigate('/fees/register')} style={{
          background:'white', color:'#3498db', border:'2px solid #3498db',
          borderRadius:8, padding:'8px 16px', cursor:'pointer',
          fontSize:13, fontWeight:600
        }}>
          {t('registerNewStudentBtn')}
        </button>
        <button onClick={() => navigate('/fees/pension-config')} style={{
          background:'white', color:'#9b59b6', border:'2px solid #9b59b6',
          borderRadius:8, padding:'8px 16px', cursor:'pointer',
          fontSize:13, fontWeight:600
        }}>
          {t('setPensionBtn')}
        </button>
        <button onClick={() => navigate('/fees/items')} style={{
          background:'white', color:'#e67e22', border:'2px solid #e67e22',
          borderRadius:8, padding:'8px 16px', cursor:'pointer',
          fontSize:13, fontWeight:600
        }}>
          {t('manageItemsBtn')}
        </button>
        {students.length > 0 && (
          <button onClick={() => window.print()} style={{
            background:'#1e3a8a', color:'white', border:'2px solid #1e3a8a',
            borderRadius:8, padding:'8px 16px', cursor:'pointer',
            fontSize:13, fontWeight:600, marginLeft:'auto'
          }}>
            🖨️ {t('print') || 'Imprimer'}
          </button>
        )}
      </div>

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error   && <div className="error-container"><p>{error}</p></div>}

      {/* Prompt when not fully filtered */}
      {!loading && !error && (!selectedSpeciality || !selectedLevel) && (
        <div className="no-selection-message">{t('noSelection')}</div>
      )}

      {/* Table */}
      {!loading && !error && selectedSpeciality && selectedLevel && (
        <div className="table-container">
          <div className="table-wrapper">
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:900 }}>
              <thead style={{ background:'#1e3a8a', position:'sticky', top:0, zIndex:10 }}>
                <tr>
                  {['#', t('studentName'), t('regNumber'), t('speciality'), t('level'),
                    t('registration'),
                    // FIX (item #18): icon removed from "Pension Total" header.
                    t('pensionTotal'),
                    `✅ ${t('pensionPaid')}`,
                    `⏳ ${t('remaining')}`,
                    t('action')].map(h => (
                    <th key={h} style={{ padding:'9px 8px', color:'white',
                      fontSize:10, textTransform:'uppercase', textAlign:'center' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr><td colSpan="10" className="no-data">{t('noStudents')}</td></tr>
                ) : students.map((s, i) => {
                  // Recompute on the frontend too, so display is always consistent
                  // regardless of how the backend orders fields.
                  const total     = Number(s.pension_total) || 0;
                  const paid      = Number(s.pension_paid) || 0;
                  const remaining = Math.max(0, total - paid);

                  return (
                  <tr key={s.id} style={{ borderBottom:'1px solid #e2e8f0',
                    background: i%2===0 ? 'white' : '#f8fafc', fontSize:12.5 }}>
                    <td className="text-center" style={{ padding:'7px' }}>{i+1}</td>
                    <td style={{ padding:'7px', fontWeight:600 }}>{s.name}</td>
                    <td className="text-center" style={{ padding:'7px' }}>{s.registration_number}</td>
                    <td className="text-center" style={{ padding:'7px' }}>{s.speciality}</td>
                    <td className="text-center" style={{ padding:'7px' }}>{s.level}</td>
                    <td className="text-center" style={{ padding:'7px' }}>
                      <span style={{
                        background: regBg(s.registration_complete),
                        color: regColor(s.registration_complete),
                        padding:'2px 8px', borderRadius:20, fontSize:10, fontWeight:700
                      }}>
                        {s.registration_complete ? t('complete') : s.registration_status}
                      </span>
                    </td>
                    {/* Total pension due for this student's class */}
                    <td className="text-center" style={{ padding:'7px', fontWeight:600, color:'#1e293b' }}>
                      {total.toLocaleString()} F
                    </td>
                    {/* Amount the student has actually paid so far */}
                    <td className="text-center" style={{ padding:'7px', color:'#16a34a', fontWeight:700 }}>
                      {paid.toLocaleString()} F
                    </td>
                    {/* What is left = total - paid */}
                    <td className="text-center" style={{
                      padding:'7px', fontWeight:700,
                      color: remaining > 0 ? '#dc2626' : '#16a34a'
                    }}>
                      {remaining.toLocaleString()} F
                    </td>
                    <td className="text-center no-print" style={{ padding:'7px' }}>
                      <button className="view-btn"
                        onClick={() => navigate(`/fees/student/${s.id}`)}>
                        {t('manage')}
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default FeeOverview;
