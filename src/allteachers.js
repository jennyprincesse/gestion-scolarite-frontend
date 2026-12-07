// allteachers.js — bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function AllTeachers() {
  const { t } = useLanguage();
  // eslint-disable-next-line no-unused-vars
  const [teachers, setTeachers] = useState([]);
  const [filteredTeachers, setFilteredTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [availableLevels, setAvailableLevels] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      setSelectedSpeciality('');
      setSelectedLevel('');
      setAvailableLevels([]);
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    const savedYear = localStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  // FIX (bug #4): now uses the shared master endpoint, same as every other
  // module, instead of its own '/api/Teachers/specialities/' endpoint.
  const fetchSpecialities = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await response.json();
      if (data.success) {
        // Safety dedup client-side too, in case DB has near-duplicate names
        const unique = new Map();
        data.specialities.forEach(s => {
          const key = s.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: s.id, name: s.name.trim() });
        });
        setSpecialities(Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch (error) { console.error('Error fetching specialities:', error); }
  }, []);

  // FIX (bug #7): unified on http://localhost:8000 (was http://127.0.0.1:8000)
  const fetchAllTeachers = useCallback(async (specId = '', levelId = '') => {
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Teachers/allteachers/?_=${Date.now()}`;
      if (selectedYear) url += `&year=${selectedYear.split('-')[0]}`;
      if (specId) url += `&speciality_id=${specId}`;
      if (levelId) url += `&level_id=${levelId}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) { setTeachers(data.teachers); setFilteredTeachers(data.teachers); }
      else setError('Error loading teachers');
    } catch { setError('Cannot connect to server'); }
    finally { setLoading(false); }
  }, [selectedYear]);

  // When speciality changes → fetch levels from the master endpoint
  useEffect(() => {
    if (!selectedSpeciality) {
      setAvailableLevels([]);
      setSelectedLevel('');
      setTeachers([]);
      setFilteredTeachers([]);
      return;
    }
    const year = selectedYear ? selectedYear.split('-')[0] : '';
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}${year ? `&year=${year}` : ''}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          (d.levels || []).forEach(l => {
            const k = String(l.name).toUpperCase().trim();
            if (!unique.has(k)) unique.set(k, { id: l.id, name: l.name });
          });
          setAvailableLevels(Array.from(unique.values()).sort((a, b) => (parseInt(a.name) || 0) - (parseInt(b.name) || 0)));
        }
      }).catch(() => {});
    setSelectedLevel('');
    fetchAllTeachers(selectedSpeciality, '');
  }, [selectedSpeciality, selectedYear]); // eslint-disable-line

  useEffect(() => {
    if (!selectedSpeciality) return;
    fetchAllTeachers(selectedSpeciality, selectedLevel);
  }, [selectedLevel]); // eslint-disable-line

  const resetFilters = () => {
    setSelectedSpeciality('');
    setSelectedLevel('');
    setAvailableLevels([]);
    setTeachers([]);
    setFilteredTeachers([]);
  };

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  const handleView = (teacher) => navigate(`/Teachers/view/${teacher.id}`, { state: { teacher } });
  const handleUpdate = (teacher) => navigate(`/Teachers/update/${teacher.id}`, { state: { teacher } });

  // FIX (bug #7): unified URL host
  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteTeacher'))) return;
    try {
      const actorRole = localStorage.getItem('userRole') || '';
      const actorUser  = localStorage.getItem('user') || '';
      const response = await fetch(
        `http://localhost:8000/api/Teachers/delete/${id}/?actor_role=${encodeURIComponent(actorRole)}&actor_username=${encodeURIComponent(actorUser)}`,
        { method: 'DELETE' }
      );
      const data = await response.json();
      if (data.success) { alert(t('teacherDeleted')); fetchAllTeachers(); }
    } catch { alert('Error deleting teacher'); }
  };

  // FIX (bug #6): the backend now returns speciality_id/level_id per course
  // (see Views_Teacher.py). We compare IDs as strings on both sides instead
  // of comparing course.speciality/course.level (NAMES) to
  // selectedSpeciality/selectedLevel (IDs), which could never match.
  const getFilteredCoursesForTeacher = (teacher) => {
    if (!teacher.courses) return [];
    let courses = teacher.courses;
    if (selectedSpeciality) {
      courses = courses.filter(c => String(c.speciality_id) === String(selectedSpeciality));
    }
    if (selectedLevel) {
      courses = courses.filter(c => String(c.level_id) === String(selectedLevel));
    }
    return courses;
  };

  // FIX: previously every teacher in `filteredTeachers` was shown
  // regardless of whether any of their courses actually matched the
  // selected speciality/level — a teacher with zero matching courses
  // still appeared with "No courses assigned" in those columns, which is
  // misleading (the header count implied they were relevant to that
  // speciality). Now only teachers with at least one matching course are
  // shown once a speciality is selected, matching teacherbylevel.js /
  // teacherbyspeciality.js.
  const visibleTeachers = selectedSpeciality
    ? filteredTeachers.filter(teacher => getFilteredCoursesForTeacher(teacher).length > 0)
    : filteredTeachers;

  if (loading) {
    return (
      <div className="all-courses-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{t('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #1) */}
          <button className="teachers-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('allTeachers')} {selectedYear && `- ${selectedYear}`}</h2>
        </div>
        <div className="header-count">
          <strong>{visibleTeachers.length}</strong> {t('teachers')}
        </div>
      </div>
      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}:</label>
            <select value={selectedSpeciality}
              onChange={(e) => setSelectedSpeciality(e.target.value)}
              className="filter-select">
              <option value="">{t('selectSpeciality')}</option>
              {specialities.map(spec => (
                <option key={spec.id} value={spec.id}>{spec.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>{t('level')}:</label>
            <select value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="filter-select" disabled={!selectedSpeciality}>
              <option value="">{t('allLevels')}</option>
              {availableLevels.map(level => (
                <option key={level.id} value={level.id}>{level.name}</option>
              ))}
            </select>
            {selectedSpeciality && availableLevels.length === 0 && (
              <small style={{ color: '#ef4444', fontSize: '11px', marginTop: '5px', display: 'block' }}>
                {t('noLevels')}
              </small>
            )}
          </div>
          {(selectedSpeciality || selectedLevel) && (
            <button className="reset-filter-btn" onClick={resetFilters}>
              {t('clearFilters')}
            </button>
          )}
        </div>
        {(selectedSpeciality || selectedLevel) && (
          <div className="active-filters">
            <span className="active-filters-label">{t('activeFilters')}:</span>
            {selectedSpeciality && (
              <span className="filter-badge">
                {/* FIX: was showing the raw ID; now looks up the display name,
                    same pattern as allcourse.js / SectionView.js */}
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
      {error && (
        <div className="error-container"><p>{error}</p></div>
      )}
      <div className="table-container">
        <div className="table-wrapper">
          <table className="teachers-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('teacherName')}</th>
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
                <tr><td colSpan="8" className="no-data">{t('pleaseSelectSpecialityTeachers')}</td></tr>
              ) : visibleTeachers.length === 0 ? (
                <tr><td colSpan="8" className="no-data">
                  {t('noTeachersFound')} {selectedSpeciality}{selectedLevel ? ` ${t('atLevel')} ${selectedLevel}` : ''}
                </td></tr>
              ) : (
                visibleTeachers.map((teacher, teacherIndex) => {
                  const filteredCourses = getFilteredCoursesForTeacher(teacher);
                  const displayId = teacherIndex + 1;
                  if (filteredCourses.length === 0) {
                    return (
                      <tr key={teacher.id}>
                        <td className="text-center">{displayId}</td>
                        <td className="course-name-cell">{teacher.name}</td>
                        <td colSpan="3" className="text-center">{t('noCoursesAssigned')}</td>
                        <td className="text-center">
                          <button className="view-btn" onClick={() => handleView(teacher)}>{t('view')}</button>
                        </td>
                        <td className="text-center">
                          <button className="update-btn" onClick={() => handleUpdate(teacher)}>{t('update')}</button>
                        </td>
                        <td className="text-center">
                          <button className="delete-btn" onClick={() => handleDelete(teacher.id)}>{t('delete')}</button>
                        </td>
                      </tr>
                    );
                  }
                  return filteredCourses.map((course, courseIdx) => (
                    <tr key={teacher.id + '-' + courseIdx}>
                      {courseIdx === 0 && (
                        <>
                          <td rowSpan={filteredCourses.length} className="text-center">{displayId}</td>
                          <td rowSpan={filteredCourses.length} className="course-name-cell">{teacher.name}</td>
                        </>
                      )}
                      <td className="course-name-cell">{course.course_name}</td>
                      <td className="text-center"><span className="level-badge">{course.level}</span></td>
                      <td className="text-center"><span className="speciality-badge">{course.speciality}</span></td>
                      {courseIdx === 0 && (
                        <>
                          <td rowSpan={filteredCourses.length} className="text-center">
                            <button className="view-btn" onClick={() => handleView(teacher)}>{t('view')}</button>
                          </td>
                          <td rowSpan={filteredCourses.length} className="text-center">
                            <button className="update-btn" onClick={() => handleUpdate(teacher)}>{t('update')}</button>
                          </td>
                          <td rowSpan={filteredCourses.length} className="text-center">
                            <button className="delete-btn" onClick={() => handleDelete(teacher.id)}>{t('delete')}</button>
                          </td>
                        </>
                      )}
                    </tr>
                  ));
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AllTeachers;
