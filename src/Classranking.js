// classranking.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Classranking.css';

function ClassRanking() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  // FIX (item #14 — slow printing): the browser has to decode the logo
  // image the first time it's needed. If that first time is the moment
  // window.print() is called, the print dialog visibly stalls waiting
  // on it. Preloading it once, as soon as the page mounts, means it's
  // already decoded and cached by the time anyone clicks Print.
  const logoPreloaded = useRef(false);
  useEffect(() => {
    if (logoPreloaded.current) return;
    logoPreloaded.current = true;
    const img = new Image();
    img.src = '/logo.png';
  }, []);
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels]             = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLevel, setSelectedLevel]           = useState('');
  const [selectedYear, setSelectedYear]             = useState('');
  const [students, setStudents]         = useState([]);
  const [meta, setMeta]                 = useState(null);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

  // Pick up academic year from header
  useEffect(() => {
    const saved = localStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);

    const handler = (e) => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', handler);
    return () => window.removeEventListener('academicYearChanged', handler);
  }, []);

  // Load filter dropdowns when year changes
  const fetchFilters = useCallback(async () => {
    if (!selectedYear) return;
    try {
      const res  = await fetch(
        `http://localhost:8000/api/Students/ranking-filters/?year=${encodeURIComponent(selectedYear)}`
      );
      const data = await res.json();
      if (data.success) {
        setSpecialities(data.specialities);
        setLevels(data.levels);
      }
    } catch (e) {
      console.error('Filter fetch error:', e);
    }
  }, [selectedYear]);

  useEffect(() => { fetchFilters(); }, [fetchFilters]);

  // Fetch ranking
  const fetchRanking = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel || !selectedYear) return;
    setLoading(true);
    setError('');
    setStudents([]);
    setMeta(null);
    try {
      const url =
        `http://localhost:8000/api/Students/ranking/` +
        `?speciality_id=${selectedSpeciality}` +
        `&level_id=${selectedLevel}` +
        `&year=${encodeURIComponent(selectedYear)}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
        setMeta({
          speciality_name: data.speciality_name,
          level_name:      data.level_name,
          academic_year:   data.academic_year,
          total_students:  data.total_students,
        });
      } else {
        setError(data.error || t('errorLoading') + ' ' + t('classRankingTitle').toLowerCase());
      }
    } catch (e) {
      setError(t('cannotConnect'));
    } finally {
      setLoading(false);
    }
  }, [selectedSpeciality, selectedLevel, selectedYear]);

  useEffect(() => { fetchRanking(); }, [fetchRanking]);

  // FIX (item #12): plain rank numbers instead of medal icons.
  const getRankBadge = (rank) => `${rank}`;

  // FIX (item #12 — print file name): browsers use document.title as the
  // default "Save as" file name when printing to PDF. Set it to the
  // right language right before printing, then restore it afterward so
  // the rest of the app / browser tab isn't affected.
  const originalTitleRef = useRef(document.title);
  const handlePrint = () => {
    originalTitleRef.current = document.title;
    document.title = t('classRankingTitle');
    window.print();
  };
  useEffect(() => {
    const restore = () => { document.title = originalTitleRef.current; };
    window.addEventListener('afterprint', restore);
    return () => window.removeEventListener('afterprint', restore);
  }, []);

  return (
    <div className="ranking-container">
      <style>{`
        @media print {
          .no-print { display:none !important; }
          .ranking-print-title { display:block !important; }

          /* FIX (item #12): logo sat too far down at print time — pull
             it back up right under the page's top margin instead of
             adding extra top margin. */
          /* FIX (item #8): the blue title bar uses a -20px top margin
             to bleed to the card's edge (see .ranking-title in the
             CSS). That negative pull was eating the entire gap we set
             here and then some, dragging the bar up to actually
             overlap/touch the logo. Compensating for that -20px pull
             (35px set here → 20px absorbed by the bar's own negative
             margin, 15px left over as real visible clearance) is what
             actually pushes the bar 15px clear of the logo, not just
             changing this number in isolation. */
          .print-only-logo-header { margin-top: 0 !important; margin-bottom: 35px !important; }

          /* FIX: the element that actually sits right below the logo
             at print time is the meta pill strip (.ranking-meta), not
             the table — the table-wrapper fix alone never touched the
             real gap needed here. */
          .ranking-meta {
            margin-top: 10px !important;
          }
          .ranking-table-wrapper, .table-wrapper, .table-container {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
          }
          table {
            width: 100% !important; min-width: 0 !important;
            font-size: 10px !important;
          }
          th, td { padding: 5px 6px !important; }
          @page { size: A4 portrait; margin: 10mm; }
          .print-only-logo-header { display:flex !important; justify-content:center; }
        }
        .ranking-print-title { display:none; }
      `}</style>

      {/* ── Filter bar ── */}
      <div className="ranking-header">
        <div className="print-only-logo-header" style={{ display:'none' }}>
          <img src="/logo.png" alt="Logo" style={{ width:44, height:44, objectFit:'contain' }} />
        </div>
        <h2 className="ranking-title">
          {/* Back arrow (item #5) — inside the bar so the existing
              full-bleed blue header style is preserved. */}
          <button className="back-arrow-btn no-print" onClick={() => navigate(-1)} aria-label={t('back') || 'Back'} title={t('back') || 'Back'}>←</button>
          {t('classRankingTitle')} {selectedYear && `— ${selectedYear}`}
        </h2>
        <p className="ranking-print-title" style={{ margin:'2px 0 10px', fontWeight:700 }}>
          {meta ? `${meta.speciality_name} — ${t('level')} ${meta.level_name} — ${meta.academic_year}` : ''}
        </p>

        <div className="ranking-filters no-print">
          <div className="filter-group">
            <label>{t('speciality')}</label>
            <select
              value={selectedSpeciality}
              onChange={(e) => { setSelectedSpeciality(e.target.value); setSelectedLevel(''); }}
              className="filter-select"
            >
              <option value="">{t('selectSpeciality')}</option>
              {specialities.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>{t('level')}</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="filter-select"
              disabled={!selectedSpeciality}
            >
              <option value="">{t('selectLevel')}</option>
              {levels.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>

          {students.length > 0 && (
            <button onClick={handlePrint} style={{
              background:'#1e3a8a', color:'white', border:'none',
              padding:'9px 18px', borderRadius:8, cursor:'pointer',
              fontSize:13, fontWeight:600, alignSelf:'flex-end'
            }}>🖨️ {t('print')}</button>
          )}
        </div>
      </div>

      {/* ── Meta pill strip ── */}
      {meta && !loading && students.length > 0 && (
        <div className="ranking-meta">
          <span className="meta-pill blue">{meta.speciality_name}</span>
          <span className="meta-pill purple">{t('level')} {meta.level_name}</span>
          <span className="meta-pill gray">{meta.academic_year}</span>
          <span className="meta-pill green">{meta.total_students} {t('students')}</span>
          <span className="meta-pill orange">{t('passNote')}</span>
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div className="ranking-loading">
          <div className="spinner"></div>
          <p>{t('loadingData')}</p>
        </div>
      )}

      {/* ── Error ── */}
      {error && <div className="ranking-error">{error}</div>}

      {/* ── Prompt ── */}
      {!loading && !error && (!selectedSpeciality || !selectedLevel) && (
        <div className="ranking-prompt">
          {t('selectSpecLevelHint')}
        </div>
      )}

      {/* ── Table ── */}
      {!loading && !error && students.length > 0 && (
        <div className="ranking-table-wrapper">
          <table className="ranking-table">
            <thead>
              <tr>
                <th>{t('rank') || 'RANK'}</th>
                <th>{t('studentName')}</th>
                <th>{t('regNumber')}</th>
                <th>{t('ccMark')}</th>
                <th>{t('normalMark')}</th>
                <th>{t('combined') || 'COMBINED'}</th>
                <th>{t('average')}</th>
                <th>{t('status')}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr
                  key={s.id}
                  className={
                    s.rank <= 3
                      ? `top-rank rank-${s.rank}`
                      : s.passed ? 'pass-row' : 'fail-row'
                  }
                >
                  <td className="rank-cell">{getRankBadge(s.rank)}</td>
                  <td className="name-cell">{s.name}</td>
                  <td className="center">{s.registration_number}</td>
                  <td className="center">{s.total_cc}</td>
                  <td className="center">{s.total_normal}</td>
                  <td className="center bold">{s.combined_total}</td>
                  <td className="center bold">{s.average}</td>
                  <td className="center">
                    <span className={`status-badge ${s.passed ? 'pass' : 'fail'}`}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && selectedSpeciality && selectedLevel && students.length === 0 && (
        <div className="ranking-prompt">
          {t('noStudentsFoundForCourse')} {selectedYear}.
        </div>
      )}
    </div>
  );
}

export default ClassRanking;