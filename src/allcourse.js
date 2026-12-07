// allcourse.js — bilingual — filter uses backend (same pattern as allstudents)
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function AllCourses() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  // eslint-disable-next-line no-unused-vars
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [specialities, setSpecialities] = useState([]);
  const [availableLevels, setAvailableLevels] = useState([]);

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      setSelectedSpeciality(''); setSelectedLevel(''); setAvailableLevels([]);
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    const savedYear = localStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  // FIX: was '/api/Courses/specialities-dropdown/' — a Courses-only endpoint
  // that could return a different list than Students/Teachers/Grades/Fees.
  // Now uses the single shared master endpoint, same as every other module.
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

  // fetchCourses now accepts optional speciality_id and level_id for backend filtering
  const fetchCourses = useCallback(async (specId = '', levelId = '') => {
    setLoading(true); setFetchError('');
    try {
      let url = `http://localhost:8000/api/Courses/all/?_=${Date.now()}`;
      if (selectedYear) url += `&year=${selectedYear.split('-')[0]}`;
      if (specId)  url += `&speciality_id=${specId}`;
      if (levelId) url += `&level_id=${levelId}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setCourses(data.courses);
        setFilteredCourses(data.courses);
      }
      else setFetchError(t('error'));
    } catch { setFetchError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear, t]);

  // When speciality selected → fetch its levels from backend
  useEffect(() => {
    if (!selectedSpeciality) {
      setAvailableLevels([]); setSelectedLevel('');
      setFilteredCourses([]); setCourses([]); return;
    }
    const yearVal = selectedYear ? selectedYear.split('-')[0] : '';
    // FIX: was '/api/Courses/levels-dropdown/' — Courses-only endpoint.
    // Now uses the shared master endpoint, same as every other module.
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}${yearVal ? `&year=${yearVal}` : ''}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          (d.levels || []).forEach(l => {
            const key = String(l.name).toUpperCase().trim();
            if (!unique.has(key)) unique.set(key, { id: l.id, name: l.name });
          });
          setAvailableLevels(Array.from(unique.values()).sort((a, b) => (parseInt(a.name)||0) - (parseInt(b.name)||0)));
        }
      })
      .catch(() => {});
    setSelectedLevel('');
    fetchCourses(selectedSpeciality, '');
  }, [selectedSpeciality, selectedYear]); // eslint-disable-line

  useEffect(() => {
    if (!selectedSpeciality) return;
    fetchCourses(selectedSpeciality, selectedLevel);
  }, [selectedLevel]); // eslint-disable-line

  const resetFilters = () => {
    setSelectedSpeciality(''); setSelectedLevel('');
    setAvailableLevels([]); setFilteredCourses([]); setCourses([]);
  };

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  const handleView = (course) => navigate(`/courses/view/${course.id}`, { state: { course } });
  const handleUpdate = (course) => navigate(`/courses/update/${course.id}`, { state: { course } });

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteCourse'))) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/delete/${id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) { alert(t('courseDeleted')); fetchCourses(selectedSpeciality, selectedLevel); }
      else alert(data.error ? `${t('errorDeleting')}: ${data.error}` : t('errorDeleting'));
    } catch { alert(t('errorDeleting')); }
  };

  if (loading) {
    return (
      <div className="all-courses-container">
        <div className="courses-header">
          <div className="courses-header-title">
            <button className="courses-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
            <h2>{t('allCourses')} {selectedYear && `— ${selectedYear}`}</h2>
          </div>
        </div>
        <div className="loading-container">
          <div className="spinner"></div><p>{t('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #6) */}
          <button className="courses-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('allCourses')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
        <div className="header-count">
          <strong>{filteredCourses.length}</strong> {t('courses')}
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}</label>
            <select className="filter-select" value={selectedSpeciality}
              onChange={e => setSelectedSpeciality(e.target.value)}>
              <option value="">{t('allSpecialities')}</option>
              {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>{t('level')}</label>
            <select className="filter-select" value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              disabled={!selectedSpeciality}>
              <option value="">{t('allLevels')}</option>
              {availableLevels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          {(selectedSpeciality || selectedLevel) && (
            <button className="reset-filter-btn" onClick={resetFilters}>{t('clearFilters')}</button>
          )}
        </div>
        {(selectedSpeciality || selectedLevel) && (
          <div className="active-filters">
            <span className="active-filters-label">{t('activeFilters')}:</span>
            {selectedSpeciality && (
              <span className="filter-badge">
                {t('speciality')}: {specialities.find(s => s.id === parseInt(selectedSpeciality))?.name || selectedSpeciality}
                <button className="remove-filter" onClick={() => setSelectedSpeciality('')}>✕</button>
              </span>
            )}
            {selectedLevel && (
              <span className="filter-badge">
                {t('level')}: {availableLevels.find(l => l.id === parseInt(selectedLevel))?.name || selectedLevel}
                <button className="remove-filter" onClick={() => setSelectedLevel('')}>✕</button>
              </span>
            )}
          </div>
        )}
      </div>

      {fetchError && <div className="error-container"><p>{fetchError}</p></div>}

      <div className="table-container">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>{t('courseCode')}</th>
                <th>{t('courseName')}</th>
                <th>{t('level')}</th>
                <th>{t('speciality')}</th>
                <th>{t('view')}</th>
                <th>{t('update')}</th>
                <th>{t('delete')}</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSpeciality ? (
                <tr><td colSpan="8" className="no-data">{t('selectSpecialityCourses')}</td></tr>
              ) : filteredCourses.length === 0 ? (
                <tr><td colSpan="8" className="no-data">
                  {t('noCoursesFoundFor')}
                </td></tr>
              ) : filteredCourses.map((course, idx) => (
                <tr key={course.id}>
                  <td className="text-center">{idx + 1}</td>
                  <td className="text-center"><strong>{course.course_code}</strong></td>
                  <td className="course-name-cell">{course.name}</td>
                  <td className="text-center"><span className="level-badge">{course.level}</span></td>
                  <td className="text-center"><span className="speciality-badge">{course.speciality}</span></td>
                  <td className="text-center">
                    <button className="view-btn" onClick={() => handleView(course)}>{t('view')}</button>
                  </td>
                  <td className="text-center">
                    <button className="update-btn" onClick={() => handleUpdate(course)}>{t('update')}</button>
                  </td>
                  <td className="text-center">
                    <button className="delete-btn" onClick={() => handleDelete(course.id)}>{t('delete')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AllCourses;
