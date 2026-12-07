// classresultsummary.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Classresultsummary.css';

function ClassResultSummary() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  // FIX (item #14 — slow printing): preload/decode the logo as soon as
  // the page mounts instead of leaving the browser to fetch+decode it
  // the moment window.print() is called, which is what made the print
  // dialog feel slow to open.
  const logoPreloaded = useRef(false);
  useEffect(() => {
    if (logoPreloaded.current) return;
    logoPreloaded.current = true;
    const img = new Image();
    img.src = '/logo.png';
  }, []);
  const [specialities,       setSpecialities]       = useState([]);
  const [levels,             setLevels]             = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLevel,      setSelectedLevel]      = useState('');
  const [selectedYear,       setSelectedYear]       = useState('');
  const [summary,            setSummary]            = useState(null);
  const [loading,            setLoading]            = useState(false);
  const [error,              setError]              = useState('');

  // Academic year from header
  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const handler = (e) => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', handler);
    return () => window.removeEventListener('academicYearChanged', handler);
  }, []);

  // Filter dropdowns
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
    } catch (e) { console.error(e); }
  }, [selectedYear]);

  useEffect(() => { fetchFilters(); }, [fetchFilters]);

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel || !selectedYear) return;
    setLoading(true);
    setError('');
    setSummary(null);
    try {
      const url =
        `http://localhost:8000/api/Students/result-summary/` +
        `?speciality_id=${selectedSpeciality}` +
        `&level_id=${selectedLevel}` +
        `&year=${encodeURIComponent(selectedYear)}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      } else {
        setError(data.error || t('errorLoading') + ' ' + t('classResultSummaryTitle').toLowerCase());
      }
    } catch (e) {
      setError(t('cannotConnect'));
    } finally {
      setLoading(false);
    }
  }, [selectedSpeciality, selectedLevel, selectedYear]);

  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  const passRateColor = (rate) => {
    if (rate >= 75) return '#16a34a';
    if (rate >= 50) return '#d97706';
    return '#dc2626';
  };

  // FIX (item #13 — print file name): document.title becomes the default
  // "Save as" file name when printing to PDF. Set it in the right
  // language right before printing, restore it afterward.
  const originalTitleRef = useRef(document.title);
  const handlePrint = () => {
    originalTitleRef.current = document.title;
    document.title = t('classResultSummaryTitle');
    window.print();
  };
  useEffect(() => {
    const restore = () => { document.title = originalTitleRef.current; };
    window.addEventListener('afterprint', restore);
    return () => window.removeEventListener('afterprint', restore);
  }, []);

  return (
    <div className="summary-container">
      <style>{`
        @media print {
          .no-print { display:none !important; }
          .summary-print-title { display:block !important; }

          /* FIX (item #13): logo sat too far down at print time — pull
             it back up right under the page's top margin. */
          /* FIX (item #8): same fix as Classranking.js — the blue bar's
             own -20px top margin was eating the gap entirely, pulling
             it up to touch/overlap the logo. 35px here nets out to a
             real 15px of clearance after that pull. */
          .print-only-logo-header { margin-top: 0 !important; margin-bottom: 35px !important; }

          /* FIX: the element right after the logo at print time is the
             class-identity chip strip, not the table — targeting the
             table-wrapper alone never created the actual gap needed. */
          .class-identity {
            margin-top: 10px !important;
          }
          .table-wrapper, .table-container, .course-table-wrapper {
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
        .summary-print-title { display:none; }
      `}</style>

      {/* ── Header ── */}
      <div className="summary-header">
        <div className="print-only-logo-header" style={{ display:'none' }}>
          <img src="/logo.png" alt="Logo" style={{ width:44, height:44, objectFit:'contain' }} />
        </div>
        <div className="summary-title-row">
          <h2 className="summary-title">
            {/* Back arrow (item #5) — inside the bar so the existing
                full-bleed blue header style is preserved. */}
            <button className="summary-back-btn no-print" onClick={() => navigate(-1)} aria-label={t('back') || 'Back'} title={t('back') || 'Back'}>←</button>
            {t('classResultSummaryTitle')} {selectedYear && `— ${selectedYear}`}
          </h2>
        </div>
        <p className="summary-print-title" style={{ margin:'2px 0 10px', fontWeight:700 }}>
          {summary ? `${summary.speciality_name} — ${t('level')} ${summary.level_name} — ${summary.academic_year}` : ''}
        </p>

        <div className="summary-filters no-print">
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

          {summary && (
            <button onClick={handlePrint} style={{
              background:'#1e3a8a', color:'white', border:'none',
              padding:'9px 18px', borderRadius:8, cursor:'pointer',
              fontSize:13, fontWeight:600, alignSelf:'flex-end'
            }}>🖨️ {t('print')}</button>
          )}
        </div>
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="summary-loading">
          <div className="spinner"></div>
          <p>{t('calculatingResults')}</p>
        </div>
      )}

      {/* ── Error ── */}
      {error && <div className="summary-error">{error}</div>}

      {/* ── Prompt ── */}
      {!loading && !error && (!selectedSpeciality || !selectedLevel) && (
        <div className="summary-prompt">
          {t('selectSpecLevelSummaryHint')}
        </div>
      )}

      {/* ── Summary cards + course table ── */}
      {!loading && !error && summary && (
        <>
          {/* Class identity */}
          <div className="class-identity">
            <span className="ci-chip blue">{summary.speciality_name}</span>
            <span className="ci-chip purple">{t('level')} {summary.level_name}</span>
            <span className="ci-chip gray">{summary.academic_year}</span>
          </div>

          {/* Stat cards */}
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">{t('totalStudents')}</div>
              <div className="stat-value blue">{summary.total_students}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('passed')}</div>
              <div className="stat-value green">{summary.pass_count}</div>
              <div className="stat-sub">{t('passNote')}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('failed')}</div>
              <div className="stat-value red">{summary.fail_count}</div>
              {/* FIX (item #13): was a hardcoded English "avg < 10" no
                  matter the selected language — now follows lang like
                  everything else on this page. */}
              <div className="stat-sub">{lang === 'fr' ? 'moy < 10' : 'avg < 10'}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('passRate')}</div>
              <div
                className="stat-value"
                style={{ color: passRateColor(summary.pass_rate) }}
              >
                {summary.pass_rate}%
              </div>
              {/* Mini progress bar */}
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${summary.pass_rate}%`,
                    background: passRateColor(summary.pass_rate),
                  }}
                />
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('classAverage')}</div>
              <div className="stat-value purple">{summary.class_average}</div>
              <div className="stat-sub">{t('outOf20')}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('highestAverage')}</div>
              <div className="stat-value gold">{summary.highest_average}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('lowestAverage')}</div>
              <div className="stat-value orange">{summary.lowest_average}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">{t('passThreshold')}</div>
              <div className="stat-value gray">{summary.pass_threshold}</div>
              <div className="stat-sub">(CC + {t('normalMark')}) / 2</div>
            </div>
          </div>

          {/* Course breakdown */}
          {summary.course_breakdown && summary.course_breakdown.length > 0 && (
            <div className="course-section">
              <h3 className="course-section-title">{t('courseBreakdown')}</h3>
              <div className="course-table-wrapper">
                <table className="course-table">
                  <thead>
                    <tr>
                      <th>{t('courseCol')}</th>
                      <th>{t('codeCol')}</th>
                      <th>{t('creditCol')}</th>
                      <th>{t('avgCC')}</th>
                      <th>{t('avgNormal')}</th>
                      <th>{t('courseAvg')}</th>
                      <th>{t('passCol')}</th>
                      <th>{t('failCol')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.course_breakdown.map((c) => (
                      <tr key={c.course_id}>
                        <td className="course-name">{c.course_name}</td>
                        <td className="center code">{c.course_code}</td>
                        <td className="center">{c.credit}</td>
                        <td className="center">{c.avg_cc}</td>
                        <td className="center">{c.avg_normal}</td>
                        <td className="center bold"
                          style={{ color: c.course_average >= 10 ? '#16a34a' : '#dc2626' }}
                        >
                          {c.course_average}
                        </td>
                        <td className="center">
                          <span className="mini-badge pass">{c.pass_count}</span>
                        </td>
                        <td className="center">
                          <span className="mini-badge fail">{c.fail_count}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !error && selectedSpeciality && selectedLevel && !summary && (
        <div className="summary-prompt">{t('noDataFoundForClass')} {selectedYear}.</div>
      )}
    </div>
  );
}

export default ClassResultSummary;