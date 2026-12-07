import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './viewstudent.css';

function ViewStudent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { t } = useLanguage();
  const [student, setStudent] = useState(location.state?.student || null);
  const [loading, setLoading] = useState(!location.state?.student);
  const [error, setError] = useState('');

  const fetchStudentDetails = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(`http://localhost:8000/api/Students/view/${id}/`);
      const data = await response.json();
      if (data.success) setStudent(data.student);
      else setError(t('noStudentDataFound'));
    } catch { setError('Error loading student details'); }
    finally { setLoading(false); }
  }, [id, t]);

  useEffect(() => {
    if (!student && id) fetchStudentDetails();
  }, [id, student, fetchStudentDetails]);

  if (loading) {
    return (
      <div className="view-container">
        <div className="loading-spinner">{t('loading')}</div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="view-container">
        <div className="error-message">
          <h2>{error || t('noStudentDataFound')}</h2>
          <button onClick={() => navigate('/students/allstudents')}>{t('backToStudents')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="view-container">
      <div className="view-card">
        <h2>{t('studentDetails')}</h2>

        <div className="details-scrollable">
          {/* FIX: matricule and section were never shown here at all,
              even though both are recorded at registration and matter for
              this exact page (matricule is the student's permanent ID). */}
          {student.registration_number && (
            <div className="detail-row">
              <div className="detail-label">{t('regNumber') || 'Matricule'}:</div>
              <div className="detail-value" style={{ fontWeight: 700, color: '#0f766e' }}>
                {student.registration_number}
              </div>
            </div>
          )}

          <div className="detail-row">
            <div className="detail-label">{t('fullName')}:</div>
            <div className="detail-value">{student.name || `${student.first_name} ${student.last_name}`}</div>
          </div>

          <div className="detail-row">
            <div className="detail-label">{t('dateOfBirthLabel')}:</div>
            <div className="detail-value">{student.dob || t('notProvided')}</div>
          </div>

          <div className="detail-row">
            <div className="detail-label">{t('speciality')}:</div>
            <div className="detail-value">{student.speciality || student.speciality__name || t('notAssigned')}</div>
          </div>

          <div className="detail-row">
            <div className="detail-label">{t('level')}:</div>
            <div className="detail-value">{student.level || student.level__name || t('notAssigned')}</div>
          </div>

          <div className="detail-row">
            <div className="detail-label">{t('contact')}:</div>
            <div className="detail-value">{student.contact || t('notProvided')}</div>
          </div>

          <div className="detail-row">
            <div className="detail-label">{t('academicYearLabel')}:</div>
            <div className="detail-value">{student.academic_year || t('notAssigned')}</div>
          </div>

          {student.section && (
            <div className="detail-row">
              <div className="detail-label">Section:</div>
              <div className="detail-value">{student.section}</div>
            </div>
          )}
        </div>

        <div className="button-group">
          {/* FIX (item #5): was hard-coded straight to the students list,
              so "back" always jumped to the very start no matter where the
              user came from. navigate(-1) steps back one page at a time
              through browser history instead. */}
          <button className="back-btn" onClick={() => navigate(-1)}>
            ← {t('backToList')}
          </button>
          <button className="edit-btn" onClick={() => navigate(`/students/update/${student.id}`, { state: { student } })}>
            {t('editStudent')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ViewStudent;
