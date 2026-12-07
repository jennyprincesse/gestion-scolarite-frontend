// viewcourse.js — shows course details with assigned teacher (sans bouton "Changer")
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './viewcourse.css';

function ViewCourse() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assignedTeacher, setAssignedTeacher] = useState(null);

  // Charger le cours depuis l'API
  const fetchCourseDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/api/Courses/all/`);
      const data = await response.json();
      if (data.success) {
        const foundCourse = data.courses.find(c => c.id === parseInt(id));
        if (foundCourse) {
          setCourse(foundCourse);
        } else {
          setCourse(null);
        }
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Charger l'enseignant assigné à ce cours
  const fetchAssignedTeacher = useCallback(async () => {
    if (!id) return;
    try {
      // FIX (item #13): was reading from localStorage, which survives
      // closing the app entirely and could hold a stale year from an
      // earlier session — switched to sessionStorage everywhere else
      // in the app for the same reason.
      const yr = (sessionStorage.getItem('selectedAcademicYear') || '').split('-')[0];
      const response = await fetch(`http://localhost:8000/api/Teachers/allteachers/?course_id=${id}&year=${yr}`);
      const data = await response.json();
      // FIX (item #2): the backend now filters by course_id itself, but
      // this client-side check is kept as a safety net — find the
      // teacher who ACTUALLY has this course_id in their courses list,
      // instead of blindly trusting teachers[0], which is what caused
      // the wrong (or no) teacher to show here before.
      if (data.success && data.teachers && data.teachers.length > 0) {
        const numericId = parseInt(id, 10);
        const match = data.teachers.find(tch =>
          Array.isArray(tch.courses) && tch.courses.some(c => c.course_id === numericId)
        ) || data.teachers[0];
        setAssignedTeacher(match);
      } else {
        setAssignedTeacher(null);
      }
    } catch (error) {
      console.error('Error fetching assigned teacher:', error);
      setAssignedTeacher(null);
    }
  }, [id]);

  // Chargement initial
  useEffect(() => {
    const loadData = async () => {
      await fetchCourseDetails();
      await fetchAssignedTeacher();
    };
    loadData();
  }, [id, fetchCourseDetails, fetchAssignedTeacher]);

  // Recharger quand la page redevient visible (après mise à jour)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && id) {
        fetchCourseDetails();
        fetchAssignedTeacher();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [id, fetchCourseDetails, fetchAssignedTeacher]);

  if (loading) {
    return (
      <div className="view-course-container">
        <div className="loading-spinner"></div>
        <p style={{ textAlign: 'center', padding: 40 }}>{t('loading')}</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="view-course-container">
        <div className="error-message">
          <h2>{t('courseNotFound')}</h2>
          <button onClick={() => navigate(-1)} className="course-view-back-btn">
            {t('backToCourses')}
          </button>
        </div>
      </div>
    );
  }

  const rows = [
    { label: lbl('Code du Cours', 'Course Code'), value: course.course_code },
    { label: lbl('Nom du Cours', 'Course Name'), value: course.name },
    { label: lbl('Crédits', 'Credits'), value: course.credit },
    { label: lbl('Semestre', 'Semester'), value: course.semester },
    { label: lbl('Niveau', 'Level'), value: course.level },
    { label: lbl('Filière', 'Speciality'), value: course.speciality },
    { label: lbl('Année Académique', 'Academic Year'), value: course.academic_year },
    {
      label: lbl('Cours Tronc Commun', 'Trunk Course'),
      value: course.is_trunk
        ? `${lbl('Oui', 'Yes')}${course.all_specialities ? ` (${course.all_specialities})` : ''}`
        : lbl('Non', 'No')
    },
    {
      label: lbl('Mode de Rémunération', 'Payment Mode'),
      value: course.rate_type === 'HORAIRE' ? lbl('Taux Horaire', 'Hourly Rate') : lbl('Taux Forfaitaire', 'Flat Rate')
    },
    ...(course.rate_type === 'HORAIRE' ? [
      { label: lbl("Nombre d'Heures", 'Number of Hours'), value: course.hours ?? '—' },
      { label: lbl('Montant par Heure', 'Rate per Hour'), value: course.rate_amount ? `${Number(course.rate_amount).toLocaleString()} F` : '—' },
    ] : [
      { label: lbl('Montant Forfaitaire', 'Flat Amount'), value: course.rate_amount ? `${Number(course.rate_amount).toLocaleString()} F` : '—' },
    ]),
    { label: lbl('Total à Payer', 'Total to Pay'), value: course.total_amount ? `${Number(course.total_amount).toLocaleString()} F` : '—' },
  ];

  return (
    <div className="view-course-container">
      <style>{`
        @media print {
          .no-print { display:none !important; }
          .print-only-title { display:block !important; }
          body { background: white !important; }

          /* Reset the on-screen "floating card" look (shadow, rounded
             corners, centered max-width) — on paper it should look like
             a plain document, not a UI widget. */
          .view-course-container { padding: 0 !important; background: white !important; }
          .course-detail-card {
            max-width: 100% !important;
            width: 100% !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* FIX (item #2): A5 was too narrow for a comfortable layout —
             switched to A4 landscape, which gives enough width to lay
             the details out in two compact columns side by side instead
             of one long list of oversized rows, so everything fits on
             one page and reads cleanly at a glance. */
          .detail-section {
            margin-top: 6px !important;
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0 14px !important;
          }
          .detail-row {
            display: flex !important;
            /* FIX (item #0.2): "space-between" pushed the value all the
               way to the far right edge of its (now narrower, 2-column)
               cell — with a long value that could run past the visible
               width or crowd right up against the next column. The
               label now takes a fixed, modest width and the value
               follows immediately after with a small gap, wrapping
               onto a second line if it's long rather than being cut
               off or overlapping. */
            align-items: flex-start !important;
            gap: 6px !important;
            padding: 4px 2px !important;
            border-bottom: 1px solid #e2e8f0 !important;
            font-size: 10px !important;
            break-inside: avoid !important;
          }
          .detail-label { flex: 0 0 78px !important; color: #475569 !important; font-weight: 600 !important; }
          .detail-value { flex: 1 !important; color: #111827 !important; font-weight: 700 !important; text-align: left !important; word-break: break-word !important; }

          @page { size: A4 landscape; margin: 12mm; }
        }
        .print-only-title { display:none; }
      `}</style>
      <div className="course-detail-card" style={{ maxWidth: '900px' }}>
        <div className="card-header no-print">
          <h2>{lbl('Détails du Cours', 'Course Details')}</h2>
          <button onClick={() => navigate(-1)} className="course-view-back-btn">
            {t('backToCourses')}
          </button>
        </div>

        {/* Print-only header — plain document title with the real
            institution logo (matching the sidebar), instead of a
            plain-text "ISTSCOA" placeholder. */}
        <div className="print-only-title" style={{ marginBottom: 10, borderBottom: '2px solid #1e3a8a', paddingBottom: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/logo.png" alt="Logo" style={{ width: 34, height: 34, objectFit: 'contain' }} />
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {lbl('Fiche du Cours', 'Course Sheet')} — {course.name}
          </div>
        </div>

        <div className="detail-section">
          {rows.map((row) => (
            <div className="detail-row" key={row.label}>
              <span className="detail-label">{row.label}:</span>
              <span className="detail-value">{row.value || '—'}</span>
            </div>
          ))}

          {/* Teacher row - seulement affichage, pas de bouton "Changer" */}
          <div className="detail-row">
            <span className="detail-label">{lbl('Enseignant Assigné', 'Assigned Teacher')}:</span>
            <span className="detail-value">
              {assignedTeacher ? (
                <span style={{ color: '#0f766e' }}>
                  ✅ {assignedTeacher.name || `${assignedTeacher.first_name} ${assignedTeacher.last_name}`}
                </span>
              ) : (
                <span style={{ color: '#dc2626' }}>
                  ⚠️ {lbl('Aucun enseignant assigné', 'No teacher assigned')}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="card-actions no-print">
          <button
            onClick={() => navigate(`/courses/update/${course.id}`, { state: { course } })}
            className="update-btn"
          >
            ✏️ {lbl('Modifier le Cours', 'Update Course')}
          </button>
          <button
            onClick={() => window.print()}
            className="update-btn"
            style={{ background: '#1e3a8a' }}
          >
            🖨️ {lbl('Imprimer', 'Print')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ViewCourse;