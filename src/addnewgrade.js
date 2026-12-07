import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewgrade.css';

function AddGrades() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  // NEW (item #9): allow arriving here pre-filtered — e.g. from an
  // "Update" button on a grade row elsewhere, which should land
  // directly on that student/course instead of starting from scratch.
  const preselect = location.state || {};

  // Filter states
  const [selectedSpeciality, setSelectedSpeciality] = useState(preselect.speciality_id ? String(preselect.speciality_id) : '');
  const [selectedLevel, setSelectedLevel] = useState(preselect.level_id ? String(preselect.level_id) : '');
  const [selectedCourse, setSelectedCourse] = useState(preselect.course_id ? String(preselect.course_id) : '');
  
  // Dropdown data for filters
  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels] = useState([]);
  const [courses, setCourses] = useState([]);
  
  // Students data with marks
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [selectedYear, setSelectedYear] = useState('');
  const [markType, setMarkType] = useState('CC');
  const [showTable, setShowTable] = useState(false);

  // Listen for academic year changes
  useEffect(() => {
    const savedYear = localStorage.getItem('selectedAcademicYear');
    if (savedYear) {
      setSelectedYear(savedYear);
    }
  }, []);

  useEffect(() => {
    const handleYearChange = (event) => {
      setSelectedYear(event.detail.year);
      // Reset all filters when year changes
      setSelectedSpeciality('');
      setSelectedLevel('');
      setSelectedCourse('');
      setLevels([]);
      setCourses([]);
      setStudents([]);
      setShowTable(false);
    };
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  // Fetch Specialities for filter
  // FIX (#3): was '/api/Grades/specialities-list/' — a Grades-only
  // endpoint. Now uses the shared master endpoint, same as every other
  // module (Student, Course, Teacher, Fee, Section).
  const fetchSpecialities = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await response.json();
      if (data.success) {
        setSpecialities(data.specialities);
      }
    } catch (error) {
      console.error('Error fetching specialities:', error);
    }
  }, []);

  // Fetch Levels based on selected Speciality
  // FIX (#3): was '/api/Grades/levels/by-speciality/' — same issue.
  const fetchLevelsBySpeciality = useCallback(async () => {
    if (!selectedSpeciality) {
      setLevels([]);
      return;
    }
    setLoading(true);
    try {
      let url = `http://localhost:8000/api/Register/master/levels/?speciality_id=${selectedSpeciality}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setLevels(data.levels);
      } else {
        setLevels([]);
      }
    } catch (error) {
      console.error('Error fetching levels:', error);
      setLevels([]);
    } finally {
      setLoading(false);
    }
  }, [selectedSpeciality]);

  // Fetch Courses based on selected Speciality and Level
  const fetchCoursesBySpecialityLevel = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel) {
      setCourses([]);
      return;
    }
    setLoading(true);
    try {
      let url = `http://localhost:8000/api/Grades/courses/by-speciality-level/?speciality_id=${selectedSpeciality}&level_id=${selectedLevel}`;
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `&year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setCourses(data.courses);
      } else {
        setCourses([]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [selectedSpeciality, selectedLevel, selectedYear]);

  // Fetch Students based on selected Speciality, Level, and Course
  const fetchStudentsWithMarks = useCallback(async () => {
    if (!selectedSpeciality || !selectedLevel || !selectedCourse) {
      setStudents([]);
      setShowTable(false);
      return;
    }
    
    setLoading(true);
    try {
      let url = `http://localhost:8000/api/Grades/students/by-course/?speciality_id=${selectedSpeciality}&level_id=${selectedLevel}&course_id=${selectedCourse}`;
      if (selectedYear) {
        const yearValue = selectedYear.split('-')[0];
        url += `&year=${yearValue}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success && data.students) {
        const studentsWithMarks = await Promise.all(data.students.map(async (student) => {
          try {
            const markUrl = `http://localhost:8000/api/Grades/student-mark/?student_id=${student.id}&course_id=${selectedCourse}&mark_type=${markType}`;
            const markResponse = await fetch(markUrl);
            const markData = await markResponse.json();
            
            let existingMark = null;
            if (markData.success && markData.mark !== null) {
              existingMark = markData.mark;
            }
            
            return {
              ...student,
              savedMark: existingMark,
              mark: existingMark !== null ? existingMark.toString() : '',
              isDirty: false
            };
          } catch (error) {
            console.error('Error fetching mark for student:', error);
            return {
              ...student,
              savedMark: null,
              mark: '',
              isDirty: false
            };
          }
        }));
        
        setStudents(studentsWithMarks);
        setShowTable(true);
      } else {
        setStudents([]);
        setShowTable(true);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      setMessage({ text: t('failedToLoadStudents') || 'Error loading students', type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
      setStudents([]);
      setShowTable(false);
    } finally {
      setLoading(false);
    }
  }, [selectedSpeciality, selectedLevel, selectedCourse, selectedYear, markType]);

  // Load specialities on mount
  useEffect(() => {
    fetchSpecialities();
  }, [fetchSpecialities]);

  // When speciality changes, reset level, course, students and fetch new levels
  useEffect(() => {
    setSelectedLevel('');
    setSelectedCourse('');
    setCourses([]);
    setStudents([]);
    setShowTable(false);
    if (selectedSpeciality) {
      fetchLevelsBySpeciality();
    } else {
      setLevels([]);
    }
  }, [selectedSpeciality, fetchLevelsBySpeciality]);

  // When level changes, reset course, students and fetch new courses
  useEffect(() => {
    setSelectedCourse('');
    setStudents([]);
    setShowTable(false);
    if (selectedSpeciality && selectedLevel) {
      fetchCoursesBySpecialityLevel();
    } else {
      setCourses([]);
    }
  }, [selectedLevel, selectedSpeciality, fetchCoursesBySpecialityLevel]);

  // When course changes, fetch students
  useEffect(() => {
    if (selectedSpeciality && selectedLevel && selectedCourse) {
      fetchStudentsWithMarks();
    } else {
      setStudents([]);
      setShowTable(false);
    }
  }, [selectedCourse, selectedSpeciality, selectedLevel, fetchStudentsWithMarks]);

  // When mark type changes, refresh students for the same course
  useEffect(() => {
    if (selectedSpeciality && selectedLevel && selectedCourse) {
      fetchStudentsWithMarks();
    }
  }, [markType, selectedSpeciality, selectedLevel, selectedCourse, fetchStudentsWithMarks]);

  // Handle mark change for a student
  const handleMarkChange = (studentId, markValue) => {
    setStudents(prevStudents => 
      prevStudents.map(student => 
        student.id === studentId 
          ? { ...student, mark: markValue, isDirty: true }
          : student
      )
    );
  };

  // Save a single student's mark
  const saveStudentMark = async (student) => {
    if (student.mark === undefined || student.mark === '') {
      setMessage({ text: t('enterMarkFor') + ' ' + student.name, type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
      return;
    }

    const markValue = parseFloat(student.mark);
    if (isNaN(markValue) || markValue < 0 || markValue > 20) {
      setMessage({ text: t('markMustBeBetween').replace('{name}', student.name), type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
      return;
    }

    setSaving(true);
    try {
      const apiFormData = {
        student_id: student.id,
        course_id: parseInt(selectedCourse),
        mark_type: markType === 'CC' ? 'CC_MARK' : 'Normal_Mark',
        mark: markValue
      };

      const response = await fetch('http://localhost:8000/api/Grades/add/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiFormData)
      });
      const data = await response.json();
      
      if (data.success) {
        setStudents(prevStudents => 
          prevStudents.map(s => 
            s.id === student.id 
              ? { ...s, savedMark: markValue, isDirty: false, mark: markValue.toString() }
              : s
          )
        );
        setMessage({ text: '✅ ' + markType + ' ' + t('markSavedFor') + ' ' + student.name, type: 'success' });
        setTimeout(() => setMessage({ text: '', type: '' }), 2000);
      } else {
        setMessage({ text: '❌ Error: ' + data.error, type: 'error' });
        setTimeout(() => setMessage({ text: '', type: '' }), 3000);
      }
    } catch (error) {
      console.error('Error saving grade:', error);
      setMessage({ text: '❌ Cannot connect to server', type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    } finally {
      setSaving(false);
    }
  };

  // Save all marks
  const saveAllMarks = async () => {
    const unsavedStudents = students.filter(s => s.isDirty && s.mark !== undefined && s.mark !== '');
    
    if (unsavedStudents.length === 0) {
      setMessage({ text: t('noUnsavedChanges'), type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 2000);
      return;
    }

    setSaving(true);
    let successCount = 0;
    let errorCount = 0;

    for (const student of unsavedStudents) {
      const markValue = parseFloat(student.mark);
      if (isNaN(markValue) || markValue < 0 || markValue > 20) {
        errorCount++;
        continue;
      }

      try {
        const apiFormData = {
          student_id: student.id,
          course_id: parseInt(selectedCourse),
          mark_type: markType === 'CC' ? 'CC_MARK' : 'Normal_Mark',
          mark: markValue
        };

        const response = await fetch('http://localhost:8000/api/Grades/add/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(apiFormData)
        });
        const data = await response.json();
        
        if (data.success) {
          successCount++;
          setStudents(prevStudents => 
            prevStudents.map(s => 
              s.id === student.id 
                ? { ...s, savedMark: markValue, isDirty: false, mark: markValue.toString() }
                : s
            )
          );
        } else {
          errorCount++;
        }
      } catch (error) {
        errorCount++;
      }
    }

    setSaving(false);
    setMessage({ 
      text: '✅ ' + t('savedMarksSuccess').replace('{count}', successCount) + (errorCount > 0 ? ', ' + errorCount + ' ' + t('failedCount') : ''), 
      type: successCount > 0 ? 'success' : 'error' 
    });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  // Change mark type
  const handleMarkTypeChange = (type) => {
    setMarkType(type);
  };

  // Reset filters
  const handleReset = () => {
    setSelectedSpeciality('');
    setSelectedLevel('');
    setSelectedCourse('');
    setLevels([]);
    setCourses([]);
    setStudents([]);
    setShowTable(false);
    setMessage({ text: '', type: '' });
  };

  const currentCourseName = courses.find(c => c.id === parseInt(selectedCourse))?.name || '';

  return (
    <div className="add-grade-container">
      <div className="filter-section" style={{ position: 'relative' }}>
        {/* Back arrow (item #1) */}
        <button type="button" onClick={() => navigate(-1)} title={t('back') || 'Back'}
          style={{ display:'inline-flex', alignItems:'center', gap:6, background:'#7c3aed', border:'none', borderRadius:8, padding:'8px 14px', fontSize:14, fontWeight:700, color:'white', cursor:'pointer', marginBottom: 10 }}>
          {t('back') || '← Back'}
        </button>
        <h3 className="filter-title">{t('selectCourseForGrades')}</h3>
        
        <div className="mark-type-selector">
          <label className="mark-type-label">{t('selectMarkType')}</label>
          <div className="mark-type-buttons">
            <button 
              className={'mark-type-btn ' + (markType === 'CC' ? 'active' : '')}
              onClick={() => handleMarkTypeChange('CC')}
            >
              📝 {t('continuousAssessment')}
            </button>
            <button 
              className={'mark-type-btn ' + (markType === 'Normal' ? 'active' : '')}
              onClick={() => handleMarkTypeChange('Normal')}
            >
              📖 {t('examMarkNormal')}
            </button>
          </div>
        </div>

        <div className="filter-controls">
          {/* Speciality Filter - Independent */}
          <div className="filter-group">
            <label className="filter-label">{t('speciality')}:</label>
            <select 
              className="filter-select"
              value={selectedSpeciality}
              onChange={(e) => setSelectedSpeciality(e.target.value)}
            >
              <option value="">{t('selectSpeciality')}</option>
              {specialities.map(speciality => (
                <option key={speciality.id} value={speciality.id}>
                  {speciality.name}
                </option>
              ))}
            </select>
          </div>

          {/* Level Filter - DEPENDS ON Speciality */}
          <div className="filter-group">
            <label className="filter-label">{t('level')}:</label>
            <select 
              className="filter-select"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              disabled={!selectedSpeciality}
            >
              <option value="">{t('selectLevel')}</option>
              {levels.map(level => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </select>
          </div>

          {/* Course Filter - DEPENDS ON Speciality AND Level */}
          <div className="filter-group">
            <label className="filter-label">{t('course')}:</label>
            <select 
              className="filter-select"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              disabled={!selectedLevel}
            >
              <option value="">{t('selectCourseOption')}</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.course_code} - {course.name} ({course.credit} {t('credits') || 'credits'})
                </option>
              ))}
            </select>
          </div>

          {/* Reset Button */}
          {(selectedSpeciality || selectedLevel || selectedCourse) && (
            <button className="reset-filter-btn" onClick={handleReset}>
              {t('clearAll')}
            </button>
          )}
        </div>

        {/* Active Filters Display */}
        {(selectedSpeciality || selectedLevel || selectedCourse) && (
          <div className="active-filters">
            <span className="active-filters-label">{t('selected')}</span>
            {selectedSpeciality && (
              <span className="filter-badge">
                {t('speciality')}: {specialities.find(s => s.id === parseInt(selectedSpeciality))?.name || selectedSpeciality}
              </span>
            )}
            {selectedLevel && (
              <span className="filter-badge">
                {t('level')}: {levels.find(l => l.id === parseInt(selectedLevel))?.name || selectedLevel}
              </span>
            )}
            {selectedCourse && (
              <span className="filter-badge">
                {t('course')}: {currentCourseName}
              </span>
            )}
          </div>
        )}
      </div>

      {message.text && (
        <div className={'message ' + message.type}>
          {message.text}
        </div>
      )}

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{t('loadingData')}</p>
        </div>
      )}

      {showTable && !loading && (
        <div className="students-table-container">
          <div className="table-header">
            <h3>
              {(markType === 'CC' ? t('continuousAssessment') : t('examMarkNormal'))} 
              {selectedYear && (' - ' + selectedYear)}
            </h3>
            <button 
              className="save-all-btn" 
              onClick={saveAllMarks}
              disabled={saving || students.filter(s => s.isDirty).length === 0}
            >
              {saving ? t('saving') : (t('saveAllPending') + ' (' + students.filter(s => s.isDirty).length + ' ' + t('pending') + ')')}
            </button>
          </div>
          
          <div className="table-wrapper">
            <table className="grades-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('regNumber')}</th>
                  <th>{t('studentName')}</th>
                  <th>{t('currentMark')} {(markType === 'CC' ? t('ccMark') : t('normalMark'))}</th>
                  <th>{t('newMark')} {(markType === 'CC' ? t('ccMark') : t('normalMark'))} {t('marksRange')}</th>
                  <th>{t('action')}</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="no-data">
                      {t('noStudentsFoundForCourse')} {selectedYear || t('theSelectedYear') || 'the selected year'}
                    </td>
                  </tr>
                ) : (
                  students.map((student, index) => (
                    <tr key={student.id} className={student.isDirty ? 'dirty-row' : ''}>
                      <td className="text-center">{index + 1}</td>
                      <td className="text-center">{student.registration_number || t('notAvailable') || 'N/A'}</td>
                      <td className="student-name-cell">{student.name}</td>
                      <td className="text-center">
                        <span className="current-mark">
                          {student.savedMark !== null && student.savedMark !== undefined 
                            ? (student.savedMark + '/20') 
                            : (t('notSet') || 'Not set')}
                        </span>
                      </td>
                      <td className="text-center">
                        <input
                          type="number"
                          className="mark-input"
                          value={student.mark}
                          onChange={(e) => handleMarkChange(student.id, e.target.value)}
                          min="0"
                          max="20"
                          step="0.5"
                          placeholder="0-20"
                        />
                      </td>
                      <td className="text-center">
                        <button 
                          className="save-student-btn" 
                          onClick={() => saveStudentMark(student)}
                          disabled={saving || !student.isDirty}
                        >
                          {saving ? '...' : t('save')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!selectedCourse && !loading && !showTable && (
        <div className="info-message">
          <p>{t('selectSpecLevelCourseHint')}</p>
        </div>
      )}
    </div>
  );
}

export default AddGrades;