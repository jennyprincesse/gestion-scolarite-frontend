// GradeCompletion.js — Grade Completion Check (item #7, redesigned)
//
// Purpose: help the person using the app see who is LACKING marks.
// Choose a speciality and a level, and for EVERY course of that program
// the page lists ALL the registered students, each with their CC mark,
// Normal mark, final average and a decision (pass / resit). A student
// with no mark (never sat the exam, or not entered yet) is shown in red.
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

const GREEN = { bg: '#f0fdf4', badgeBg: '#dcfce7', badgeFg: '#15803d' };
const RED   = { bg: '#fef2f2', badgeBg: '#fee2e2', badgeFg: '#b91c1c' };

function GradeCompletion() {
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);
  const navigate = useNavigate();

  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [courses, setCourses] = useState([]);
  const [studentsCount, setStudentsCount] = useState(0);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  useEffect(() => {
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json())
      .then(d => { if (d.success) setSpecialities(d.specialities); })
      .catch(() => {});
    fetch('http://localhost:8000/api/Register/master/levels/')
      .then(r => r.json())
      .then(d => { if (d.success) setLevels(d.levels); })
      .catch(() => {});
  }, []);

  const fetchCompletion = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel) { setCourses([]); return; }
    setLoading(true); setError('');
    try {
      const yearVal = selectedYear ? selectedYear.split('-')[0] : '';
      let url = `http://localhost:8000/api/Grades/completion/?speciality_id=${selectedSpeciality}&level_id=${selectedLevel}&_=${Date.now()}`;
      if (yearVal) url += `&year=${yearVal}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) { setCourses(data.courses); setStudentsCount(data.students_count); }
      else setError(data.error || t('error'));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedSpeciality, selectedLevel, selectedYear, t]);

  useEffect(() => { fetchCompletion(); }, [fetchCompletion]);

  const decision = (status) => {
    switch (status) {
      case 'pass':       return { text: lbl('Admis', 'Pass'), c: GREEN };
      case 'fail':       return { text: lbl('Rattrapage', 'Resit'), c: RED };
      case 'incomplete': return { text: lbl('Note manquante', 'Mark missing'), c: RED };
      default:           return { text: lbl('Pas de note', 'No mark'), c: RED };
    }
  };

  const markCell = (value) => (
    value === null || value === undefined
      ? <td className="text-center" style={{ background: '#fecaca', color: '#b91c1c', fontWeight: 700 }}>—</td>
      : <td className="text-center">{value}</td>
  );

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          <button className="grades-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{lbl('Vérification des Notes', 'Grade Completion Check')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <select className="filter-select" value={selectedSpeciality} onChange={e => setSelectedSpeciality(e.target.value)}>
            <option value="">{t('selectSpeciality')}</option>
            {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="filter-select" value={selectedLevel} onChange={e => setSelectedLevel(e.target.value)}>
            <option value="">{t('selectLevel')}</option>
            {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>

      {/* FIX (item #3 — "shows 3 courses but only 2 display"): found at
          last. allcourses.css's .all-courses-container is
          `overflow: hidden` and expects exactly ONE `.table-container`
          (flex:1; overflow:auto) as its single scrollable region — that
          pattern is built for a page with one table. This page stacks
          one such block PER COURSE, so with 3+ of them as direct flex
          children of an overflow:hidden parent, the flex algorithm
          shrinks them to fit and the ones that don't fit get silently
          clipped — not scrolled to, just cut off. Wrapping everything in
          ONE scrollable region (this div) makes it the single flex:1
          child allcourses.css expects, and every course section inside
          it just flows normally and is always reachable by scrolling. */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error && <div className="error-container"><p>{error}</p></div>}

      {(!selectedSpeciality || !selectedLevel) && !loading && (
        <div className="no-selection-message">
          {lbl('Sélectionnez une filière et un niveau', 'Select a speciality and a level')}
        </div>
      )}

      {selectedSpeciality && selectedLevel && !loading && !error && (
        <>
          <div style={{ margin: '0 25px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <strong>{studentsCount} {lbl('étudiant(s) inscrit(s)', 'registered student(s)')} — {courses.length} {lbl('cours', 'course(s)')}</strong>
            <label style={{ fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={onlyProblems} onChange={e => setOnlyProblems(e.target.checked)} />
              {lbl('Afficher seulement les notes manquantes et les rattrapages', 'Show only missing marks and resits')}
            </label>
          </div>

          {courses.length === 0 && (
            <div className="no-selection-message">{lbl('Aucun cours pour ce programme', 'No courses for this program')}</div>
          )}

          {courses.map(course => {
            const list = course.students || [];  // defensive: never crash/skip a course block
            const rows = onlyProblems ? list.filter(s => s.status !== 'pass') : list;
            return (
              <div key={course.course_id} style={{ margin: '0 25px 22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 16, color: '#1e293b' }}>
                    {course.course_name}
                    {course.course_code && <span style={{ fontWeight: 400, color: '#64748b' }}> ({course.course_code})</span>}
                    {course.semester && <span style={{ fontWeight: 400, color: '#64748b' }}> — {course.semester}</span>}
                  </h3>
                  <span style={{ fontSize: 13 }}>
                    <span style={{ color: GREEN.badgeFg, fontWeight: 700 }}>{course.counts.passed} {lbl('admis', 'passed')}</span>
                    {' · '}
                    <span style={{ color: RED.badgeFg, fontWeight: 700 }}>{course.counts.failed} {lbl('rattrapage', 'resit')}</span>
                    {' · '}
                    <span style={{ color: RED.badgeFg, fontWeight: 700 }}>{course.counts.missing} {lbl('sans note', 'no mark')}</span>
                  </span>
                </div>
                <div className="course-completion-table">
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>{t('studentName')}</th>
                          <th>{t('regNumber')}</th>
                          <th>CC</th>
                          <th>{lbl('Normal', 'Normal')}</th>
                          <th>{lbl('Moyenne finale', 'Final average')}</th>
                          <th>{lbl('Décision', 'Decision')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr><td colSpan="7" className="no-data">
                            {list.length === 0
                              ? lbl('Aucun étudiant inscrit', 'No registered students')
                              : lbl('Tout est en ordre pour ce cours', 'Everything is in order for this course')}
                          </td></tr>
                        ) : rows.map((s, i) => {
                          const d = decision(s.status);
                          return (
                            <tr key={s.student_id} style={{ background: d.c.bg }}>
                              <td className="text-center">{i + 1}</td>
                              <td>{s.student_name}</td>
                              <td className="text-center">{s.registration_number}</td>
                              {markCell(s.cc_mark)}
                              {markCell(s.normal_mark)}
                              {s.average === null
                                ? <td className="text-center" style={{ background: '#fecaca', color: '#b91c1c', fontWeight: 700 }}>—</td>
                                : <td className="text-center"><strong>{s.average.toFixed(2)}</strong></td>}
                              <td className="text-center">
                                <span style={{ padding: '3px 12px', borderRadius: 12, fontWeight: 700, fontSize: 12,
                                               background: d.c.badgeBg, color: d.c.badgeFg }}>{d.text}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
      </div>
    </div>
  );
}

export default GradeCompletion;
