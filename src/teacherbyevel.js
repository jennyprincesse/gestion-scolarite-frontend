// teacherbyevel.js (TeacherByLevel) — bilingual
// FIX (bug #14): was calling '/api/Teachers/by-level/<id>/', a legacy
// endpoint whose response never includes a `courses` array at all — so
// every teacher fell into the "no courses assigned" branch below,
// regardless of whether they actually had courses. Now uses the exact
// same robust pattern as allteachers.js: fetch all teachers (with their
// full course list, including speciality_id/level_id per course) from
// '/api/Teachers/allteachers/', and filter by level ID on the client,
// exactly like the already-working allteachers.js does.
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function TeacherByLevel() {
  const { t } = useLanguage();
  const [teachers, setTeachers] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const savedYear = sessionStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
  }, []);

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      setSelectedLevel('');
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  // FIX: was 'http://127.0.0.1:8000/api/Teachers/levels/' — inconsistent
  // host, and a Teachers-only endpoint. Now uses the shared master
  // endpoint, same as every other module.
  const fetchLevels = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:8000/api/Register/master/levels/');
      const data = await res.json();
      if (data.success) setLevels(data.levels);
    } catch { setError(t('errorLoading') + ' ' + t('levelsPlural').toLowerCase()); }
  }, []);

  // FIX: was 'http://127.0.0.1:8000/api/Teachers/by-level/<id>/' (broken —
  // see file header comment). Now fetches ALL teachers with their full
  // course list from the same endpoint allteachers.js uses.
  const fetchAllTeachers = useCallback(async () => {
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Teachers/allteachers/?_=${Date.now()}`;
      if (selectedYear) url += `&year=${selectedYear.split('-')[0]}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) setTeachers(data.teachers);
      else setError(data.error || t('errorLoading') + ' ' + t('teachers').toLowerCase());
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear]);

  useEffect(() => { fetchLevels(); }, [fetchLevels]);
  useEffect(() => { fetchAllTeachers(); }, [fetchAllTeachers]);

  // FIX: filters courses by level_id (a real ID, added to the backend
  // response earlier) instead of relying on a courses array that never
  // existed in the old endpoint's response.
  const getFilteredCoursesForTeacher = (teacher) => {
    if (!teacher.courses || !selectedLevel) return [];
    return teacher.courses.filter(c => String(c.level_id) === String(selectedLevel));
  };

  const selectedLevelName = levels.find(l => String(l.id) === String(selectedLevel))?.name || '';

  const handleView = (teacher) => navigate(`/Teachers/view/${teacher.id}`, { state: { teacher } });
  const handleUpdate = (teacher) => navigate(`/Teachers/update/${teacher.id}`, { state: { teacher } });

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteTeacher'))) return;
    try {
      await fetch(`http://localhost:8000/api/Teachers/delete/${id}/`, { method: 'DELETE' });
      fetchAllTeachers();
    } catch { alert('Error'); }
  };

  const filteredTeachers = selectedLevel
    ? teachers.filter(teacher => getFilteredCoursesForTeacher(teacher).length > 0)
    : [];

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
          <h2>{t('teachersByLevel')} {selectedYear && `- ${selectedYear}`}</h2>
        </div>
        <div className="level-dropdown-container">
          <select className="level-dropdown" value={selectedLevel} onChange={(e) => setSelectedLevel(e.target.value)}>
            <option value="">{t('selectLevel')}</option>
            {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        {selectedLevel && (
          <div className="header-count">
            <strong>{filteredTeachers.length}</strong> {t('teachers')} — {selectedLevelName}
          </div>
        )}
      </div>

      {error && <div className="error-container"><p>{error}</p></div>}

      {!loading && !error && selectedLevel && (
        <div className="table-container">
          <div className="table-wrapper">
            <table className="teachers-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('teacherName')}</th>
                  {/* FIX (item #7): contact removed — it's already shown
                      in the teacher's own View page, redundant here. */}
                  <th>{t('courseName')}</th>
                  <th>{t('speciality')}</th>
                  <th>{t('view')}</th>
                  <th>{t('update')}</th>
                  <th>{t('delete')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.length === 0 ? (
                  <tr key="no-data">
                    <td colSpan="8" className="no-data">{t('noTeachersFound')}</td>
                  </tr>
                ) : (
                  filteredTeachers.map((teacher, idx) => {
                    const displayId = idx + 1;
                    const courses = getFilteredCoursesForTeacher(teacher);
                    return courses.map((course, courseIdx) => (
                      <tr key={`${teacher.id}-${courseIdx}`}>
                        {courseIdx === 0 && (
                          <React.Fragment key={`first-${teacher.id}`}>
                            <td rowSpan={courses.length} className="text-center">{displayId}</td>
                            <td rowSpan={courses.length} className="course-name-cell">{teacher.name}</td>
                          </React.Fragment>
                        )}
                        <td className="course-name-cell">{course.course_name}</td>
                        <td className="text-center"><span className="speciality-badge">{course.speciality}</span></td>
                        {courseIdx === 0 && (
                          <React.Fragment key={`buttons-${teacher.id}`}>
                            <td rowSpan={courses.length} className="text-center">
                              <button className="view-btn" onClick={() => handleView(teacher)}>{t('view')}</button>
                            </td>
                            <td rowSpan={courses.length} className="text-center">
                              <button className="update-btn" onClick={() => handleUpdate(teacher)}>{t('update')}</button>
                            </td>
                            <td rowSpan={courses.length} className="text-center">
                              <button className="delete-btn" onClick={() => handleDelete(teacher.id)}>{t('delete')}</button>
                            </td>
                          </React.Fragment>
                        )}
                      </tr>
                    ));
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!selectedLevel && !loading && !error && (
        <div className="no-selection-message">
          {t('pleaseSelectLevelTeachers')}
        </div>
      )}
    </div>
  );
}

export default TeacherByLevel;
