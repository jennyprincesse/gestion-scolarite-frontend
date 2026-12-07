// allstudents.js — bilingual — filter fully backend-driven
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allstudents.css';

function AllStudents() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  // eslint-disable-next-line no-unused-vars
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [availableLevels, setAvailableLevels] = useState([]);
  const [specialities, setSpecialities] = useState([]);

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

  const fetchSpecialities = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await response.json();
      if (data.success) {
        const unique = new Map();
        data.specialities.forEach(s => {
          const key = s.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: s.id, name: s.name.trim() });
        });
        setSpecialities(Array.from(unique.values()).sort((a,b) => a.name.localeCompare(b.name)));
      }
    } catch (error) { console.error('Error fetching specialities:', error); }
  }, []);

  // Fetch students with optional backend filter
  const fetchStudents = useCallback(async (specId='', levelId='') => {
    setLoading(true); setError('');
    try {
      let url = `http://localhost:8000/api/Students/allstudents/?_=${Date.now()}`;
      if (selectedYear) url += `&year=${selectedYear.split('-')[0]}`;
      if (specId)  url += `&speciality_id=${specId}`;
      if (levelId) url += `&level_id=${levelId}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) { setStudents(data.students); setFilteredStudents(data.students); }
      else setError('Error loading students');
    } catch { setError('Cannot connect to server'); }
    finally { setLoading(false); }
  }, [selectedYear]);

  // When speciality changes → fetch its levels from backend
  useEffect(() => {
    if (!selectedSpeciality) {
      setAvailableLevels([]); setSelectedLevel('');
      setStudents([]); setFilteredStudents([]); return;
    }
    const year = selectedYear ? selectedYear.split('-')[0] : '';
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}${year ? `&year=${year}` : ''}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const unique = new Map();
          (d.levels || []).forEach(l => {
            const key = String(l.name).toUpperCase().trim();
            if (!unique.has(key)) unique.set(key, { id: l.id, name: l.name });
          });
          setAvailableLevels(Array.from(unique.values()).sort((a,b) => (parseInt(a.name)||0)-(parseInt(b.name)||0)));
        }
      }).catch(() => {});
    setSelectedLevel('');
    fetchStudents(selectedSpeciality, '');
  }, [selectedSpeciality, selectedYear]); // eslint-disable-line

  // When level changes → fetch students filtered by spec + level
  useEffect(() => {
    if (!selectedSpeciality) return;
    fetchStudents(selectedSpeciality, selectedLevel);
  }, [selectedLevel]); // eslint-disable-line

  const resetFilters = () => {
    setSelectedSpeciality(''); setSelectedLevel('');
    setAvailableLevels([]); setStudents([]); setFilteredStudents([]);
  };

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  useEffect(() => {
    const saved = localStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const handler = () => { const s = localStorage.getItem('selectedAcademicYear'); if (s) setSelectedYear(s); };
    window.addEventListener('academicYearChanged', handler);
    return () => window.removeEventListener('academicYearChanged', handler);
  }, []);

  const handleView = (student) => navigate(`/students/view/${student.id}`, { state: { student } });
  const handleUpdate = (student) => navigate(`/students/update/${student.id}`, { state: { student } });

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDeleteStudent'))) return;
    try {
      const actorRole = localStorage.getItem('userRole') || '';
      const actorUser  = localStorage.getItem('user') || '';
      const response = await fetch(
        `http://localhost:8000/api/Students/delete/${id}/?actor_role=${encodeURIComponent(actorRole)}&actor_username=${encodeURIComponent(actorUser)}`,
        { method: 'DELETE' }
      );
      const data = await response.json();
      if (data.success) {
        alert(t('studentDeleted'));
        // FIX: was fetchStudents() with no args, which dropped the
        // current speciality/level filter and reloaded the unfiltered
        // list after every delete.
        fetchStudents(selectedSpeciality, selectedLevel);
      } else {
        // FIX: surface the real backend reason instead of a generic
        // message, now that the backend (Views_Student.py) reports why.
        alert(data.error ? `${t('errorDeleting')} ${t('students')}: ${data.error}` : `${t('errorDeleting')} ${t('students')}`);
      }
    } catch { alert('Error connecting to server'); }
  };

  // FIX (item #3): active-filter badges showed the raw numeric IDs
  // (selectedSpeciality / selectedLevel) instead of the names actually
  // shown in the table — look the names up from the loaded lists.
  const selectedSpecialityName = specialities.find(s => String(s.id) === String(selectedSpeciality))?.name || selectedSpeciality;
  const selectedLevelName = availableLevels.find(l => String(l.id) === String(selectedLevel))?.name || selectedLevel;

  if (loading) {
    return (
      <div className="all-students-container">
        {/* FIX (item #5): the back arrow used to only exist in the
            loaded view below, so it vanished every time this page
            re-fetched (every filter change, every year switch) — which
            is often. Keeping the header+arrow visible during loading
            too means it's always there, not just for a split second
            after data arrives. */}
        <div className="students-header">
          <div className="students-header-title">
            <button className="students-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
            <h2>{t('allStudents')} {selectedYear && `- ${selectedYear}`}</h2>
          </div>
        </div>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{t('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="all-students-container">
      <div className="students-header">
        <div className="students-header-title">
          {/* Back arrow (item #5) — one step back through history */}
          <button className="students-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('allStudents')} {selectedYear && `- ${selectedYear}`}</h2>
        </div>
        <div className="header-count">
          <strong>{filteredStudents.length}</strong> {t('students')}
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}:</label>
            <select value={selectedSpeciality}
              onChange={(e) => setSelectedSpeciality(e.target.value)}
              className="filter-select">
              <option value="">{t('allSpecialities')}</option>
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
                {t('speciality')}: {selectedSpecialityName}
                <button className="remove-filter" onClick={() => setSelectedSpeciality('')}>✕</button>
              </span>
            )}
            {selectedLevel && (
              <span className="filter-badge">
                {t('level')}: {selectedLevelName}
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
          <table className="students-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('studentName')}</th>
                <th>{t('regNumber')}</th>
                <th>{t('speciality')}</th>
                <th>{t('level')}</th>
                <th>{t('contact')}</th>
                <th>{t('view')}</th>
                <th>{t('update')}</th>
                <th>{t('delete')}</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSpeciality ? (
                <tr><td colSpan="9" className="no-data">{t('noSelection')}</td></tr>
              ) : filteredStudents.length === 0 ? (
                <tr><td colSpan="9" className="no-data">
                  {t('noStudents')}
                </td></tr>
              ) : (
                filteredStudents.map((student, index) => (
                  <tr key={student.id}>
                    <td className="text-center">{index + 1}</td>
                    <td className="text-center">{student.name || 'N/A'}</td>
                    <td className="text-center">{student.registration_number || 'N/A'}</td>
                    <td className="text-center">{student.speciality__name}</td>
                    <td className="text-center">{student.level__name}</td>
                    <td className="text-center">{student.contact || 'N/A'}</td>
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
      </div>
    </div>
  );
}

export default AllStudents;
