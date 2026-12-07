// studentbylevel.js — bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './studentbylevel.css';

function ByLevel() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [students, setStudents] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedLevelName, setSelectedLevelName] = useState('');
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
      setSelectedLevelId('');
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  const fetchLevels = useCallback(async () => {
    try {
      let url = 'http://localhost:8000/api/Students/levels/';
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `?year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) setLevels(data.levels);
      else setError(t('errorLoading') + ' ' + t('levelsPlural').toLowerCase());
    } catch { setError(t('cannotConnect')); }
  }, [selectedYear]);

  const fetchStudentsByLevel = useCallback(async () => {
    if (!selectedLevelId) return;
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Students/by-level/${selectedLevelId}/`;
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `?year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) { setStudents(data.students); setSelectedLevelName(data.level); }
      else setError(data.error || t('errorLoading') + ' ' + t('students').toLowerCase());
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedLevelId, selectedYear]);

  useEffect(() => { fetchLevels(); }, [fetchLevels]);

  useEffect(() => {
    if (selectedLevelId) fetchStudentsByLevel();
    else { setStudents([]); setSelectedLevelName(''); }
  }, [selectedLevelId, fetchStudentsByLevel]);

  const handleLevelSelect = (e) => setSelectedLevelId(e.target.value);

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteStudent'))) return;
    try {
      const response = await fetch(`http://localhost:8000/api/Students/delete/${id}/`, { method: 'DELETE' });
      const data = await response.json();
      if (data.success) { alert(t('studentDeleted')); if (selectedLevelId) fetchStudentsByLevel(); }
      else alert(`${t('errorDeleting')} ${t('students')}`);
    } catch { alert('Error connecting to server'); }
  };

  const handleView = (student) => navigate(`/students/view/${student.id}`, { state: { student } });
  const handleUpdate = (student) => navigate(`/students/update/${student.id}`, { state: { student } });

  const getLevelName = () => {
    const level = levels.find(l => l.id === parseInt(selectedLevelId));
    return level ? level.name : '';
  };

  return (
    <div className="bylevel-container">
      <div className="level-filter-section">
        {/* Back arrow (item #5) — one step back through history */}
        <button className="level-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
        <h3 className="filter-title">{t('byLevel')} - {t('students')} {selectedYear && `- ${selectedYear}`}</h3>

        <div className="level-dropdown-container">
          <label className="level-dropdown-label">{t('level')}:</label>
          <select className="level-dropdown" value={selectedLevelId} onChange={handleLevelSelect}>
            <option value="">{t('selectLevel')}</option>
            {levels.map(level => (
              <option key={level.id} value={level.id}>{level.name}</option>
            ))}
          </select>
        </div>

        {selectedLevelId && !loading && (
          <div className="results-count">
            {t('total')} <strong>{students.length}</strong> {students.length !== 1 ? t('students') : t('students').slice(0, -1)} — {selectedLevelName}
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

      {selectedLevelId && !loading && (
        <div className="table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('studentName')}</th>
                <th>{t('regNumber')}</th>
                <th>{t('speciality')}</th>
                <th>{t('level')}</th>
                <th>{t('view')}</th>
                <th>{t('update')}</th>
                <th>{t('delete')}</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr><td colSpan="8" className="no-data">
                  {t('noStudents')}
                </td></tr>
              ) : (
                students.map((student, index) => (
                  <tr key={student.id}>
                    <td className="text-center">{index + 1}</td>
                    <td className="text-center">{student.name}</td>
                    <td className="text-center">{student.registration_number || 'N/A'}</td>
                    <td className="text-center">{student.speciality__name || t('notAssigned')}</td>
                    <td className="text-center">{student.level__name}</td>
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

      {!selectedLevelId && !loading && (
        <div className="no-selection-message">
          <p>{t('selectLevelStudentsPrompt')}</p>
        </div>
      )}
    </div>
  );
}

export default ByLevel;
