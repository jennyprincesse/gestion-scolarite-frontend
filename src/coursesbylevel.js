// coursesbylevel.js — bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function CoursesByLevel() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedLevelName, setSelectedLevelName] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    const saved = localStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  // FIX (item #1): back to a single Level filter here — matching how
  // Student by Level works (level only) and Student by Speciality
  // works (speciality only). Both speciality AND level together belong
  // only on the "All Courses" page.
  const fetchLevels = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/levels/${selectedYear ? `?year=${selectedYear}` : ''}`);
      const data = await res.json();
      if (data.success) setLevels(data.levels);
    } catch { setError(t('cannotConnect')); }
  }, [selectedYear, t]);

  const fetchCoursesByLevel = useCallback(async (levelId) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/by-level/${levelId}/${selectedYear ? `?year=${selectedYear}` : ''}`);
      const data = await res.json();
      if (data.success) { setCourses(data.courses); setSelectedLevelName(data.level); }
      else setError(data.error || t('error'));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear, t]);

  useEffect(() => { fetchLevels(); }, [fetchLevels]);
  useEffect(() => {
    if (selectedLevel) fetchCoursesByLevel(selectedLevel);
    else { setCourses([]); setSelectedLevelName(''); }
  }, [selectedLevel, fetchCoursesByLevel]);

  const handleView = (course) => navigate(`/courses/view/${course.id}`, { state: { course } });
  const handleUpdate = (course) => navigate(`/courses/update/${course.id}`, { state: { course } });

  const handleDelete = async (course) => {
    // FIX (item #4): a "trunk"/common course can be linked to several
    // specialities at once, so it can show up more than once in this
    // level's list (once per linked speciality) even though it's really
    // ONE course record. Deleting it removes it everywhere it's linked
    // — not just this row — which could look like "several courses
    // vanished at once". Warning made explicit so that's never a
    // surprise, instead of silently deleting more than what one row
    // seemed to represent.
    const sameNameCount = courses.filter(c => c.id === course.id).length;
    const warning = sameNameCount > 1
      ? `${t('confirmDeleteCourse')} ${t('courseSharedAcrossWarning') || ''}`
      : t('confirmDeleteCourse');
    if (!window.confirm(warning)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/delete/${course.id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        alert(t('courseDeleted'));
        // FIX (item #4, continued): refresh the LEVEL dropdown too, not
        // just this level's course list — otherwise the level picker
        // kept showing a stale course count after a delete.
        fetchLevels();
        if (selectedLevel) fetchCoursesByLevel(selectedLevel);
      } else {
        alert(data.error ? `${t('errorDeleting')}: ${data.error}` : t('errorDeleting'));
      }
    } catch { alert(t('errorDeleting')); }
  };

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #8) */}
          <button className="courses-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('byLevel')} — {t('courses')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('level')}</label>
            <select className="filter-select" value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}>
              <option value="">{t('selectLevel')}</option>
              {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          {selectedLevel && (
            <div className="header-count">
              <strong>{courses.length}</strong> {t('courses')} — {selectedLevelName}
            </div>
          )}
        </div>
      </div>

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error && <div className="error-container"><p>{error}</p></div>}

      {!selectedLevel && !loading && (
        <div className="no-selection-message">{t('selectLevelCourses')}</div>
      )}

      {selectedLevel && !loading && (
        <div className="table-container">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('courseName')}</th>
                  <th>{t('speciality')}</th>
                  <th>{t('view')}</th>
                  <th>{t('update')}</th>
                  <th>{t('delete')}</th>
                </tr>
              </thead>
              <tbody>
                {courses.length === 0 ? (
                  <tr><td colSpan="6" className="no-data">
                    {t('noCoursesFoundFor')} {selectedLevelName}
                  </td></tr>
                ) : courses.map((course, idx) => (
                  <tr key={`${course.id}-${idx}`}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="course-name-cell">{course.name}</td>
                    <td className="text-center"><span className="speciality-badge">{course.speciality}</span></td>
                    <td className="text-center">
                      <button className="view-btn" onClick={() => handleView(course)}>{t('view')}</button>
                    </td>
                    <td className="text-center">
                      <button className="update-btn" onClick={() => handleUpdate(course)}>{t('update')}</button>
                    </td>
                    <td className="text-center">
                      <button className="delete-btn" onClick={() => handleDelete(course)}>{t('delete')}</button>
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

export default CoursesByLevel;
