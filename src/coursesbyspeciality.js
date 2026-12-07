// coursesbyspeciality.js — bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function CoursesBySpeciality() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedSpecialityName, setSelectedSpecialityName] = useState('');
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

  // FIX (item #1): back to a single Speciality filter — matches
  // Student by Speciality (speciality only). Both filters together
  // belong only on "All Courses".
  // FIX (previously): used '/api/Courses/specialities-dropdown/', a
  // Courses-only endpoint that could return a different list than
  // every other module. Now uses the shared master endpoint.
  const fetchSpecialities = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await res.json();
      if (data.success) {
        const unique = new Map();
        data.specialities.forEach(s => {
          const key = s.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: s.id, name: s.name.trim() });
        });
        setSpecialities(Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch {}
  }, []);

  const fetchCoursesBySpeciality = useCallback(async (specId) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/by-speciality/${specId}/${selectedYear ? `?year=${selectedYear}` : ''}`);
      const data = await res.json();
      if (data.success) { setCourses(data.courses); setSelectedSpecialityName(data.speciality); }
      else setError(data.error || t('error'));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear, t]);

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);
  useEffect(() => {
    if (selectedSpeciality) fetchCoursesBySpeciality(selectedSpeciality);
    else { setCourses([]); setSelectedSpecialityName(''); }
  }, [selectedSpeciality, fetchCoursesBySpeciality]);

  const handleView = (course) => navigate(`/courses/view/${course.id}`, { state: { course } });
  const handleUpdate = (course) => navigate(`/courses/update/${course.id}`, { state: { course } });

  const handleDelete = async (course) => {
    // FIX (item #4): see the identical note in coursesbylevel.js — a
    // trunk/common course can appear more than once here too (once per
    // level it's taught in within this speciality), and deleting it
    // removes it everywhere, not just this row.
    const sameCount = courses.filter(c => c.id === course.id).length;
    const warning = sameCount > 1
      ? `${t('confirmDeleteCourse')} ${t('courseSharedAcrossWarning') || ''}`
      : t('confirmDeleteCourse');
    if (!window.confirm(warning)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/delete/${course.id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        alert(t('courseDeleted'));
        fetchSpecialities();
        if (selectedSpeciality) fetchCoursesBySpeciality(selectedSpeciality);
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
          <h2>{t('bySpeciality')} — {t('courses')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}</label>
            <select className="filter-select" value={selectedSpeciality}
              onChange={e => setSelectedSpeciality(e.target.value)}>
              <option value="">{t('selectSpeciality')}</option>
              {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          {selectedSpeciality && (
            <div className="header-count">
              <strong>{courses.length}</strong> {t('courses')} — {selectedSpecialityName}
            </div>
          )}
        </div>
      </div>

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error && <div className="error-container"><p>{error}</p></div>}

      {!selectedSpeciality && !loading && (
        <div className="no-selection-message">{t('selectSpecialityCoursesFilter')}</div>
      )}

      {selectedSpeciality && !loading && (
        <div className="table-container">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('courseName')}</th>
                  <th>{t('level')}</th>
                  <th>{t('view')}</th>
                  <th>{t('update')}</th>
                  <th>{t('delete')}</th>
                </tr>
              </thead>
              <tbody>
                {courses.length === 0 ? (
                  <tr><td colSpan="6" className="no-data">
                    {t('noCoursesFoundFor')} {selectedSpecialityName}
                  </td></tr>
                ) : courses.map((course, idx) => (
                  <tr key={`${course.id}-${idx}`}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="course-name-cell">{course.name}</td>
                    <td className="text-center"><span className="level-badge">{course.level}</span></td>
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

export default CoursesBySpeciality;
