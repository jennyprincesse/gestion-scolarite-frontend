// updatecourse.js — same form as addnewcourse but pre-filled for updating
// Bilingual - SANS LE CHAMP ENSEIGNANT
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewstudent.css';

function UpdateCourse() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id }   = useParams();
  const { lang } = useLanguage();
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const initialCourse = location.state?.course;
  // FIX (item #3 — asks to re-enter everything): this form relied
  // ENTIRELY on location.state.course, unlike viewcourse.js which
  // fetches fresh data. If that state is ever missing — a page
  // refresh, arriving via a bookmarked/typed URL, or any navigation
  // that doesn't preserve router state — every field starts blank,
  // forcing a full re-entry even to change one thing. This now always
  // fetches the authoritative course record on mount (same approach
  // viewcourse.js already uses), so the form is reliably pre-filled
  // regardless of how the page was reached.
  const [originalCourse, setOriginalCourse] = useState(initialCourse || null);
  const [detailsLoading, setDetailsLoading] = useState(!initialCourse);

  const [formData, setFormData] = useState({
    name:         initialCourse?.name        || '',
    credit:       initialCourse?.credit      || '',
    course_code:  initialCourse?.course_code || '',
    semester:     initialCourse?.semester    || '',
    level_id:     '',
    speciality_id:'',
    academic_year: initialCourse?.academic_year || '',
    rate_type:    initialCourse?.rate_type    || 'FORFAITAIRE',
    hours:        initialCourse?.hours        ?? '',
    rate_amount:  initialCourse?.rate_amount  ?? '',
  });

  const [levels, setLevels]         = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [semesters, setSemesters]   = useState([]);
  // NEW (item #0.6): Update Course had no teacher field at all —
  // assigning/changing one was previously only possible via the
  // Teachers page. Optional, same as at creation time.
  const [teachers, setTeachers]     = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showNewTeacherModal, setShowNewTeacherModal] = useState(false);
  const [newTeacherFirstName, setNewTeacherFirstName] = useState('');
  const [newTeacherLastName, setNewTeacherLastName] = useState('');
  const [loading, setLoading]       = useState(false);
  const [message, setMessage]       = useState({ text:'', type:'' });

  const [selectedLevel, setSelectedLevel]         = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedSemester, setSelectedSemester]   = useState('');
  const [levelSearch, setLevelSearch]             = useState(initialCourse?.level || '');
  const [specialitySearch, setSpecialitySearch]   = useState(initialCourse?.speciality || '');
  const [semesterSearch, setSemesterSearch]       = useState(initialCourse?.semester || '');

  const [showNewLevelModal, setShowNewLevelModal]       = useState(false);
  const [showNewSpecialityModal, setShowNewSpecialityModal] = useState(false);
  const [showNewSemesterModal, setShowNewSemesterModal] = useState(false);

  // Always fetch the real course record, so the form is complete even
  // when location.state didn't carry it.
  useEffect(() => {
    if (!id) { setDetailsLoading(false); return; }
    fetch('http://localhost:8000/api/Courses/all/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const found = d.courses.find(c => String(c.id) === String(id));
          if (found) {
            setOriginalCourse(found);
            setFormData(p => ({
              ...p,
              name: found.name || '',
              credit: found.credit || '',
              course_code: found.course_code || '',
              semester: found.semester || '',
              academic_year: found.academic_year || '',
              rate_type: found.rate_type || 'FORFAITAIRE',
              hours: found.hours ?? '',
              rate_amount: found.rate_amount ?? '',
            }));
            setLevelSearch(found.level || '');
            setSpecialitySearch(found.speciality || '');
            setSemesterSearch(found.semester || '');
          }
        }
      })
      .catch(() => {})
      .finally(() => setDetailsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const [newLevel, setNewLevel]         = useState('');
  const [newSpeciality, setNewSpeciality] = useState('');
  const [newSemester, setNewSemester]   = useState('');
  // NEW (item #5): rename the currently-selected semester in place,
  // instead of only ever being able to add a new one.
  const [showRenameSemesterModal, setShowRenameSemesterModal] = useState(false);
  const [renameSemesterValue, setRenameSemesterValue] = useState('');

  const dedup = (arr, key='name') => {
    const m = new Map();
    arr.forEach(x => { const k = String(x[key]||'').toUpperCase().trim(); if (!m.has(k)) m.set(k, x); });
    return Array.from(m.values()).sort((a,b) => String(a[key]).localeCompare(String(b[key])));
  };

  useEffect(() => {
    Promise.all([
      fetch('http://localhost:8000/api/Register/master/levels/').then(r=>r.json()),
      fetch('http://localhost:8000/api/Register/master/specialities/').then(r=>r.json()),
      fetch('http://localhost:8000/api/Courses/semesters-dropdown/').then(r=>r.json()),
      fetch('http://localhost:8000/api/Teachers/allteachers/').then(r=>r.json()),
    ]).then(([l,s,sem,te]) => {
      if (l.success)   setLevels(dedup(l.levels));
      if (s.success)   setSpecialities(dedup(s.specialities));
      if (sem.success) setSemesters(dedup(sem.semesters));
      if (te.success)  setTeachers(te.teachers || []);
    }).catch(() => {});
  }, []);

  // Pre-fill the currently assigned teacher once both the course and
  // the teacher list are loaded.
  useEffect(() => {
    if (originalCourse?.teacher_id) {
      setSelectedTeacherId(String(originalCourse.teacher_id));
      if (originalCourse.teacher_name) setTeacherSearch(originalCourse.teacher_name);
    }
  }, [originalCourse]);

  // FIX (items #3/#4 — root cause of "wipes the speciality" and "all
  // fields required"): this used to guard with a one-shot ref
  // (didInitSpecLevel.current = true, set unconditionally the first
  // time this ran). If the specialities/levels master lists happened
  // to finish loading BEFORE originalCourse itself had arrived (a real
  // race — they're two separate fetches), this effect ran once, found
  // originalCourse still null, matched nothing, but still marked
  // itself "done" — permanently. When originalCourse arrived a moment
  // later, the effect never got another chance to run, so
  // speciality_id/level_id stayed empty for the rest of the session.
  // Saving after that either got rejected ("all fields required") or,
  // worse, sent an empty speciality — clearing it. Guarding on
  // `!selectedSpeciality`/`!selectedLevel` instead keeps retrying on
  // every relevant change until it actually succeeds, and still never
  // overwrites a value the user (or a prior successful run) already
  // set.
  useEffect(() => {
    if (specialities.length === 0 || levels.length === 0) return;
    if (!originalCourse) return;

    if (originalCourse.speciality && !selectedSpeciality) {
      const specMatch = specialities.find(
        s => s.name.toUpperCase().trim() === String(originalCourse.speciality).toUpperCase().trim()
      );
      if (specMatch) {
        setSelectedSpeciality(specMatch.id);
        setFormData(p => ({ ...p, speciality_id: specMatch.id }));
      }
    }
    if (originalCourse.level && !selectedLevel) {
      const levelMatch = levels.find(
        l => String(l.name).toUpperCase().trim() === String(originalCourse.level).toUpperCase().trim()
      );
      if (levelMatch) {
        setSelectedLevel(levelMatch.id);
        setFormData(p => ({ ...p, level_id: levelMatch.id }));
      }
    }
  }, [specialities, levels, originalCourse, selectedSpeciality, selectedLevel]);

  useEffect(() => {
    if (semesters.length === 0) return;
    if (!originalCourse?.semester) return;
    if (selectedSemester) return;

    const semMatch = semesters.find(
      s => String(s.name).toUpperCase().trim() === String(originalCourse.semester).toUpperCase().trim()
    );
    if (semMatch) {
      setSelectedSemester(semMatch.id);
      setFormData(p => ({ ...p, semester: semMatch.name }));
    }
  }, [semesters, originalCourse, selectedSemester]);

  const handleSelect = (setter, fieldSetter, field, list) => (e) => {
    const val = e.target.value;
    if (val === 'add_new') return;
    setter(val);
    const found = list.find(x => x.id === parseInt(val));
    fieldSetter(found ? found.name : '');
    setFormData(p => ({ ...p, [field]: val }));
  };

  // FIX (item #8 — Semester couldn't be updated, only added): the
  // backend resolves `semester` by matching its NAME text
  // (_get_or_create_semester does `WHERE SEMESTER_NUM = <value>`, not
  // an ID lookup) — but handleSelect above sends the semester's numeric
  // ID for level/speciality (correct, since those really are ID
  // fields). Reusing the same handler for Semester meant picking an
  // EXISTING semester from the dropdown sent its ID (e.g. "3") instead
  // of its name (e.g. "S1"), so the backend never matched anything and
  // just created a new, wrong semester every time instead of reusing
  // the one actually selected.
  const handleSelectSemester = (e) => {
    const val = e.target.value;
    if (val === 'add_new') return;
    setSelectedSemester(val);
    const found = semesters.find(x => x.id === parseInt(val));
    setSemesterSearch(found ? found.name : '');
    setFormData(p => ({ ...p, semester: found ? found.name : val }));
  };

  const handleChange = e => setFormData(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.credit || !formData.course_code) {
      setMessage({ text: lbl('❌ Remplissez tous les champs requis','❌ Fill all required fields'), type:'error' }); 
      return;
    }
    setLoading(true);
    try {
      const courseId = id || originalCourse?.id;
      const payload = {
        name: formData.name,
        credit: formData.credit,
        course_code: formData.course_code,
        semester: formData.semester,
        level_id: formData.level_id,
        speciality_id: formData.speciality_id,
        academic_year: formData.academic_year,
        rate_type: formData.rate_type,
        hours: formData.hours,
        rate_amount: formData.rate_amount,
        teacher_id: selectedTeacherId
      };
      
      const res = await fetch(`http://localhost:8000/api/Courses/update/${courseId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Cours mis à jour !','✅ Course updated!'), type:'success' });
        setTimeout(() => navigate('/courses/allcourse'), 1500);
      } else {
        setMessage({ text: `❌ ${translateBackendError(data.error)}`, type:'error' });
      }
    } catch { 
      setMessage({ text: lbl('❌ Connexion impossible','❌ Cannot connect'), type:'error' }); 
    }
    finally { setLoading(false); }
  };

  const addModal = (show, setShow, label, val, setVal, onAdd) => show && (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3>{label}</h3>
        <input className="modal-input" value={val} onChange={e => setVal(e.target.value)} autoFocus placeholder={label} />
        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={() => { setShow(false); setVal(''); }}>{lbl('Annuler','Cancel')}</button>
          <button className="modal-btn confirm" onClick={onAdd}>{lbl('Sauvegarder','Save')}</button>
        </div>
      </div>
    </div>
  );

  // NEW (item #5): fix the selected semester in place instead of
  // creating a duplicate that would sit unused.
  // NEW (item #0.6, revised): Teacher now uses the same search +
  // dropdown + "+ Add" pattern as Semester/Level/Speciality, instead of
  // a bare <select>.
  const handleAddNewTeacher = async () => {
    const first = newTeacherFirstName.trim();
    const last = newTeacherLastName.trim();
    if (!first || !last) {
      setMessage({ text: '❌ ' + lbl('Prénom et nom requis', 'First and last name required'), type: 'error' });
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/Teachers/add/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ first_name: first, last_name: last })
      });
      const data = await res.json();
      if (!data.success) { setMessage({ text: `❌ ${translateBackendError(data.error)}`, type: 'error' }); return; }
      const newName = `${first} ${last}`;
      setTeachers(p => [...p, { id: data.id || data.teacher_id, name: newName }]);
      setSelectedTeacherId(String(data.id || data.teacher_id));
      setTeacherSearch(newName);
      setShowNewTeacherModal(false);
      setNewTeacherFirstName(''); setNewTeacherLastName('');
    } catch {
      setMessage({ text: '❌ ' + lbl('Impossible de contacter le serveur', 'Cannot connect to server'), type: 'error' });
    }
  };

  const handleRenameSemester = async () => {
    const name = renameSemesterValue.trim();
    if (!name) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Courses/semester/rename/${selectedSemester}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      if (!data.success) { setMessage({ text: `❌ ${translateBackendError(data.error)}`, type: 'error' }); return; }
      setSemesters(prev => prev.map(s => s.id === parseInt(selectedSemester) ? { ...s, name } : s));
      setSemesterSearch(name);
      setFormData(p => ({ ...p, semester: name }));
      setShowRenameSemesterModal(false);
      setMessage({ text: lbl('✅ Semestre corrigé', '✅ Semester fixed'), type: 'success' });
    } catch {
      setMessage({ text: '❌ ' + lbl('Impossible de contacter le serveur', 'Cannot connect to server'), type: 'error' });
    }
  };

  // FIX (item #0.3 — warnings never bilingual): several backend error
  // messages (Views_Register.py / views_courses.py) are hardcoded in
  // English text and shown as-is, regardless of the app's language.
  // Translating the known, finite set of messages here means a French
  // user actually sees French, instead of raw English leaking through
  // whenever the backend — rather than this form's own validation —
  // is the one that rejects something.
  const translateBackendError = (msg) => {
    if (!msg) return msg;
    const map = [
      [/All fields are required/i, lbl('Tous les champs sont requis', 'All fields are required')],
      [/Course not found/i, lbl('Cours introuvable', 'Course not found')],
      [/already exists for another course/i, lbl('existe déjà pour un autre cours', 'already exists for another course')],
      [/Invalid semester/i, lbl('Semestre invalide', 'Invalid semester')],
      [/Semester must be a number.*/i, lbl('Le semestre doit être un nombre (ex: 1, 2) — les lettres ne sont pas autorisées.', 'Semester must be a number (e.g. 1, 2) — letters are not allowed.')],
      [/A semester with this number already exists.*/i, lbl('Un semestre avec ce numéro existe déjà — sélectionnez-le dans le menu déroulant.', 'A semester with this number already exists — select it from the dropdown instead.')],
      [/Semester name required\.?/i, lbl('Le nom du semestre est requis', 'Semester name required')],
      [/Fill all required fields/i, lbl('Veuillez remplir tous les champs requis', 'Please fill all required fields')],
      [/Method not allowed/i, lbl('Action non autorisée', 'Method not allowed')],
    ];
    for (const [pattern, translated] of map) {
      if (pattern.test(msg)) return translated;
    }
    return msg;
  };

  const dropdown = (label, search, setSearch, selected, onChange, list, onAdd, addLabel, disabled=false, onManage=null, manageLabel='') => (
    <div className="dropdown-group">
      <label>
        {label}
        {/* FIX (item #13): jump to Manage Specialities & Levels to fix
            the actual name/code there, instead of only reassigning
            here. Highlights the current one on arrival. */}
        {onManage && (
          <>
            {' '}
            <button type="button" onClick={onManage} disabled={disabled}
              style={{ fontSize:11, color:'#0f766e', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
              ✎ {manageLabel}
            </button>
          </>
        )}
      </label>
      <div className="dropdown-container">
        <input type="text" className="search-input" placeholder={lbl('Rechercher...','Search...')} value={search} onChange={e => setSearch(e.target.value)} disabled={disabled} />
        <select className="dropdown-select" value={selected} onChange={onChange} disabled={disabled} size="4">
          <option value="">{lbl('— Sélectionner —','— Select —')}</option>
          {list.filter(x => x.name.toLowerCase().includes(search.toLowerCase())).map(x => (
            <option key={x.id} value={x.id}>{x.name}</option>
          ))}
          <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>{addLabel}</option>
        </select>
        <button type="button" className="add-new-btn" onClick={onAdd} disabled={disabled}>{addLabel}</button>
      </div>
    </div>
  );

  if (detailsLoading) {
    return (
      <div className="registration">
        <div style={{ background:'white', borderRadius:20, padding:40, textAlign:'center' }}>
          <p>{lbl('Chargement...', 'Loading...')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="registration">
      <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
        {/* Back arrow (item #8) */}
        <button type="button" onClick={() => navigate(-1)}
          style={{ position:'absolute', top:12, left:14, background:'none', border:'none', color:'white', fontSize:20, cursor:'pointer', zIndex:11 }}
          title={lbl('Retour','Back')}>
          ←
        </button>
        <h2>{lbl('Modifier le Cours','Update Course')}</h2>
        {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

        <div className="form-grid">
          <div className="form-group form-full-width">
            <label>{lbl('Nom du Cours *','Course Name *')}</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} required disabled={loading} />
          </div>

          <div className="form-group">
            <label>{lbl('Code du Cours *','Course Code *')}</label>
            <input type="text" name="course_code" value={formData.course_code} onChange={handleChange} required disabled={loading} />
          </div>

          <div className="form-group">
            <label>{lbl('Crédits *','Credits *')}</label>
            <input type="number" name="credit" value={formData.credit} onChange={handleChange} min="1" required disabled={loading} />
          </div>

          <div className="form-group form-full-width">
            <label>{lbl('Année Académique','Academic Year')}</label>
            <input value={formData.academic_year || sessionStorage.getItem('selectedAcademicYear') || ''} readOnly className="academic-year-display" />
          </div>

          {dropdown(lbl('Spécialité *','Speciality *'), specialitySearch, setSpecialitySearch, selectedSpeciality,
            handleSelect(setSelectedSpeciality, setSpecialitySearch, 'speciality_id', specialities),
            specialities, () => setShowNewSpecialityModal(true), lbl('+ Ajouter','+ Add'), loading,
            () => navigate('/students/manage-academics', { state: { highlightSpecId: selectedSpeciality } }),
            lbl('gérer les filières', 'manage specialities'))}

          {dropdown(lbl('Niveau *','Level *'), levelSearch, setLevelSearch, selectedLevel,
            handleSelect(setSelectedLevel, setLevelSearch, 'level_id', levels),
            levels, () => setShowNewLevelModal(true), lbl('+ Ajouter','+ Add'), loading,
            () => navigate('/students/manage-academics', { state: { highlightLevelId: selectedLevel } }),
            lbl('gérer les niveaux', 'manage levels'))}

          <div className="dropdown-group">
            <label>
              {lbl('Semestre','Semester')}
              {/* FIX (item #0.4): a small inline icon-button right next
                  to the label, instead of a separate full-width button
                  below the dropdown that looked like an unrelated box. */}
              {selectedSemester && selectedSemester !== 'new' && (
                <button type="button" title={lbl('Corriger ce semestre','Fix this semester')}
                  onClick={() => { setRenameSemesterValue(semesterSearch); setShowRenameSemesterModal(true); }}
                  disabled={loading}
                  style={{ marginLeft: 8, background:'none', border:'none', color:'#0f766e', cursor:'pointer', fontSize:13, padding:0, verticalAlign:'middle' }}>
                  ✏️ {lbl('Modifier','Update')}
                </button>
              )}
            </label>
            <div className="dropdown-container">
              <input type="text" className="search-input" placeholder={lbl('Rechercher...','Search...')} value={semesterSearch} onChange={e => setSemesterSearch(e.target.value)} disabled={loading} />
              <select className="dropdown-select" value={selectedSemester} onChange={handleSelectSemester} disabled={loading} size="4">
                <option value="">{lbl('— Sélectionner —','— Select —')}</option>
                {semesters.filter(x => x.name.toLowerCase().includes(semesterSearch.toLowerCase())).map(x => (
                  <option key={x.id} value={x.id}>{x.name}</option>
                ))}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>{lbl('+ Ajouter','+ Add')}</option>
              </select>
              <button type="button" className="add-new-btn" onClick={() => setShowNewSemesterModal(true)} disabled={loading}>{lbl('+ Ajouter','+ Add')}</button>
            </div>
          </div>

          {/* Teacher — NEW (item #0.6): now the same search + dropdown
              + "+ Add" pattern as Semester/Level/Speciality, instead of
              a bare select. Optional, same as at course creation. */}
          <div className="dropdown-group">
            <label>{lbl('Enseignant (optionnel)','Teacher (optional)')}</label>
            <div className="dropdown-container">
              <input type="text" className="search-input" placeholder={lbl('Rechercher...','Search...')}
                value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} disabled={loading} />
              <select className="dropdown-select" value={selectedTeacherId}
                onChange={e => {
                  const val = e.target.value;
                  if (val === 'add_new') { setShowNewTeacherModal(true); return; }
                  setSelectedTeacherId(val);
                  const found = teachers.find(x => String(x.id) === val);
                  setTeacherSearch(found ? found.name : '');
                }}
                disabled={loading} size="4">
                <option value="">{lbl('— Non assigné —','— Not assigned —')}</option>
                {teachers.filter(x => x.name.toLowerCase().includes(teacherSearch.toLowerCase())).map(x => (
                  <option key={x.id} value={x.id}>{x.name}</option>
                ))}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>{lbl('+ Ajouter','+ Add')}</option>
              </select>
              <button type="button" className="add-new-btn" onClick={() => setShowNewTeacherModal(true)} disabled={loading}>{lbl('+ Ajouter','+ Add')}</button>
            </div>
          </div>

          {/* Mode de rémunération de l'enseignant */}
          <div className="form-group form-full-width">
            <label>{lbl('Mode de Rémunération *','Payment Mode *')}</label>
            <div style={{ display:'flex', gap:16, marginTop:6, marginBottom:10 }}>
              <label style={{ display:'flex', alignItems:'center', gap:6, fontWeight:500, cursor:'pointer' }}>
                <input type="radio" name="rate_type" value="FORFAITAIRE"
                  checked={formData.rate_type === 'FORFAITAIRE'} onChange={handleChange} disabled={loading} />
                {lbl('Taux Forfaitaire','Flat Rate')}
              </label>
              <label style={{ display:'flex', alignItems:'center', gap:6, fontWeight:500, cursor:'pointer' }}>
                <input type="radio" name="rate_type" value="HORAIRE"
                  checked={formData.rate_type === 'HORAIRE'} onChange={handleChange} disabled={loading} />
                {lbl('Taux Horaire','Hourly Rate')}
              </label>
            </div>
          </div>

          {formData.rate_type === 'HORAIRE' ? (
            <>
              <div className="form-group">
                <label>{lbl("Nombre d'Heures","Number of Hours")}</label>
                <input type="number" name="hours" min="0" step="0.5"
                  value={formData.hours} onChange={handleChange} disabled={loading} />
              </div>
              <div className="form-group">
                <label>{lbl('Montant par Heure','Rate per Hour')}</label>
                <input type="number" name="rate_amount" min="0"
                  value={formData.rate_amount} onChange={handleChange} disabled={loading} />
              </div>
              <div className="form-full-width">
                <div style={{ background:'#eef2ff', border:'2px solid #6366f1', borderRadius:8, padding:'10px 16px', fontWeight:700, color:'#3730a3', fontSize:14 }}>
                  {lbl('Total','Total')}: {(Number(formData.hours||0) * Number(formData.rate_amount||0)).toLocaleString()} F
                </div>
              </div>
            </>
          ) : (
            <div className="form-group form-full-width">
              <label>{lbl('Montant Forfaitaire','Flat Amount')}</label>
              <input type="number" name="rate_amount" min="0"
                value={formData.rate_amount} onChange={handleChange} disabled={loading} />
            </div>
          )}

          <div className="form-full-width">
            <button type="submit" className="send" disabled={loading}>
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

      {addModal(showNewLevelModal, setShowNewLevelModal, lbl('Ajouter un Niveau','Add Level'), newLevel, setNewLevel, () => {
        if (newLevel.trim()) { setFormData(p=>({...p,level_id:`new_${newLevel.trim()}`})); setLevelSearch(newLevel.trim()); setSelectedLevel('new'); setShowNewLevelModal(false); setNewLevel(''); }
      })}
      {addModal(showNewSpecialityModal, setShowNewSpecialityModal, lbl('Ajouter une Filière','Add Speciality'), newSpeciality, setNewSpeciality, () => {
        if (newSpeciality.trim()) { setFormData(p=>({...p,speciality_id:`new_${newSpeciality.trim()}`})); setSpecialitySearch(newSpeciality.trim()); setSelectedSpeciality('new'); setShowNewSpecialityModal(false); setNewSpeciality(''); }
      })}
      {addModal(showNewSemesterModal, setShowNewSemesterModal, lbl('Ajouter un Semestre','Add Semester'), newSemester, setNewSemester, () => {
        if (newSemester.trim()) { setFormData(p=>({...p,semester:`new_${newSemester.trim()}`})); setSemesterSearch(newSemester.trim()); setSelectedSemester('new'); setShowNewSemesterModal(false); setNewSemester(''); }
      })}
      {addModal(showRenameSemesterModal, setShowRenameSemesterModal, lbl('Corriger le Semestre','Fix Semester'), renameSemesterValue, setRenameSemesterValue, handleRenameSemester)}

      {/* + Add New Teacher modal — two fields, so not the generic single-field addModal helper. */}
      {showNewTeacherModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Nouvel Enseignant','New Teacher')}</h3>
            <input type="text" className="modal-input" placeholder={lbl('Prénom','First name')}
              value={newTeacherFirstName} onChange={e => setNewTeacherFirstName(e.target.value)} autoFocus />
            <input type="text" className="modal-input" placeholder={lbl('Nom','Last name')}
              value={newTeacherLastName} onChange={e => setNewTeacherLastName(e.target.value)}
              style={{ marginTop: 8 }} />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => { setShowNewTeacherModal(false); setNewTeacherFirstName(''); setNewTeacherLastName(''); }}>{lbl('Annuler','Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleAddNewTeacher}>{lbl('Ajouter','Add')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UpdateCourse;