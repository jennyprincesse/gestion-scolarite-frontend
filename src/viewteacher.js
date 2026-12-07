// viewteacher.js — restyled to match viewcourse.css pattern exactly
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './viewcourse.css';

function ViewTeacher() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [teacher, setTeacher] = useState(location.state?.teacher || null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(!location.state?.teacher);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTeacherDetails = async () => {
      setLoading(true);
      try {
        const response = await fetch(`http://localhost:8000/api/Teachers/view/${id}/`);
        const data = await response.json();
        if (data.success) { setTeacher(data.teacher); setCourses(data.courses || []); }
        else setError(t('noTeacherData'));
      } catch { setError('Error loading teacher details'); }
      finally { setLoading(false); }
    };

    if (!teacher && id) {
      fetchTeacherDetails();
    } else if (teacher && id && teacher.courses) {
      fetch(`http://localhost:8000/api/Teachers/teacher-courses/${id}/`)
        .then(r => r.json())
        .then(data => { if (data.success) setCourses(data.courses); })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="view-course-container">
        <div className="loading-spinner"></div>
        <p>{t('loading')}</p>
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="view-course-container">
        <div className="error-message">
          <h2>{error || t('noTeacherData')}</h2>
          <button onClick={() => navigate(-1)} className="course-view-back-btn">
            {t('backToTeachers')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="view-course-container">
      <div className="course-detail-card" style={{ maxWidth: '1100px' }}>
        <div className="card-header">
          <h2>{t('teacherDetails')}</h2>
          <button onClick={() => navigate(-1)} className="course-view-back-btn">
            {t('backToList')}
          </button>
        </div>

        <div className="detail-section">
          <div className="detail-row">
            <span className="detail-label">{t('fullName')}:</span>
            <span className="detail-value">{teacher.name}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">{t('contact')}:</span>
            <span className="detail-value">{teacher.contact || t('notProvided')}</span>
          </div>
        </div>

        {/* Courses table — styled consistently */}
        <div style={{ padding: '0 30px 30px' }}>
          <h3 style={{ color: '#1e293b', fontSize: 16, marginBottom: 14 }}>
            {t('assignedCourses')}
          </h3>

          {courses.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: 30, color: '#94a3b8',
              fontStyle: 'italic', background: '#f8fafc', borderRadius: 12
            }}>
              {t('noCoursesAssigned')}
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#1e293b' }}>
                    {[t('courseCode'), t('courseName'), t('credit'), t('level'), t('speciality'), t('semester'), t('academicYearCol')].map(h => (
                      <th key={h} style={{
                        padding: '12px', color: 'white', fontSize: 11,
                        textTransform: 'uppercase', textAlign: 'center', fontWeight: 700
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', background: idx % 2 ? '#fafafa' : 'white' }}>
                      <td style={{ padding: '11px', textAlign: 'center', fontWeight: 600 }}>{course.course_code}</td>
                      <td style={{ padding: '11px', textAlign: 'left', fontWeight: 500 }}>{course.course_name}</td>
                      <td style={{ padding: '11px', textAlign: 'center' }}>{course.credit}</td>
                      <td style={{ padding: '11px', textAlign: 'center' }}>
                        <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                          {course.level}
                        </span>
                      </td>
                      <td style={{ padding: '11px', textAlign: 'center' }}>
                        <span style={{ background: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                          {course.speciality}
                        </span>
                      </td>
                      <td style={{ padding: '11px', textAlign: 'center' }}>{course.semester}</td>
                      <td style={{ padding: '11px', textAlign: 'center' }}>
                        {course.academic_year && /^\d{4}$/.test(String(course.academic_year))
                          ? `${course.academic_year}-${parseInt(course.academic_year)+1}`
                          : course.academic_year || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-actions" style={{ padding: '0 30px 30px', display: 'flex', gap: 12 }}>
          <button
            onClick={() => navigate(`/Teachers/update/${teacher.id}`, { state: { teacher } })}
            className="update-btn">
            ✏️ {t('editTeacher')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ViewTeacher;
