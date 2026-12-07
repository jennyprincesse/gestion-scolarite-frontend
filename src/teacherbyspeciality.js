// teacherbyspeciality.js — Teachers by Speciality — bilingual
// FIX (bug #14 / #2): was fetching specialities from the old Teachers-only
// endpoint and comparing course.speciality (a NAME) to selectedSpeciality
// (also a NAME, but from a different, non-master source) — any mismatch
// in exact casing/spacing between the two name sources meant courses that
// clearly belonged to the selected speciality wouldn't match, showing
// unrelated results or "no courses assigned". Now uses the shared master
// endpoint and ID-based comparison, exactly like the already-working
// allteachers.js.
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function TeacherBySpeciality() {
  const { t } = useLanguage();
  const [teachers, setTeachers] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const savedYear = localStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
  }, []);

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      setSelectedSpeciality('');
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  // FIX: was 'http://127.0.0.1:8000/api/Teachers/specialities/' — a
  // Teachers-only endpoint, inconsistent host too. Now uses the shared
  // master endpoint, same as every other module.
  const fetchSpecialities = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await response.json();
      if (data.success) setSpecialities(data.specialities);
    } catch (error) { console.error('Error fetching specialities:', error); }
  }, []);

  const fetchAllTeachers = useCallback(async () => {
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Teachers/allteachers/?_=${Date.now()}`;
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `&year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) setTeachers(data.teachers);
      else setError(t('errorLoading') + ' ' + t('teachers').toLowerCase());
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear]);

  useEffect(() => { fetchAllTeachers(); fetchSpecialities(); }, [fetchAllTeachers, fetchSpecialities]);

  const handleView = (teacher) => navigate(`/Teachers/view/${teacher.id}`, { state: { teacher } });
  const handleUpdate = (teacher) => navigate(`/Teachers/update/${teacher.id}`, { state: { teacher } });

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteTeacher'))) return;
    try {
      await fetch(`http://localhost:8000/api/Teachers/delete/${id}/`, { method: 'DELETE' });
      fetchAllTeachers();
    } catch { alert('Error'); }
  };

  // FIX: compares course.speciality_id (a real ID, added to the backend
  // response earlier) to selectedSpeciality (also an ID, from the master
  // dropdown) instead of comparing two differently-sourced NAME strings.
  const getFilteredCourses = (teacher) => {
    if (!teacher.courses || !selectedSpeciality) return [];
    return teacher.courses.filter(c => String(c.speciality_id) === String(selectedSpeciality));
  };

  const getFilteredTeachers = () => {
    if (!selectedSpeciality) return [];
    return teachers.filter(teacher => getFilteredCourses(teacher).length > 0);
  };

  const filteredTeachers = getFilteredTeachers();
  const selectedSpecialityName = specialities.find(s => String(s.id) === String(selectedSpeciality))?.name || '';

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
          <h2>{t('teachersBySpeciality')} {selectedYear && `- ${selectedYear}`}</h2>
        </div>
        <div className="level-dropdown-container">
          <select className="level-dropdown" value={selectedSpeciality}
            onChange={(e) => setSelectedSpeciality(e.target.value)}>
            <option value="">{t('selectSpeciality')}</option>
            {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {selectedSpeciality && (
          <div className="header-count">
            <strong>{filteredTeachers.length}</strong> {t('teachers')} — {selectedSpecialityName}
          </div>
        )}
      </div>

      {error && <div className="error-container"><p>{error}</p></div>}

      {!loading && !error && selectedSpeciality && (
        <div className="table-container">
          <div className="table-wrapper">
            <table className="teachers-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('teacherName')}</th>
                  <th>{t('courseName')}</th>
                  <th>{t('level')}</th>
                  <th>{t('view')}</th>
                  <th>{t('update')}</th>
                  <th>{t('delete')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.length === 0 ? (
                  <tr><td colSpan="7" className="no-data">
                    {t('noTeachersFound')} {selectedSpecialityName}
                  </td></tr>
                ) : (
                  filteredTeachers.map((teacher, idx) => {
                    const courses = getFilteredCourses(teacher);
                    const displayId = idx + 1;
                    return courses.map((course, courseIdx) => (
                      <tr key={`${teacher.id}-${courseIdx}`}>
                        {courseIdx === 0 && (
                          <React.Fragment key={`first-${teacher.id}`}>
                            <td rowSpan={courses.length} className="text-center">{displayId}</td>
                            <td rowSpan={courses.length} className="course-name-cell">{teacher.name}</td>
                          </React.Fragment>
                        )}
                        <td className="course-name-cell">{course.course_name}</td>
                        <td className="text-center"><span className="level-badge">{course.level}</span></td>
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

      {!selectedSpeciality && !loading && !error && (
        <div className="no-selection-message">
          {t('pleaseSelectSpecialityOnlyTeachers')}
        </div>
      )}
    </div>
  );
}

export default TeacherBySpeciality;
