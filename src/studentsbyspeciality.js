// studentsbyspeciality.js — bilingual (BySpeciality)
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './studentbylevel.css';

function BySpeciality() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [students, setStudents] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [selectedSpecialityId, setSelectedSpecialityId] = useState('');
  const [selectedSpecialityName, setSelectedSpecialityName] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const savedYear = sessionStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
  }, []);

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      setSelectedSpecialityId('');
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  const fetchSpecialities = useCallback(async () => {
    try {
      let url = 'http://localhost:8000/api/Students/specialities/';
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `?year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) setSpecialities(data.specialities);
    } catch { setError(t('errorLoading') + ' ' + t('specialitiesPlural').toLowerCase()); }
  }, [selectedYear]);

  const fetchStudentsBySpeciality = useCallback(async () => {
    if (!selectedSpecialityId) return;
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Students/by-speciality/${selectedSpecialityId}/`;
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `?year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) { setStudents(data.students); setSelectedSpecialityName(data.speciality); }
      else setError(data.error || t('errorLoading') + ' ' + t('students').toLowerCase());
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedSpecialityId, selectedYear]);

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  useEffect(() => {
    if (selectedSpecialityId) fetchStudentsBySpeciality();
    else { setStudents([]); setSelectedSpecialityName(''); }
  }, [selectedSpecialityId, fetchStudentsBySpeciality]);

  const handleSpecialitySelect = (e) => setSelectedSpecialityId(e.target.value);

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteStudent'))) return;
    try {
      const response = await fetch(`http://localhost:8000/api/Students/delete/${id}/`, { method: 'DELETE' });
      const data = await response.json();
      if (data.success) { alert(t('studentDeleted')); if (selectedSpecialityId) fetchStudentsBySpeciality(); }
      else alert(data.error ? `${t('errorDeleting')} ${t('students')}: ${data.error}` : `${t('errorDeleting')} ${t('students')}`);
    } catch { alert('Error connecting to server'); }
  };

  const handleView = (student) => navigate(`/students/view/${student.id}`, { state: { student } });
  const handleUpdate = (student) => navigate(`/students/update/${student.id}`, { state: { student } });

  const getSpecialityName = () => {
    const speciality = specialities.find(s => s.id === parseInt(selectedSpecialityId));
    return speciality ? speciality.name : '';
  };

  return (
    <div className="bylevel-container">
      <div className="level-filter-section">
        {/* Back arrow (item #5) — one step back through history */}
        <button className="level-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
        <h3 className="filter-title">{t('bySpeciality')} - {t('students')} {selectedYear && `- ${selectedYear}`}</h3>

        <div className="level-dropdown-container">
          <label className="level-dropdown-label">{t('speciality')}:</label>
          <select className="level-dropdown" value={selectedSpecialityId} onChange={handleSpecialitySelect}>
            <option value="">{t('selectSpeciality')}</option>
            {specialities.map(speciality => (
              <option key={speciality.id} value={speciality.id}>{speciality.name}</option>
            ))}
          </select>
        </div>

        {selectedSpecialityId && !loading && (
          <div className="results-count">
            {t('total')} <strong>{students.length}</strong> {t('students')} — {selectedSpecialityName}
          </div>
        )}
      </div>

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{t('loading')}</p>
        </div>
      )}

      {error && (
        <div className="error-container"><p style={{ color: 'red' }}>{error}</p></div>
      )}

      {selectedSpecialityId && !loading && (
        <div className="table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('studentName')}</th>
                <th>{t('regNumber')}</th>
                <th>{t('level')}</th>
                <th>{t('view')}</th>
                <th>{t('update')}</th>
                <th>{t('delete')}</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr><td colSpan="7" className="no-data">
                  {t('noStudents')}
                </td></tr>
              ) : (
                students.map((student, index) => (
                  <tr key={student.id}>
                    <td className="text-center">{index + 1}</td>
                    <td className="text-center">{student.name}</td>
                    <td className="text-center">{student.registration_number || 'N/A'}</td>
                    <td className="text-center">{student.level__name || t('notAssigned')}</td>
                    <td className="text-center">
                      <button className="view-btn" onClick={() => handleView(student)}>{t('view')}</button>
                    </td>
                    <td className="text-center">
                      <button className="update-btn" onClick={() => handleUpdate(student)}>{t('update')}</button>
                    </td>
                    <td className="text-center">
                      <button className="delete-btn" onClick={() => handleDelete(student.id)}>{t('delete')}</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!selectedSpecialityId && !loading && (
        <div className="no-selection-message">
          <p>{t('selectSpecialityStudentsPrompt')}</p>
        </div>
      )}
    </div>
  );
}

export default BySpeciality;
