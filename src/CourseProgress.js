// CourseProgress.js — NEW (item #2)
// For a chosen speciality + level, lists the program's courses with a
// tick box: ticked = this course has already been taught (done) in the
// selected academic year. Each academic year has its own ticks.
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function CourseProgress() {
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);
  const navigate = useNavigate();

  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  useEffect(() => {
    fetch('http://localhost:8000/api/Register/master/specialities/')
      .then(r => r.json()).then(d => { if (d.success) setSpecialities(d.specialities); }).catch(() => {});
    fetch('http://localhost:8000/api/Register/master/levels/')
      .then(r => r.json()).then(d => { if (d.success) setLevels(d.levels); }).catch(() => {});
  }, []);

  const yearValue = selectedYear ? selectedYear.split('-')[0] : '';

  const fetchProgress = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel) { setCourses([]); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(
        `http://localhost:8000/api/Courses/progress/?speciality_id=${selectedSpeciality}&level_id=${selectedLevel}&year=${yearValue}&_=${Date.now()}`);
      const data = await res.json();
      if (data.success) setCourses(data.courses);
      else setError(data.error_code === 'NO_YEAR'
        ? lbl('Sélectionnez d\'abord une année académique', 'Select an academic year first')
        : (data.error || t('error')));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSpeciality, selectedLevel, yearValue, t]);

  useEffect(() => { fetchProgress(); }, [fetchProgress]);

  const toggle = async (course) => {
    const done = !course.done;
    setSavingId(course.course_id);
    // optimistic update, rolled back if the server refuses
    setCourses(prev => prev.map(c => c.course_id === course.course_id ? { ...c, done } : c));
    try {
      const res = await fetch('http://localhost:8000/api/Courses/progress/toggle/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: course.course_id, speciality_id: selectedSpeciality,
                               level_id: selectedLevel, year: yearValue, done })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
    } catch {
      setCourses(prev => prev.map(c => c.course_id === course.course_id ? { ...c, done: !done } : c));
      alert(t('error'));
    } finally { setSavingId(null); }
  };

  const doneCount = courses.filter(c => c.done).length;
  const percent = courses.length ? Math.round((doneCount / courses.length) * 100) : 0;

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          <button className="grades-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{lbl('Suivi des Cours', 'Course Progress')} {selectedYear && `— ${selectedYear}`}</h2>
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

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error && <div className="error-container"><p>{error}</p></div>}
      {(!selectedSpeciality || !selectedLevel) && !loading && (
        <div className="no-selection-message">{lbl('Sélectionnez une filière et un niveau', 'Select a speciality and a level')}</div>
      )}

      {selectedSpeciality && selectedLevel && !loading && !error && (
        <>
          <div style={{ margin: '0 25px 15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
              <strong>{doneCount} / {courses.length} {lbl('cours effectués', 'courses done')}</strong>
              <span>{percent}%</span>
            </div>
            <div style={{ height: 10, background: '#e2e8f0', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ width: `${percent}%`, height: '100%', background: '#16a34a', transition: 'width .2s' }} />
            </div>
          </div>

          <div className="table-container">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>{lbl('Effectué', 'Done')}</th>
                    <th>{t('courseName')}</th>
                    <th>{lbl('Semestre', 'Semester')}</th>
                    <th>{lbl('Crédits', 'Credits')}</th>
                    <th>{lbl('Enseignant', 'Teacher')}</th>
                    <th>{lbl('Statut', 'Status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.length === 0 ? (
                    <tr><td colSpan="6" className="no-data">{lbl('Aucun cours pour ce programme', 'No courses for this program')}</td></tr>
                  ) : courses.map(c => (
                    <tr key={c.course_id} style={{ background: c.done ? '#f0fdf4' : '' }}>
                      <td className="text-center">
                        <input type="checkbox" checked={c.done} disabled={savingId === c.course_id}
                          onChange={() => toggle(c)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
                      </td>
                      <td>{c.course_name}{c.course_code && <span style={{ color: '#64748b' }}> ({c.course_code})</span>}</td>
                      <td className="text-center">{c.semester || '—'}</td>
                      <td className="text-center">{c.credit}</td>
                      <td>{c.teacher_name || <span style={{ color: '#94a3b8' }}>{lbl('Non assigné', 'Not assigned')}</span>}</td>
                      <td className="text-center">
                        <span style={{ padding: '3px 12px', borderRadius: 12, fontWeight: 700, fontSize: 12,
                                       background: c.done ? '#dcfce7' : '#f1f5f9', color: c.done ? '#15803d' : '#475569' }}>
                          {c.done ? lbl('Effectué', 'Done') : lbl('Non effectué', 'Not done')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default CourseProgress;
