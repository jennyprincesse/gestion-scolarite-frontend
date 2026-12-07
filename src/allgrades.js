// allgrades.js — bilingual, fixed select-all bug
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function AllGrades() {
  const { t } = useLanguage();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const savedYear = sessionStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
    const h = e => {
      setSelectedYear(e.detail.year);
      setSelectedSpeciality('');
      setSelectedLevel('');
      setLevels([]);
      setSelectedStudents([]);
    };
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  // FIX (bug #5): now uses the shared master endpoint instead of
  // '/api/Grades/specialities-list/'. FIX (bug #7): unified on
  // http://localhost:8000 (was http://127.0.0.1:8000).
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

  useEffect(() => { fetchSpecialities(); }, [fetchSpecialities]);

  useEffect(() => {
    if (!selectedSpeciality) { setLevels([]); setSelectedLevel(''); return; }
    fetch(`http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}`)
      .then(r => r.json())
      .then(d => { if (d.success) setLevels(d.levels); else setLevels([]); })
      .catch(() => setLevels([]));
    setSelectedLevel('');
  }, [selectedSpeciality]);

  // FIX (bug #7): unified URL host
  const fetchStudents = useCallback(async () => {
    if (!selectedSpeciality) { setStudents([]); return; }
    setLoading(true); setError('');
    try {
      // FIX (item #6): graded_only=1 → only students who have marks in the
      // selected year, so a student whose marks were all deleted disappears
      // from this list exactly like on Grades by Level / Speciality.
      let url = `http://localhost:8000/api/Students/allstudents/?_=${Date.now()}&graded_only=1`;
      if (selectedYear) url += `&year=${selectedYear.split('-')[0]}`;
      if (selectedLevel) url += `&level_id=${selectedLevel}`;
      if (selectedSpeciality) url += `&speciality_id=${selectedSpeciality}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
        setSelectedStudents([]); // reset selection when data changes
      } else setError(t('error'));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear, selectedLevel, selectedSpeciality, t]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  // FIX: select-all now uses array of IDs, not a Set
  const allSelected = students.length > 0 && selectedStudents.length === students.length;
  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map(s => s.id));
    }
  };
  const handleSelectOne = (id) => {
    setSelectedStudents(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBatchPrint = () => {
    if (selectedStudents.length === 0) {
      alert(t('lang') === 'fr'
        ? 'Sélectionnez au moins un étudiant.'
        : 'Please select at least one student.');
      return;
    }
    const batchData = students
      .filter(s => selectedStudents.includes(s.id))
      .map(s => ({ id: s.id, name: s.name }));
    sessionStorage.setItem('batchPrintStudents', JSON.stringify(batchData));
    navigate('/transcript/batch');
  };

  // NEW (item #3): AllGrades lists one row per student (there's no
  // per-course grade row at this level — that's on the Grades by
  // Level/Speciality pages). So "delete" here removes every grade
  // recorded for that student, with an explicit, unambiguous
  // confirmation so nobody deletes marks by accident.
  const [deletingId, setDeletingId] = useState(null);
  const handleDeleteAllGrades = async (s) => {
    const msg = t('lang') === 'fr'
      ? `Supprimer TOUTES les notes de ${s.name} ? Cette action est irréversible.`
      : `Delete ALL grades for ${s.name}? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    setDeletingId(s.id);
    try {
      const res = await fetch(`http://localhost:8000/api/Grades/delete-all/${s.id}/` + `?year=${selectedYear ? selectedYear.split('-')[0] : ''}&academic_year=${encodeURIComponent(selectedYear || '')}&actor_role=${encodeURIComponent(localStorage.getItem('userRole') || '')}&actor_username=${encodeURIComponent(localStorage.getItem('user') || '')}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchStudents();
      } else {
        alert(data.error || t('error'));
      }
    } catch {
      alert(t('cannotConnect'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #1) */}
          <button className="grades-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('studentTranscripts')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
        <div className="header-count">
          <strong>{students.length}</strong> {t('students')}
        </div>
      </div>
      {/* Filters */}
      <div className="filter-section">
        <div className="filter-controls">
          <div className="filter-group">
            <label>{t('speciality')}</label>
            <select className="filter-select" value={selectedSpeciality}
              onChange={e => setSelectedSpeciality(e.target.value)}>
              <option value="">{t('selectSpecialityStudents')}</option>
              {specialities.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>{t('level')}</label>
            <select className="filter-select" value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              disabled={!selectedSpeciality}>
              <option value="">{t('selectLevelStudents')}</option>
              {levels.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          {(selectedSpeciality || selectedLevel) && (
            <button className="reset-filter-btn"
              onClick={() => { setSelectedSpeciality(''); setSelectedLevel(''); }}>
              {t('clearFilters')}
            </button>
          )}
        </div>
      </div>
      {/* Batch print bar */}
      {selectedStudents.length > 0 && (
        <div style={{
          background: '#e0f2fe', padding: '12px 20px',
          margin: '0 25px 15px', borderRadius: 10,
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', flexWrap: 'wrap', gap: 10,
          border: '1px solid #0ea5e9'
        }}>
          <span style={{ fontWeight: 700, color: '#0c4a6e' }}>
            ✅ {selectedStudents.length} {t('studentsSelected')}
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setSelectedStudents([])}
              style={{ background: '#6c757d', color: 'white', border: 'none',
                padding: '6px 15px', borderRadius: 6, cursor: 'pointer' }}>
              {t('clear')}
            </button>
            <button onClick={handleBatchPrint}
              style={{ background: '#0ea5e9', color: 'white', border: 'none',
                padding: '6px 20px', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}>
              🖨 {t('print')} ({selectedStudents.length})
            </button>
          </div>
        </div>
      )}
      {loading && <div className="loading-container"><div className="spinner" /><p>{t('loading')}</p></div>}
      {error && <div className="error-container"><p>{error}</p></div>}
      <div className="table-container">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  {students.length > 0 && (
                    <input type="checkbox" checked={allSelected}
                      onChange={handleSelectAll}
                      style={{ width: 16, height: 16, cursor: 'pointer' }} />
                  )}
                </th>
                <th>#</th>
                <th>{t('studentName')}</th>
                <th>{t('regNumber')}</th>
                <th>{t('speciality')}</th>
                <th>{t('level')}</th>
                <th>{t('transcript')}</th>
                <th>{t('update')}</th>
                <th>{t('delete')}</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSpeciality ? (
                <tr><td colSpan="9" className="no-data">{t('selectSpecialityAndLevelGrades')}</td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan="9" className="no-data">{t('noGradesFound')}</td></tr>
              ) : students.map((s, i) => (
                <tr key={s.id}
                  style={{ background: selectedStudents.includes(s.id) ? '#e0f2fe' : '' }}>
                  <td className="text-center">
                    <input type="checkbox"
                      checked={selectedStudents.includes(s.id)}
                      onChange={() => handleSelectOne(s.id)}
                      style={{ width: 16, height: 16, cursor: 'pointer' }} />
                  </td>
                  <td className="text-center">{i + 1}</td>
                  <td className="text-center">{s.name}</td>
                  <td className="text-center">{s.registration_number || 'N/A'}</td>
                  <td className="text-center">{s.speciality__name || t('notAssigned')}</td>
                  <td className="text-center">{s.level__name || t('notAssigned')}</td>
                  <td className="text-center">
                    <button className="view-btn"
                      onClick={() => navigate(`/transcript/${s.id}`)}>
                      {t('view')}
                    </button>
                  </td>
                  <td className="text-center">
                    {/* NEW (item #9): jump to Add/Update Grades to
                        enter/correct this student's marks. */}
                    <button className="update-btn"
                      onClick={() => navigate('/Grades/addnewgrade')}>
                      {t('update')}
                    </button>
                  </td>
                  <td className="text-center">
                    <button className="delete-btn" disabled={deletingId === s.id}
                      onClick={() => handleDeleteAllGrades(s)}>
                      {deletingId === s.id ? '...' : t('delete')}
                    </button>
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

export default AllGrades;
