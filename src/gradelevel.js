// gradelevel.js — bilingual
// FIX (item #6, Average column removed as requested): restructured to be STUDENT-centric — one row per
// student, exactly like allgrades.js — instead of one row per
// (student, course) grade pair, which repeated the same student across
// many rows and made batch printing/selection impossible here. The
// backend still returns one row per grade; this groups them by student
// on arrival.
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './allcourses.css';

function GradeByLevel() {
  const { t } = useLanguage();
  const [students, setStudents] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedLevelName, setSelectedLevelName] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => { setSelectedYear(e.detail.year); setSelectedLevel(''); setSelectedStudents([]); };
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  const fetchLevels = useCallback(async () => {
    try {
      const yearVal = selectedYear ? selectedYear.split('-')[0] : '';
      const url = `http://localhost:8000/api/Grades/levels/${yearVal ? `?year=${yearVal}` : ''}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) setLevels(data.levels);
      else setError(t('error'));
    } catch { setError(t('cannotConnect')); }
  }, [selectedYear, t]);

  const fetchGradesByLevel = useCallback(async (levelId) => {
    setLoading(true); setError('');
    try {
      const yearVal = selectedYear ? selectedYear.split('-')[0] : '';
      const url = `http://localhost:8000/api/Grades/by-level/${levelId}/${yearVal ? `?year=${yearVal}` : ''}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) {
        // Group the flat (student, course) grade rows into one summary
        // row per student: overall average across their courses here,
        // and how many of those courses have been graded.
        const byStudent = new Map();
        for (const g of data.grades) {
          if (!byStudent.has(g.student_id)) {
            byStudent.set(g.student_id, {
              id: g.student_id,
              name: g.student_name,
              registration_number: g.registration_number,
              speciality__name: g.speciality_name,
              level__name: g.level__name,
            });
          }
        }
        const studentRows = Array.from(byStudent.values());
        setStudents(studentRows);
        setSelectedLevelName(data.level);
        setSelectedStudents([]);
      }
      else setError(data.error || t('error'));
    } catch { setError(t('cannotConnect')); }
    finally { setLoading(false); }
  }, [selectedYear, t]);

  useEffect(() => { fetchLevels(); }, [fetchLevels]);
  useEffect(() => {
    if (selectedLevel) fetchGradesByLevel(selectedLevel);
    else { setStudents([]); setSelectedLevelName(''); }
  }, [selectedLevel, fetchGradesByLevel]);

  const allSelected = students.length > 0 && selectedStudents.length === students.length;
  const handleSelectAll = () => {
    setSelectedStudents(allSelected ? [] : students.map(s => s.id));
  };
  const handleSelectOne = (id) => {
    setSelectedStudents(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleBatchPrint = () => {
    if (selectedStudents.length === 0) {
      alert(t('lang') === 'fr' ? 'Sélectionnez au moins un étudiant.' : 'Please select at least one student.');
      return;
    }
    const batchData = students
      .filter(s => selectedStudents.includes(s.id))
      .map(s => ({ id: s.id, name: s.name }));
    sessionStorage.setItem('batchPrintStudents', JSON.stringify(batchData));
    navigate('/transcript/batch');
  };

  const handleDeleteAllGrades = async (s) => {
    const msg = t('lang') === 'fr'
      ? `Supprimer TOUTES les notes de ${s.name} ? Cette action est irréversible.`
      : `Delete ALL grades for ${s.name}? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    setDeletingId(s.id);
    try {
      const res = await fetch(`http://localhost:8000/api/Grades/delete-all/${s.id}/` + `?year=${selectedYear ? selectedYear.split('-')[0] : ''}&academic_year=${encodeURIComponent(selectedYear || '')}&actor_role=${encodeURIComponent(localStorage.getItem('userRole') || '')}&actor_username=${encodeURIComponent(localStorage.getItem('user') || '')}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchGradesByLevel(selectedLevel);
      else alert(data.error || t('error'));
    } catch { alert(t('cannotConnect')); }
    finally { setDeletingId(null); }
  };

  return (
    <div className="all-courses-container">
      <div className="courses-header">
        <div className="courses-header-title">
          {/* Back arrow (item #1/#5) */}
          <button className="grades-back-btn" onClick={() => navigate(-1)} title={t('back') || 'Back'}>{t('back') || '← Back'}</button>
          <h2>{t('byLevel')} — {t('grades')} {selectedYear && `— ${selectedYear}`}</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <select className="filter-select" value={selectedLevel}
            onChange={e => setSelectedLevel(e.target.value)}>
            <option value="">{t('selectLevel')}</option>
            {levels.map(l => <option key={l.id} value={l.id}>{l.name} ({l.count})</option>)}
          </select>
          {selectedLevel && (
            <div className="header-count">
              <strong>{students.length}</strong> {t('students')} — {selectedLevelName}
            </div>
          )}
        </div>
      </div>

      {/* Batch print bar — same as allgrades.js */}
      {selectedStudents.length > 0 && (
        <div style={{
          background: '#e0f2fe', padding: '12px 20px', margin: '0 25px 15px', borderRadius: 10,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10,
          border: '1px solid #0ea5e9'
        }}>
          <span style={{ fontWeight: 700, color: '#0c4a6e' }}>
            ✅ {selectedStudents.length} {t('studentsSelected')}
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setSelectedStudents([])}
              style={{ background: '#6c757d', color: 'white', border: 'none', padding: '6px 15px', borderRadius: 6, cursor: 'pointer' }}>
              {t('clear')}
            </button>
            <button onClick={handleBatchPrint}
              style={{ background: '#0ea5e9', color: 'white', border: 'none', padding: '6px 20px', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}>
              🖨 {t('print')} ({selectedStudents.length})
            </button>
          </div>
        </div>
      )}

      {loading && <div className="loading-container"><div className="spinner"/><p>{t('loading')}</p></div>}
      {error   && <div className="error-container"><p>{error}</p></div>}
      {!selectedLevel && !loading && (
        <div className="no-selection-message">{t('selectLevelGrades')}</div>
      )}

      {selectedLevel && !loading && !error && (
        <div className="table-container">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    {students.length > 0 && (
                      <input type="checkbox" checked={allSelected} onChange={handleSelectAll}
                        style={{ width: 16, height: 16, cursor: 'pointer' }} />
                    )}
                  </th>
                  <th>#</th>
                  <th>{t('studentName')}</th>
                  <th>{t('regNumber')}</th>
                  <th>{t('speciality')}</th>
                  <th>{t('transcript')}</th>
                  <th>{t('update')}</th>
                  <th>{t('delete')}</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr><td colSpan="8" className="no-data">{t('noGradesFound')}</td></tr>
                ) : students.map((s, i) => (
                  <tr key={s.id} style={{ background: selectedStudents.includes(s.id) ? '#e0f2fe' : '' }}>
                    <td className="text-center">
                      <input type="checkbox" checked={selectedStudents.includes(s.id)}
                        onChange={() => handleSelectOne(s.id)}
                        style={{ width: 16, height: 16, cursor: 'pointer' }} />
                    </td>
                    <td className="text-center">{i + 1}</td>
                    <td>{s.name}</td>
                    <td className="text-center">{s.registration_number || 'N/A'}</td>
                    <td className="text-center">{s.speciality__name || t('notAssigned')}</td>
                    <td className="text-center">
                      <button className="view-btn" onClick={() => navigate(`/transcript/${s.id}`)}>
                        {t('view')}
                      </button>
                    </td>
                    <td className="text-center">
                      <button className="update-btn"
                        onClick={() => navigate('/Grades/addnewgrade', { state: { level_id: selectedLevel } })}>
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
      )}
    </div>
  );
}

export default GradeByLevel;
