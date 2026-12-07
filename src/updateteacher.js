// updateteacher.js — same form style as addnewteacher, bilingual
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewstudent.css';

function UpdateTeacher() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id }   = useParams();
  const { lang } = useLanguage();
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const orig = location.state?.teacher;

  const [formData, setFormData] = useState({
    first_name: orig?.first_name || (orig?.name?.split(' ')[0] || ''),
    last_name:  orig?.last_name  || (orig?.name?.split(' ').slice(1).join(' ') || ''),
    contact:    String(orig?.contact || ''),
  });

  const [courses, setCourses]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const [message, setMessage]   = useState({ text:'', type:'' });
  const [contactError, setContactError] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [currentYear] = useState(sessionStorage.getItem('selectedAcademicYear') || '');

  useEffect(() => {
    const yr = currentYear ? currentYear.split('-')[0] : '';
    fetch(`http://localhost:8000/api/Courses/all/${yr ? `?year=${yr}` : ''}`)
      .then(r => r.json())
      .then(d => { if (d.success) setCourses(d.courses || []); })
      .catch(() => {});
  }, [currentYear]);

  // FIX (bug #16): pre-select the teacher's currently assigned course, if
  // any — previously the dropdown always opened blank even though
  // orig.courses clearly carries the teacher's current course(s), making
  // it look like that information was lost.
  const didInitCourse = React.useRef(false);
  useEffect(() => {
    if (didInitCourse.current) return;
    if (courses.length === 0) return;
    if (!orig?.courses || orig.courses.length === 0) return;

    const currentCourseName = orig.courses[0].course_name;
    const match = courses.find(
      c => c.name?.toUpperCase().trim() === String(currentCourseName).toUpperCase().trim()
    );
    if (match) {
      setSelectedCourse(match.id);
      setCourseSearch(match.name);
      didInitCourse.current = true;
    }
  }, [courses, orig]);

  const handleContactChange = e => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 9);
    setFormData(p => ({ ...p, contact: val }));
    setContactError(val.length > 0 && val.length !== 9 ? lbl('9 chiffres requis','9 digits required') : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.contact.length !== 9) { setMessage({ text: lbl('❌ Contact: 9 chiffres requis','❌ Contact: 9 digits required'), type:'error' }); return; }
    setLoading(true);
    try {
      const teacherId = id || orig?.id;
      const res = await fetch(`http://localhost:8000/api/Teachers/update/${teacherId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData, course_id: selectedCourse, academic_year: currentYear,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Enseignant mis à jour !','✅ Teacher updated!'), type:'success' });
        setTimeout(() => navigate('/Teachers/allteachers'), 1500);
      } else {
        setMessage({ text: `❌ ${data.error}`, type:'error' });
      }
    } catch { setMessage({ text: lbl('❌ Connexion impossible','❌ Cannot connect'), type:'error' }); }
    finally { setLoading(false); }
  };

  const filteredCourses = courses.filter(c => c.name?.toLowerCase().includes(courseSearch.toLowerCase()));

  return (
    <div className="registration">
      <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
        {/* Back arrow (item #1) — at the top, visible immediately */}
        <button type="button" onClick={() => navigate(-1)}
          style={{ position:'absolute', top:12, left:14, background:'none', border:'none', color:'white', fontSize:20, cursor:'pointer', zIndex:11 }}
          title={lbl('Retour','Back')}>
          ←
        </button>
        <h2>{lbl('Modifier l\'Enseignant','Update Teacher')}</h2>
        {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

        <div className="form-grid">
          <div className="form-group">
            <label>{lbl('Prénom *','First Name *')}</label>
            <input type="text" value={formData.first_name}
              onChange={e => setFormData(p => ({...p, first_name: e.target.value}))}
              required disabled={loading} />
          </div>

          <div className="form-group">
            <label>{lbl('Nom *','Last Name *')}</label>
            <input type="text" value={formData.last_name}
              onChange={e => setFormData(p => ({...p, last_name: e.target.value}))}
              required disabled={loading} />
          </div>

          <div className="form-group form-full-width">
            <label>{lbl('Contact (9 chiffres) *','Contact (9 digits) *')}</label>
            <input type="tel" value={formData.contact} onChange={handleContactChange}
              placeholder="690000000" maxLength={9} required disabled={loading} />
            {contactError && <small style={{ color:'#ef4444', fontSize:11 }}>{contactError}</small>}
          </div>

          {/* Assign to course */}
          <div className="dropdown-group form-full-width">
            <label>{lbl('Assigner à un Cours (optionnel)','Assign to Course (optional)')}</label>
            <div style={{ fontSize:11, color:'#64748b', marginBottom:6 }}>
              {lbl('Cours actuels:','Current courses:')} {orig?.courses?.map(c => c.course_name).join(', ') || '—'}
            </div>
            <div className="dropdown-container">
              <input type="text" className="search-input"
                placeholder={lbl('Rechercher un cours...','Search course...')}
                value={courseSearch}
                onChange={e => setCourseSearch(e.target.value)} />
              <select className="dropdown-select" value={selectedCourse}
                onChange={e => setSelectedCourse(e.target.value)} size="5">
                <option value="">{lbl('— Ne pas changer —','— No change —')}</option>
                {filteredCourses.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.course_code})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-full-width">
            <button type="submit" className="send" disabled={loading || formData.contact.length !== 9}>
              {loading ? lbl('Mise à jour...','Updating...') : lbl('✅ Sauvegarder','✅ Save Changes')}
            </button>
          </div>
          <div className="form-full-width" style={{ textAlign:'center' }}>
            <button type="button" onClick={() => navigate(-1)} style={{ background:'#6c757d', color:'white', border:'none', padding:'10px 30px', borderRadius:8, cursor:'pointer', fontSize:14, fontWeight:600 }}>
              {lbl('Annuler','Cancel')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default UpdateTeacher;
