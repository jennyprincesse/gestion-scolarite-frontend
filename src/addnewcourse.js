// addnewcourse.js - TWO COLUMN LAYOUT
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewcourse.css';

function AddCourses() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);
  const [formData, setFormData] = useState({
    name: '',
    credit: '',
    course_code: '',
    semester: '',
    level_id: '',
    speciality_id: '',
    academic_year: '',
    teacher_id: '',
    rate_type: 'FORFAITAIRE',
    hours: '',
    rate_amount: ''
  });

  const [levels, setLevels] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [currentAcademicYear, setCurrentAcademicYear] = useState('');
  
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');

  // NEW: Trunk/common course support — select MULTIPLE specialities at once
  const [isTrunkCourse, setIsTrunkCourse] = useState(false);
  const [selectedSpecialities, setSelectedSpecialities] = useState([]); // array of ids or "new_Name"
  const [newTrunkSpeciality, setNewTrunkSpeciality] = useState('');
  const [newTrunkSpecialityCode, setNewTrunkSpecialityCode] = useState('');
  
  const [showNewLevelModal, setShowNewLevelModal] = useState(false);
  const [showNewSpecialityModal, setShowNewSpecialityModal] = useState(false);
  const [showNewSemesterModal, setShowNewSemesterModal] = useState(false);
  // NEW (item #5): fix an existing semester in place from Add Course
  // too, not just Update Course.
  const [showRenameSemesterModal, setShowRenameSemesterModal] = useState(false);
  const [renameSemesterValue, setRenameSemesterValue] = useState('');
  const [showNewTeacherModal, setShowNewTeacherModal] = useState(false);
  
  const [newLevel, setNewLevel] = useState('');
  const [newSpeciality, setNewSpeciality] = useState('');
  const [newSpecialityCode, setNewSpecialityCode] = useState('');
  const [newSemester, setNewSemester] = useState('');
  const [newTeacherFirstName, setNewTeacherFirstName] = useState('');
  const [newTeacherLastName, setNewTeacherLastName] = useState('');
  const [newTeacherContact, setNewTeacherContact] = useState('');
  
  const [levelSearch, setLevelSearch] = useState('');
  const [specialitySearch, setSpecialitySearch] = useState('');
  // FIX (item #10): when picking an EXISTING speciality that has no
  // code yet, addnewcourse.js had no way at all to enter one — this
  // now mirrors RegisterStudent.js's behavior (fetch the current code,
  // show an editable field only when it's missing, and require it
  // before the course can be created).
  const [existingSpecCode, setExistingSpecCode] = useState(null);
  const [specialityCodeInput, setSpecialityCodeInput] = useState('');
  const [semesterSearch, setSemesterSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');

  useEffect(() => {
    const handleYearChange = (event) => {
      const year = event.detail.year;
      setCurrentAcademicYear(year);
      setFormData(prev => ({ ...prev, academic_year: year }));
    };
    
    window.addEventListener('academicYearChanged', handleYearChange);
    
    const savedYear = sessionStorage.getItem('selectedAcademicYear');
    if (savedYear) {
      setCurrentAcademicYear(savedYear);
      setFormData(prev => ({ ...prev, academic_year: savedYear }));
    }
    
    return () => {
      window.removeEventListener('academicYearChanged', handleYearChange);
    };
  }, []);

  const fetchLevels = useCallback(async () => {
    try {
      // FIX: was '/api/Courses/levels-dropdown/' — a Courses-only
      // endpoint, inconsistent with Student/Teacher/Grade/Fee.
      const response = await fetch('http://localhost:8000/api/Register/master/levels/');
      const data = await response.json();
      if (data.success) {
        const uniqueMap = new Map();
        data.levels.forEach(level => {
          const upperName = String(level.name).toUpperCase().trim();
          if (!uniqueMap.has(upperName)) {
            uniqueMap.set(upperName, {
              id: level.id,
              name: String(level.name).trim()
            });
          }
        });
        setLevels(Array.from(uniqueMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch (error) {
      console.error('Error loading levels:', error);
    }
  }, []);

  const fetchSpecialities = useCallback(async () => {
    try {
      // FIX: was '/api/Courses/specialities-dropdown/' — same issue as levels.
      const response = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await response.json();
      if (data.success) {
        const uniqueMap = new Map();
        data.specialities.forEach(spec => {
          const upperName = String(spec.name).toUpperCase().trim();
          if (!uniqueMap.has(upperName)) {
            uniqueMap.set(upperName, {
              id: spec.id,
              name: String(spec.name).trim()
            });
          }
        });
        setSpecialities(Array.from(uniqueMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch (error) {
      console.error('Error loading specialities:', error);
    }
  }, []);

  const fetchSemesters = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Courses/semesters-dropdown/');
      const data = await response.json();
      if (data.success) {
        const uniqueMap = new Map();
        data.semesters.forEach(sem => {
          const upperName = String(sem.name).toUpperCase().trim();
          if (!uniqueMap.has(upperName)) {
            uniqueMap.set(upperName, {
              id: sem.id,
              name: String(sem.name).trim()
            });
          }
        });
        setSemesters(Array.from(uniqueMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch (error) {
      console.error('Error loading semesters:', error);
    }
  }, []);

  const fetchTeachers = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/Teachers/allteachers/');
      const data = await response.json();
      if (data.success) {
        setTeachers(data.teachers);
      }
    } catch (error) {
      console.error('Error loading teachers:', error);
    }
  }, []);

  const loadAllDropdowns = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchLevels(),
        fetchSpecialities(),
        fetchSemesters(),
        fetchTeachers()
      ]);
    } catch (error) {
      console.error('Error loading dropdowns:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchLevels, fetchSpecialities, fetchSemesters, fetchTeachers]);

  useEffect(() => {
    loadAllDropdowns();
  }, [loadAllDropdowns]);

  const checkIfExists = useCallback((list, value) => {
    if (!value || !list || !Array.isArray(list)) return false;
    const searchValue = String(value).toUpperCase().trim();
    return list.some(item => {
      const itemValue = item.name ? String(item.name).toUpperCase().trim() : '';
      return itemValue === searchValue;
    });
  }, []);

  const handleLevelSelect = useCallback((e) => {
    const levelId = e.target.value;
    setSelectedLevel(levelId);
    
    if (levelId && levelId !== 'add_new') {
      const level = levels.find(l => l.id === parseInt(levelId));
      setFormData(prev => ({ ...prev, level_id: levelId }));
      setLevelSearch(level ? level.name : '');
    } else if (levelId === 'add_new') {
      setShowNewLevelModal(true);
      setSelectedLevel('');
    } else {
      setFormData(prev => ({ ...prev, level_id: '' }));
      setLevelSearch('');
    }
  }, [levels]);

  const handleSpecialitySelect = useCallback((e) => {
    const specialityId = e.target.value;
    setSelectedSpeciality(specialityId);
    
    if (specialityId && specialityId !== 'add_new') {
      const speciality = specialities.find(s => s.id === parseInt(specialityId));
      setFormData(prev => ({ ...prev, speciality_id: specialityId }));
      setSpecialitySearch(speciality ? speciality.name : '');
      // FIX (item #10): check whether this speciality already has a
      // code; if not, an editable field appears below so one can be
      // entered before the course is created.
      setSpecialityCodeInput('');
      fetch(`http://localhost:8000/api/Register/specialitycode/${specialityId}/`)
        .then(res => res.json())
        .then(data => setExistingSpecCode(data.code || ''))
        .catch(() => setExistingSpecCode(''));
    } else if (specialityId === 'add_new') {
      setShowNewSpecialityModal(true);
      setSelectedSpeciality('');
      setExistingSpecCode(null);
    } else {
      setFormData(prev => ({ ...prev, speciality_id: '' }));
      setSpecialitySearch('');
      setExistingSpecCode(null);
    }
  }, [specialities]);

  const handleSemesterSelect = useCallback((e) => {
    const semesterId = e.target.value;
    setSelectedSemester(semesterId);
    
    if (semesterId && semesterId !== 'add_new') {
      const semester = semesters.find(s => s.id === parseInt(semesterId));
      setFormData(prev => ({ ...prev, semester: semester ? semester.name : '' }));
      setSemesterSearch(semester ? semester.name : '');
    } else if (semesterId === 'add_new') {
      setShowNewSemesterModal(true);
      setSelectedSemester('');
    } else {
      setFormData(prev => ({ ...prev, semester: '' }));
      setSemesterSearch('');
    }
  }, [semesters]);

  const handleTeacherSelect = useCallback((e) => {
    const teacherId = e.target.value;
    setSelectedTeacher(teacherId);
    
    if (teacherId && teacherId !== 'add_new') {
      setFormData(prev => ({ ...prev, teacher_id: teacherId }));
      const teacher = teachers.find(t => t.id === parseInt(teacherId));
      setTeacherSearch(teacher ? teacher.name : '');
    } else if (teacherId === 'add_new') {
      setShowNewTeacherModal(true);
      setSelectedTeacher('');
    } else {
      setFormData(prev => ({ ...prev, teacher_id: '' }));
      setTeacherSearch('');
    }
  }, [teachers]);

  const handleAddNewLevel = useCallback(() => {
    if (!newLevel.trim()) {
      alert(lbl('Veuillez entrer un nom de niveau', 'Please enter a level name'));
      return;
    }

    // FIX (bug #5): a level must be numeric only (e.g. "1", "2", "3"),
    // never letters.
    if (!/^\d+$/.test(newLevel.trim())) {
      alert(lbl('Le niveau doit être un nombre (ex: 1, 2, 3) — les lettres ne sont pas autorisées.', 'Level must be a number (e.g. 1, 2, 3) — letters are not allowed.'));
      return;
    }

    if (checkIfExists(levels, newLevel)) {
      alert(lbl('Ce niveau existe déjà ! Veuillez le sélectionner dans le menu déroulant.', 'This level already exists! Please select it from the dropdown.'));
      setShowNewLevelModal(false);
      setNewLevel('');
      return;
    }

    setFormData(prev => ({ ...prev, level_id: `new_${newLevel.trim()}` }));
    setLevelSearch(newLevel.trim());
    setSelectedLevel('new');
    setShowNewLevelModal(false);
    setNewLevel('');
  }, [newLevel, levels, checkIfExists]);

  const handleAddNewSpeciality = useCallback(() => {
    if (!newSpeciality.trim()) {
      alert(lbl('Veuillez entrer un nom de filière', 'Please enter a speciality name'));
      return;
    }

    // FIX (bug #7): a speciality code is now required whenever a new
    // speciality is created — without one, matricule generation later has
    // no code to use (it silently falls back to "XX").
    if (!newSpecialityCode.trim()) {
      alert(lbl('Veuillez entrer un code de filière (ex: GL, INFO) — requis, utilisé pour générer les matricules des étudiants.', 'Please enter a speciality code (e.g. GL, INFO) — it is required and used to generate student matricules.'));
      return;
    }

    if (checkIfExists(specialities, newSpeciality)) {
      alert(lbl('Cette filière existe déjà ! Veuillez la sélectionner dans le menu déroulant.', 'This speciality already exists! Please select it from the dropdown.'));
      setShowNewSpecialityModal(false);
      setNewSpeciality('');
      setNewSpecialityCode('');
      return;
    }

    setFormData(prev => ({
      ...prev,
      speciality_id: `new_${newSpeciality.trim()}`,
      new_speciality_code: newSpecialityCode.trim().toUpperCase()
    }));
    setSpecialitySearch(newSpeciality.trim());
    setSelectedSpeciality('new');
    setShowNewSpecialityModal(false);
    setNewSpeciality('');
    setNewSpecialityCode('');
  }, [newSpeciality, newSpecialityCode, specialities, checkIfExists]);

  const handleAddNewSemester = useCallback(() => {
    if (!newSemester.trim()) {
      alert(lbl('Veuillez entrer un nom de semestre', 'Please enter a semester name'));
      return;
    }

    // FIX (bug #9): a semester must be numeric only (e.g. "1", "2"),
    // never letters.
    if (!/^\d+$/.test(newSemester.trim())) {
      alert(lbl('Le semestre doit être un nombre (ex: 1, 2) — les lettres ne sont pas autorisées.', 'Semester must be a number (e.g. 1, 2) — letters are not allowed.'));
      return;
    }

    if (checkIfExists(semesters, newSemester)) {
      alert(lbl('Ce semestre existe déjà ! Veuillez le sélectionner dans le menu déroulant.', 'This semester already exists! Please select it from the dropdown.'));
      setShowNewSemesterModal(false);
      setNewSemester('');
      return;
    }

    setFormData(prev => ({ ...prev, semester: `new_${newSemester.trim()}` }));
    setSemesterSearch(newSemester.trim());
    setSelectedSemester('new');
    setShowNewSemesterModal(false);
    setNewSemester('');
  }, [newSemester, semesters, checkIfExists]);

  // NEW (item #5): fix the selected semester in place (e.g. "10" typed
  // instead of "1") instead of creating a duplicate that would sit
  // unused. Updates the ONE existing row every course already points
  // to, so it's corrected everywhere immediately.
  // FIX (item #0.3 — warnings never bilingual): translate the known,
  // finite set of hardcoded-English backend error messages so a French
  // user actually sees French when the backend (not this form's own
  // validation) is what rejects something.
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
      [/Speciality code is required\.?/i, lbl('Le code de la filière est requis', 'Speciality code is required.')],
      [/Fill all required fields/i, lbl('Veuillez remplir tous les champs requis', 'Please fill all required fields')],
      [/Method not allowed/i, lbl('Action non autorisée', 'Method not allowed')],
    ];
    for (const [pattern, translated] of map) {
      if (pattern.test(msg)) return translated;
    }
    return msg;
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
      if (!data.success) { alert(`❌ ${translateBackendError(data.error)}`); return; }
      setSemesters(prev => prev.map(s => s.id === parseInt(selectedSemester) ? { ...s, name } : s));
      setSemesterSearch(name);
      setFormData(prev => ({ ...prev, semester: name }));
      setShowRenameSemesterModal(false);
      alert(lbl('✅ Semestre corrigé', '✅ Semester fixed'));
    } catch {
      alert('❌ ' + lbl('Impossible de contacter le serveur', 'Cannot connect to server'));
    }
  };

  const handleAddNewTeacher = useCallback(() => {
    if (!newTeacherFirstName.trim() || !newTeacherLastName.trim()) {
      alert(lbl("Veuillez entrer le prénom et le nom de l'enseignant", 'Please enter teacher first name and last name'));
      return;
    }

    setLoading(true);
    const addTeacher = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/Teachers/add/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: newTeacherFirstName.trim(),
            last_name: newTeacherLastName.trim(),
            contact: newTeacherContact.trim() || '0',
            course_id: null,
            academic_year: currentAcademicYear
          })
        });
        const data = await response.json();
        
        if (data.success) {
          alert(lbl("Enseignant ajouté avec succès ! Vous pouvez maintenant l'assigner à des cours.", 'Teacher added successfully! You can now assign them to courses.'));
          await fetchTeachers();
          setShowNewTeacherModal(false);
          setNewTeacherFirstName('');
          setNewTeacherLastName('');
          setNewTeacherContact('');
        } else {
          alert(lbl("Erreur lors de l'ajout de l'enseignant : ", 'Error adding teacher: ') + data.error);
        }
      } catch (error) {
        console.error('Error adding teacher:', error);
        alert(lbl('Impossible de contacter le serveur', 'Cannot connect to server'));
      } finally {
        setLoading(false);
      }
    };
    
    addTeacher();
  }, [newTeacherFirstName, newTeacherLastName, newTeacherContact, currentAcademicYear, fetchTeachers]);

  const filteredLevels = levels.filter(level =>
    level.name.toLowerCase().includes(levelSearch.toLowerCase())
  );

  const filteredSpecialities = specialities.filter(spec =>
    spec.name.toLowerCase().includes(specialitySearch.toLowerCase())
  );

  const filteredSemesters = semesters.filter(sem =>
    sem.name.toLowerCase().includes(semesterSearch.toLowerCase())
  );

  const filteredTeachers = teachers.filter(teacher =>
    teacher.name.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    const specialityMissing = isTrunkCourse
      ? selectedSpecialities.length === 0
      : !formData.speciality_id;

    if (!formData.name || !formData.credit || !formData.course_code || !formData.semester || !formData.level_id || specialityMissing || !formData.academic_year) {
      setMessage({ 
        text: isTrunkCourse
          ? '❌ ' + lbl('Veuillez sélectionner au moins une filière pour ce cours tronc commun', 'Please select at least one speciality for this trunk course')
          : '❌ ' + lbl('Veuillez remplir tous les champs requis', 'Please fill all required fields'), 
        type: 'error' 
      });
      setLoading(false);
      return;
    }

    // FIX (item #10): block submission if the chosen existing speciality
    // has no code and none was entered here — same rule as
    // RegisterStudent.js, since a codeless speciality breaks matricule
    // generation for every student registered under it later.
    if (!isTrunkCourse && existingSpecCode === '' && !specialityCodeInput.trim()) {
      setMessage({
        text: '❌ ' + lbl("Cette filière n'a pas encore de code. Entrez-le avant de créer le cours.", "This speciality has no code yet. Enter it before creating the course."),
        type: 'error'
      });
      setLoading(false);
      return;
    }

    if (!isTrunkCourse && existingSpecCode === '' && specialityCodeInput.trim()) {
      try {
        const codeRes = await fetch(`http://localhost:8000/api/Register/specialitycode/update/${formData.speciality_id}/`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: specialityCodeInput.trim().toUpperCase() })
        });
        const codeData = await codeRes.json();
        if (!codeData.success) {
          setMessage({ text: `❌ ${codeData.error}`, type: 'error' });
          setLoading(false);
          return;
        }
      } catch {
        setMessage({ text: '❌ ' + lbl('Impossible d\'enregistrer le code filière', 'Could not save the speciality code'), type: 'error' });
        setLoading(false);
        return;
      }
    }

    // NOTE: hours/rate_amount are optional — some course entries won't
    // have a payment rate set, and that's fine. No validation blocking
    // submission here anymore.

    try {
      const payload = isTrunkCourse
        ? { ...formData, speciality_ids: selectedSpecialities, speciality_id: undefined }
        : formData;

      const courseResponse = await fetch('http://localhost:8000/api/Courses/add/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const courseData = await courseResponse.json();

      if (courseData.success) {
        // FIX (item #7): remove the "(💰 amount F)" parenthetical
        // entirely — not important, and it carried an icon the person
        // asked to have removed.
        // FIX: the backend (/api/Courses/add/) already assigns the
        // teacher during course creation itself when teacher_id is
        // included in the payload (which it always is here, via
        // `...formData`). This function used to ALSO call a separate
        // /api/Teachers/assign-course/ endpoint right after — a second,
        // redundant assignment attempt for the same course+teacher,
        // which hit a duplicate-entry error and showed a false
        // "teacher assignment failed" message in red, even though the
        // teacher WAS correctly assigned by the first call. Removed.
        if (formData.teacher_id && formData.teacher_id !== '' && formData.teacher_id !== 'add_new') {
          setMessage({ 
            text: lbl("Cours ajouté et enseignant assigné avec succès !", "Course added and teacher assigned successfully!"), 
            type: 'success' 
          });
        } else {
          setMessage({ 
            text: `${lbl("Cours ajouté avec succès !", "Course added successfully!")} ${lbl("Vous pourrez assigner un enseignant plus tard.", "You can assign a teacher later.")}`, 
            type: 'success' 
          });
        }

        // FIX (item #7): redirect to the new course's View page instead
        // of just resetting the form and staying here, so it can
        // actually be reviewed right after creation.
        const newCourseId = courseData.course_id;
        setTimeout(() => {
          if (newCourseId) navigate(`/courses/view/${newCourseId}`);
        }, 900);
        
        setFormData({
          name: '',
          credit: '',
          course_code: '',
          semester: '',
          level_id: '',
          speciality_id: '',
          academic_year: currentAcademicYear,
          teacher_id: '',
          rate_type: 'FORFAITAIRE',
          hours: '',
          rate_amount: ''
        });
        
        setSelectedLevel('');
        setSelectedSpeciality('');
        setSelectedSemester('');
        setSelectedTeacher('');
        setLevelSearch('');
        setSpecialitySearch('');
        setSemesterSearch('');
        setTeacherSearch('');
        
        await loadAllDropdowns();
        
        setTimeout(() => {
          setMessage({ text: '', type: '' });
        }, 3000);
        
      } else {
        setMessage({ 
          text: `❌ ${lbl('Erreur', 'Error')}: ${translateBackendError(courseData.error) || lbl('Erreur inconnue', 'Unknown error')}`, 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Submission error:', error);
      setMessage({ 
        text: '❌ ' + lbl('Impossible de contacter le serveur. Vérifiez que Django est lancé.', 'Cannot connect to server. Make sure Django is running.'), 
        type: 'error' 
      });
    } finally {
      setLoading(false);
    }
  }, [formData, loadAllDropdowns, currentAcademicYear, isTrunkCourse, selectedSpecialities]);

  return (
    <div className="registration">
      <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
        {/* Back arrow (item #8) */}
        <button type="button" onClick={() => navigate(-1)}
          style={{ position:'absolute', top:12, left:14, background:'none', border:'none', color:'white', fontSize:20, cursor:'pointer', zIndex:11 }}
          title={t('back') || 'Back'}>
          ←
        </button>
        <h2>{lbl('Ajouter un Nouveau Cours', 'Add New Course')}</h2>
        
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
        
        <div className="form-grid">
          {/* Course Code - Column 1 */}
          <div className="form-group">
            <label htmlFor="course_code">{t('courseCode')} *</label>
            <input 
              type="text" 
              id="course_code" 
              name="course_code"
              value={formData.course_code}
              onChange={handleChange}
              required 
              disabled={loading}
            />
          </div>
          
          {/* Credit - Column 2 */}
          <div className="form-group">
            <label htmlFor="credit">{lbl('Crédit', 'Credit')} *</label>
            <input 
              type="number" 
              id="credit" 
              name="credit"
              value={formData.credit}
              onChange={handleChange}
              required 
              disabled={loading}
            />
          </div>
          
          {/* Course Name - Full Width */}
          <div className="form-full-width">
            <label htmlFor="name">{t('courseName')} *</label>
            <input 
              type="text" 
              id="name" 
              name="name"
              value={formData.name}
              onChange={handleChange}
              required 
              disabled={loading}
            />
          </div>
          
          {/* Teacher Dropdown - Column 1 */}
          <div className="dropdown-group">
            <label htmlFor="teacher">{t('assignTeacher')} ({lbl('Optionnel', 'Optional')})</label>
            <div className="dropdown-container">
              <div className="search-dropdown">
                <input
                  type="text"
                  className="search-input"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  disabled={loading}
                />
                {/* FIX (item #2): removed the leftover size="5" (its own
                    5-row scrollbar, same bug fixed elsewhere) and the
                    "add_new" option duplicating the dedicated "+ Ajouter
                    Enseignant" button right below — that button already
                    opens the same modal, so keeping both was redundant
                    and the option still had the icon an earlier request
                    asked to remove from this exact kind of entry. */}
                <select 
                  className="dropdown-select"
                  value={selectedTeacher}
                  onChange={handleTeacherSelect}
                  disabled={loading}
                >
                  <option value="">{lbl('-- Sélectionner un enseignant (optionnel) --', '-- Select Teacher (Optional) --')}</option>
                  {filteredTeachers.map(teacher => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} - {teacher.courses?.length || 0} courses assigned
                    </option>
                  ))}
                </select>
              </div>
              <button 
                type="button" 
                className="add-new-btn"
                onClick={() => setShowNewTeacherModal(true)}
                disabled={loading}
              >
                {lbl('+ Ajouter Enseignant', '+ Add New Teacher')}
              </button>
            </div>
          </div>
          
          {/* Semester Dropdown - Column 2 */}
          <div className="dropdown-group">
            <label htmlFor="semester">
              {t('semester')} *
              {/* FIX (item #0.4): small inline icon-button next to the
                  label instead of a separate full-width box below,
                  which read as an unrelated element. */}
              {selectedSemester && (
                <button type="button" title={lbl('Corriger ce semestre','Fix this semester')}
                  onClick={() => { setRenameSemesterValue(semesterSearch); setShowRenameSemesterModal(true); }}
                  disabled={loading}
                  style={{ marginLeft: 8, background:'none', border:'none', color:'#0f766e', cursor:'pointer', fontSize:13, padding:0, verticalAlign:'middle' }}>
                  ✏️ {lbl('Modifier','Update')}
                </button>
              )}
            </label>
            <div className="dropdown-container">
              <div className="search-dropdown">
                <input
                  type="text"
                  className="search-input"
                  value={semesterSearch}
                  onChange={(e) => setSemesterSearch(e.target.value)}
                  disabled={loading}
                />
                <select 
                  className="dropdown-select"
                  value={selectedSemester}
                  onChange={handleSemesterSelect}
                  disabled={loading}
                  size="5"
                >
                  <option value="">{lbl('-- Sélectionner le semestre --', '-- Select Semester --')}</option>
                  {filteredSemesters.map(sem => (
                    <option key={sem.id} value={sem.id}>
                      {sem.name}
                    </option>
                  ))}
                  <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                    ➕ {lbl('Ajouter un Semestre', 'Add New Semester')}
                  </option>
                </select>
              </div>
              <button 
                type="button" 
                className="add-new-btn"
                onClick={() => setShowNewSemesterModal(true)}
                disabled={loading}
              >
                {lbl('+ Ajouter Semestre', '+ Add New Semester')}
              </button>
            </div>
          </div>

          {/* Level Dropdown - Column 1 */}
          <div className="dropdown-group">
            <label htmlFor="level">{t('level')} *</label>
            <div className="dropdown-container">
              <div className="search-dropdown">
                <input
                  type="text"
                  className="search-input"
                  value={levelSearch}
                  onChange={(e) => setLevelSearch(e.target.value)}
                  disabled={loading}
                />
                <select 
                  className="dropdown-select"
                  value={selectedLevel}
                  onChange={handleLevelSelect}
                  disabled={loading}
                  size="5"
                >
                  <option value="">{lbl('-- Sélectionner le niveau --', '-- Select Level --')}</option>
                  {filteredLevels.map(level => (
                    <option key={level.id} value={level.id}>
                      {level.name}
                    </option>
                  ))}
                  <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                    ➕ {lbl('Ajouter un Niveau', 'Add New Level')}
                  </option>
                </select>
              </div>
              <button 
                type="button" 
                className="add-new-btn"
                onClick={() => setShowNewLevelModal(true)}
                disabled={loading}
              >
                {lbl('+ Ajouter Niveau', '+ Add New Level')}
              </button>
            </div>
          </div>

          {/* TRUNK COURSE TOGGLE — select multiple specialities at once */}
          <div className="form-full-width" style={{
            background: '#fef3c7', border: '2px solid #fbbf24', borderRadius: 10,
            padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4
          }}>
            <input
              type="checkbox"
              id="trunk_toggle"
              checked={isTrunkCourse}
              onChange={(e) => {
                setIsTrunkCourse(e.target.checked);
                setSelectedSpecialities([]);
                setFormData(prev => ({ ...prev, speciality_id: '' }));
                setSelectedSpeciality('');
              }}
              disabled={loading}
              style={{ width: 20, height: 20, cursor: 'pointer' }}
            />
            <label htmlFor="trunk_toggle" style={{ margin: 0, color: '#92400e', cursor: 'pointer', textTransform: 'none' }}>
              🔗 <strong>{lbl('Cours Tronc Commun', 'Common Course')}</strong>
            </label>
          </div>

          {/* Speciality — SINGLE select (normal course) */}
          {!isTrunkCourse && (
          <div className="dropdown-group">
            <label htmlFor="speciality">{t('speciality')} *</label>
            <div className="dropdown-container">
              <div className="search-dropdown">
                <input
                  type="text"
                  className="search-input"
                  value={specialitySearch}
                  onChange={(e) => setSpecialitySearch(e.target.value)}
                  disabled={loading}
                />
                <select 
                  className="dropdown-select"
                  value={selectedSpeciality}
                  onChange={handleSpecialitySelect}
                  disabled={loading}
                  size="5"
                >
                  <option value="">{lbl('-- Sélectionner la filière --', '-- Select Speciality --')}</option>
                  {filteredSpecialities.map(spec => (
                    <option key={spec.id} value={spec.id}>
                      {spec.name}
                    </option>
                  ))}
                  <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                    ➕ {lbl('Ajouter une Filière', 'Add New Speciality')}
                  </option>
                </select>
              </div>
              <button 
                type="button" 
                className="add-new-btn"
                onClick={() => setShowNewSpecialityModal(true)}
                disabled={loading}
              >
                {lbl('+ Ajouter Filière', '+ Add New Speciality')}
              </button>
            </div>
            {/* FIX (item #9): the speciality code field now appears as soon as
                a speciality is chosen — like in the student registration form.
                If the speciality already has a code it is shown (locked; change
                it from Manage Specialities); if it has none yet, the field is
                empty and REQUIRED before the course can be created. */}
            {selectedSpeciality && selectedSpeciality !== 'add_new' && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: existingSpecCode === '' ? '#b45309' : '#334155' }}>
                  {lbl('Code filière', 'Speciality code')}{existingSpecCode === '' ? ' *' : ''}
                </label>
                <input
                  type="text"
                  value={existingSpecCode ? existingSpecCode : specialityCodeInput}
                  readOnly={!!existingSpecCode || existingSpecCode === null}
                  maxLength={4}
                  placeholder={lbl('Code filière', 'Speciality code')}
                  onChange={(e) => setSpecialityCodeInput(e.target.value.toUpperCase())}
                  disabled={loading}
                  style={{ display: 'block', width: '100%', background: existingSpecCode ? '#f1f5f9' : undefined }}
                />
                {existingSpecCode === '' && (
                  <small style={{ color: '#b45309' }}>
                    {lbl("Cette filière n'a pas encore de code — entrez-le pour continuer.",
                         'This speciality has no code yet — enter it to continue.')}
                  </small>
                )}
              </div>
            )}
          </div>
          )}

          {/* Speciality — MULTI select (trunk/common course) */}
          {isTrunkCourse && (
          <div className="dropdown-group form-full-width">
            <label>{lbl('Filières * (sélectionner toutes celles qui suivent ce cours)', 'Specialities * (select all that follow this course)')}</label>
            <div style={{
              border: '2px solid #e2e8f0', borderRadius: 10, padding: 14,
              maxHeight: 200, overflowY: 'auto', background: 'white'
            }}>
              {specialities.map(spec => (
                <label key={spec.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 6px',
                  cursor: 'pointer', textTransform: 'none', fontWeight: 500, color: '#1e293b'
                }}>
                  <input
                    type="checkbox"
                    checked={selectedSpecialities.includes(spec.id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedSpecialities(prev => [...prev, spec.id]);
                      else setSelectedSpecialities(prev => prev.filter(id => id !== spec.id));
                    }}
                    disabled={loading}
                    style={{ width: 18, height: 18, cursor: 'pointer' }}
                  />
                  {spec.name}
                </label>
              ))}
            </div>

            {/* Allow adding a NEW speciality directly to the trunk course selection */}
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <input
                type="text"
                value={newTrunkSpeciality}
                onChange={(e) => setNewTrunkSpeciality(e.target.value)}
                disabled={loading}
                style={{ flex: 1, padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: 8, fontSize: 14 }}
              />
              <input
                type="text"
                value={newTrunkSpecialityCode}
                maxLength={4}
                placeholder={lbl('Code filière', 'Speciality code')}
                onChange={(e) => setNewTrunkSpecialityCode(e.target.value.toUpperCase())}
                disabled={loading}
                style={{ width: 100, padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: 8, fontSize: 14, textTransform: 'uppercase', fontWeight: 700 }}
              />
              <button
                type="button"
                className="add-new-btn"
                style={{ width: 'auto', padding: '0 18px' }}
                disabled={loading || !newTrunkSpeciality.trim() || !newTrunkSpecialityCode.trim()}
                onClick={() => {
                  const tag = `new_${newTrunkSpeciality.trim()}::${newTrunkSpecialityCode.trim()}`;
                  setSelectedSpecialities(prev => [...prev, tag]);
                  setNewTrunkSpeciality('');
                  setNewTrunkSpecialityCode('');
                }}
              >
                {lbl('+ Ajouter', '+ Add')}
              </button>
            </div>

            {selectedSpecialities.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedSpecialities.map((s, i) => {
                  const isNew = String(s).startsWith('new_');
                  const label = isNew ? String(s).replace('new_', '').split('::')[0] : (specialities.find(sp => sp.id === s)?.name || s);
                  return (
                    <span key={i} style={{
                      background: '#dcfce7', color: '#166534', padding: '4px 10px',
                      borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6
                    }}>
                      {isNew ? `🆕 ${label}` : label}
                      <button type="button" onClick={() => setSelectedSpecialities(prev => prev.filter(x => x !== s))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#166534', fontWeight: 'bold' }}>✕</button>
                    </span>
                  );
                })}
              </div>
            )}
            <small style={{ fontSize: 11, color: '#1e40af', marginTop: 8, display: 'block' }}>
              ✅ {lbl(
                `${selectedSpecialities.length} filière(s) sélectionnée(s) — le même cours sera ajouté à chacune`,
                `${selectedSpecialities.length} speciality(ies) selected — the same course will be added to each one`
              )}
            </small>
          </div>
          )}
          
          {/* NEW: Teacher payment — Taux Forfaitaire (flat, no calculation)
              or Taux Horaire (hours x rate/hour, auto-calculated). */}
          <div className="form-full-width">
            <label>{lbl('Mode de Rémunération', 'Payment Mode')} *</label>
            <div style={{ display: 'flex', gap: 16, marginTop: 6, marginBottom: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="rate_type"
                  value="FORFAITAIRE"
                  checked={formData.rate_type === 'FORFAITAIRE'}
                  onChange={handleChange}
                  disabled={loading}
                />
                {lbl('Taux Forfaitaire (montant fixe)', 'Flat Rate (fixed amount)')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="rate_type"
                  value="HORAIRE"
                  checked={formData.rate_type === 'HORAIRE'}
                  onChange={handleChange}
                  disabled={loading}
                />
                {lbl('Taux Horaire (heures × montant/heure)', 'Hourly Rate (hours × rate/hour)')}
              </label>
            </div>
          </div>

          {formData.rate_type === 'HORAIRE' ? (
            <>
              <div className="form-group">
                <label htmlFor="hours">{lbl("Nombre d'Heures", "Number of Hours")}</label>
                <input
                  type="number"
                  id="hours"
                  name="hours"
                  min="0"
                  step="0.5"
                  value={formData.hours}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
              <div className="form-group">
                <label htmlFor="rate_amount">{lbl('Montant par Heure', 'Rate per Hour')}</label>
                <input
                  type="number"
                  id="rate_amount"
                  name="rate_amount"
                  min="0"
                  value={formData.rate_amount}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
              <div className="form-full-width">
                <div style={{
                  background: '#eef2ff', border: '2px solid #6366f1', borderRadius: 8,
                  padding: '10px 16px', fontWeight: 700, color: '#3730a3', fontSize: 14
                }}>
                  {lbl("Total à payer à l'enseignant", 'Total to pay the teacher')} :{' '}
                  {(Number(formData.hours || 0) * Number(formData.rate_amount || 0)).toLocaleString()} F
                  <span style={{ fontWeight: 400, fontSize: 12, marginLeft: 8, color: '#4338ca' }}>
                    ({formData.hours || 0}h × {Number(formData.rate_amount || 0).toLocaleString()} F)
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="form-group form-full-width">
              <label htmlFor="rate_amount">{lbl('Montant Forfaitaire', 'Flat Amount')}</label>
              <input
                type="number"
                id="rate_amount"
                name="rate_amount"
                min="0"
                value={formData.rate_amount}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          )}

          {/* Academic Year - Full Width */}
          <div className="form-full-width">
            <label htmlFor="academic_year">{t('academicYear')} *</label>
            <input 
              type="text" 
              id="academic_year" 
              name="academic_year"
              value={currentAcademicYear || 'Select year from header'}
              readOnly
              disabled={loading}
              className="academic-year-display"
            />
          </div>
          <div className="form-full-width">
    <button type="submit" className="send" disabled={loading}>
      {loading ? lbl('Ajout en cours...', 'Adding Course...') : lbl('Ajouter le Cours', 'Add Course')}
    </button>
  </div>
        </div>
        
        
      </form>

      {/* Modals remain the same */}
      {showNewLevelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Ajouter un Nouveau Niveau', 'Add New Level')}</h3>
            <input
              type="text"
              className="modal-input"
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value)}
              autoFocus
            />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => {
                setShowNewLevelModal(false);
                setNewLevel('');
              }}>{lbl('Annuler', 'Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleAddNewLevel}>{lbl('Ajouter le Niveau', 'Add Level')}</button>
            </div>
          </div>
        </div>
      )}

      {showNewSpecialityModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Ajouter une Nouvelle Filière', 'Add New Speciality')}</h3>
            <input
              type="text"
              className="modal-input"
              value={newSpeciality}
              onChange={(e) => setNewSpeciality(e.target.value)}
              autoFocus
            />
            {/* FIX (bug #7): code is now required alongside the name */}
            <input
              type="text"
              className="modal-input"
              value={newSpecialityCode}
              maxLength={4}
              placeholder={lbl('Code filière', 'Speciality code')}
              onChange={(e) => setNewSpecialityCode(e.target.value.toUpperCase())}
              style={{ textTransform: 'uppercase', fontWeight: 700 }}
            />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => {
                setShowNewSpecialityModal(false);
                setNewSpeciality('');
                setNewSpecialityCode('');
              }}>{lbl('Annuler', 'Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleAddNewSpeciality}>{lbl('Ajouter la Filière', 'Add Speciality')}</button>
            </div>
          </div>
        </div>
      )}

      {showNewSemesterModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Ajouter un Nouveau Semestre', 'Add New Semester')}</h3>
            <input
              type="text"
              className="modal-input"
              value={newSemester}
              onChange={(e) => setNewSemester(e.target.value)}
              autoFocus
            />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => {
                setShowNewSemesterModal(false);
                setNewSemester('');
              }}>{lbl('Annuler', 'Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleAddNewSemester}>{lbl('Ajouter le Semestre', 'Add Semester')}</button>
            </div>
          </div>
        </div>
      )}

      {showRenameSemesterModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Corriger le Semestre', 'Fix Semester')}</h3>
            <input
              type="text"
              className="modal-input"
              value={renameSemesterValue}
              onChange={(e) => setRenameSemesterValue(e.target.value)}
              autoFocus
            />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => {
                setShowRenameSemesterModal(false);
                setRenameSemesterValue('');
              }}>{lbl('Annuler', 'Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleRenameSemester}>{lbl('Enregistrer', 'Save')}</button>
            </div>
          </div>
        </div>
      )}

      {showNewTeacherModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Ajouter un Nouvel Enseignant', 'Add New Teacher')}</h3>
            <input
              type="text"
              className="modal-input"
              value={newTeacherFirstName}
              onChange={(e) => setNewTeacherFirstName(e.target.value)}
              autoFocus
            />
            <input
              type="text"
              className="modal-input"
              value={newTeacherLastName}
              onChange={(e) => setNewTeacherLastName(e.target.value)}
            />
            <input
              type="tel"
              className="modal-input"
              value={newTeacherContact}
              onChange={(e) => setNewTeacherContact(e.target.value)}
            />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => {
                setShowNewTeacherModal(false);
                setNewTeacherFirstName('');
                setNewTeacherLastName('');
                setNewTeacherContact('');
              }}>{lbl('Annuler', 'Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleAddNewTeacher}>{lbl('Ajouter l\'Enseignant', 'Add Teacher')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddCourses;