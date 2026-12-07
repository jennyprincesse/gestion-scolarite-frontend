// addnewteacher.js - TWO COLUMN LAYOUT
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewteacher.css';

function AddTeachers() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    contact: '',
    course_id: '',
    academic_year: '',
    create_new_course: false,
    course_name: '',
    course_code: '',
    credit: '',
    semester: '',
    level_id: '',
    speciality_id: ''
  });

  const [courses, setCourses] = useState([]);
  const [levels, setLevels] = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [currentAcademicYear, setCurrentAcademicYear] = useState('');
  
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  
  const [showNewLevelModal, setShowNewLevelModal] = useState(false);
  const [showNewSpecialityModal, setShowNewSpecialityModal] = useState(false);
  const [showNewSemesterModal, setShowNewSemesterModal] = useState(false);
  
  const [newLevel, setNewLevel] = useState('');
  const [newSpeciality, setNewSpeciality] = useState('');
  const [newSemester, setNewSemester] = useState('');
  
  const [courseSearch, setCourseSearch] = useState('');
  const [levelSearch, setLevelSearch] = useState('');
  const [specialitySearch, setSpecialitySearch] = useState('');
  const [semesterSearch, setSemesterSearch] = useState('');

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

  const fetchCourses = useCallback(async () => {
    try {
      let url = 'http://localhost:8000/api/Courses/all/';
      if (currentAcademicYear) {
        const yearValue = currentAcademicYear.split('-')[0];
        url += `?year=${yearValue}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setCourses(data.courses);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  }, [currentAcademicYear]);

  // FIX: was '/api/Courses/levels-dropdown/' — a Courses-only endpoint,
  // inconsistent with Student/Teacher/Grade/Fee. Now uses the shared
  // master endpoint like every other module.
  const fetchLevels = useCallback(async () => {
    try {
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

  // FIX: was '/api/Courses/specialities-dropdown/' — same issue as levels above.
  const fetchSpecialities = useCallback(async () => {
    try {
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

  const loadAllDropdowns = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchCourses(),
        fetchLevels(),
        fetchSpecialities(),
        fetchSemesters()
      ]);
    } catch (error) {
      console.error('Error loading dropdowns:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchCourses, fetchLevels, fetchSpecialities, fetchSemesters]);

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

  const handleCourseSelect = useCallback((e) => {
    const courseId = e.target.value;
    setSelectedCourse(courseId);
    
    if (courseId === 'create_new') {
      setFormData(prev => ({ ...prev, create_new_course: true, course_id: '' }));
      setSelectedCourse('');
    } else if (courseId) {
      setFormData(prev => ({ ...prev, course_id: courseId, create_new_course: false }));
      const course = courses.find(c => c.id === parseInt(courseId));
      setCourseSearch(course ? course.name : '');
    } else {
      setFormData(prev => ({ ...prev, course_id: '', create_new_course: false }));
      setCourseSearch('');
    }
  }, [courses]);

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
    } else if (specialityId === 'add_new') {
      setShowNewSpecialityModal(true);
      setSelectedSpeciality('');
    } else {
      setFormData(prev => ({ ...prev, speciality_id: '' }));
      setSpecialitySearch('');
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

  const handleAddNewLevel = useCallback(() => {
    if (!newLevel.trim()) {
      alert(lbl('Veuillez entrer un nom de niveau', 'Please enter a level name'));
      return;
    }

    if (!/^\d+$/.test(newLevel.trim())) {
      alert(lbl('Le niveau doit être un nombre (ex: 1, 2, 3) — les lettres ne sont pas autorisées.', 'Level must be a number (e.g. 1, 2, 3) — letters are not allowed.'));
      return;
    }

    if (checkIfExists(levels, newLevel)) {
      alert(lbl('Ce niveau existe déjà ! Veuillez le sélectionner dans la liste.', 'This level already exists! Please select it from the dropdown.'));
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

  const [newSpecialityCode, setNewSpecialityCode] = useState('');

  const handleAddNewSpeciality = useCallback(() => {
    if (!newSpeciality.trim()) {
      alert(lbl('Veuillez entrer un nom de filière', 'Please enter a speciality name'));
      return;
    }

    // FIX (#1): a speciality code is now required here too, exactly like
    // addnewcourse.js / addnewstudent.js — without it, this speciality
    // would end up with a blank code, breaking matricule generation for
    // any student registered under it later.
    if (!newSpecialityCode.trim()) {
      alert(lbl('Veuillez entrer un code de filière (ex: GL, INFO) — requis pour générer les matricules des étudiants.', 'Please enter a speciality code (e.g. GL, INFO) — it is required and used to generate student matricules.'));
      return;
    }

    if (checkIfExists(specialities, newSpeciality)) {
      alert(lbl('Cette filière existe déjà ! Veuillez la sélectionner dans la liste.', 'This speciality already exists! Please select it from the dropdown.'));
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

    if (!/^\d+$/.test(newSemester.trim())) {
      alert(lbl('Le semestre doit être un nombre (ex: 1, 2) — les lettres ne sont pas autorisées.', 'Semester must be a number (e.g. 1, 2) — letters are not allowed.'));
      return;
    }

    if (checkIfExists(semesters, newSemester)) {
      alert(lbl('Ce semestre existe déjà ! Veuillez le sélectionner dans la liste.', 'This semester already exists! Please select it from the dropdown.'));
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

  const filteredCourses = courses.filter(course =>
    course.name.toLowerCase().includes(courseSearch.toLowerCase())
  );

  const filteredLevels = levels.filter(level =>
    level.name.toLowerCase().includes(levelSearch.toLowerCase())
  );

  const filteredSpecialities = specialities.filter(spec =>
    spec.name.toLowerCase().includes(specialitySearch.toLowerCase())
  );

  const filteredSemesters = semesters.filter(sem =>
    sem.name.toLowerCase().includes(semesterSearch.toLowerCase())
  );

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    if (name === 'contact') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 9);
      setFormData(prev => ({ ...prev, contact: digitsOnly }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    if (!formData.first_name || !formData.last_name || !formData.contact) {
      setMessage({ 
        text: lbl('❌ Veuillez remplir tous les champs requis', '❌ Please fill all required fields'), 
        type: 'error' 
      });
      setLoading(false);
      return;
    }

    if (formData.contact.length !== 9) {
      setMessage({
        text: lbl('❌ Le contact doit contenir exactement 9 chiffres', '❌ Contact must be exactly 9 digits'),
        type: 'error'
      });
      setLoading(false);
      return;
    }

    if (!currentAcademicYear) {
      setMessage({ 
        text: lbl('❌ Veuillez d\'abord sélectionner une année académique en haut de la page', '❌ Please select an academic year from the header first'), 
        type: 'error' 
      });
      setLoading(false);
      return;
    }

    // FIX: assigning a course used to be entirely optional — a teacher
    // could be created with no course at all. Now it's mandatory: either
    // an existing course must be selected, or "create new course" must be
    // filled in. (Courses themselves can still be created without a
    // teacher — that stays optional, since a teacher can be assigned to a
    // course later from viewcourse.js.)
    if (!formData.create_new_course && !formData.course_id) {
      setMessage({
        text: lbl('❌ Vous devez assigner un cours à cet enseignant — sélectionnez un cours existant ou créez-en un nouveau.', '❌ You must assign a course to this teacher — select an existing course or create a new one.'),
        type: 'error'
      });
      setLoading(false);
      return;
    }

    let courseIdToAssign = formData.course_id;

    if (formData.create_new_course) {
      if (!formData.course_name || !formData.course_code || !formData.credit || !formData.semester || !formData.level_id || !formData.speciality_id) {
        setMessage({ 
          text: lbl('❌ Veuillez remplir tous les champs du cours', '❌ Please fill all course fields'), 
          type: 'error' 
        });
        setLoading(false);
        return;
      }

      const courseData = {
        name: formData.course_name,
        credit: formData.credit,
        course_code: formData.course_code,
        semester: formData.semester,
        level_id: formData.level_id,
        speciality_id: formData.speciality_id,
        new_speciality_code: formData.new_speciality_code || '',
        academic_year: currentAcademicYear
      };

      try {
        const courseResponse = await fetch('http://localhost:8000/api/Courses/add/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(courseData)
        });
        const courseResult = await courseResponse.json();

        if (courseResult.success) {
          courseIdToAssign = courseResult.course_id;
          setMessage({ text: lbl('✅ Cours créé avec succès !', '✅ Course created successfully!'), type: 'success' });
        } else {
          setMessage({ 
            text: `${lbl('❌ Erreur lors de la création du cours', '❌ Error creating course')}: ${courseResult.error}`, 
            type: 'error' 
          });
          setLoading(false);
          return;
        }
      } catch (error) {
        setMessage({ 
          text: lbl('❌ Erreur lors de la création du cours. Veuillez réessayer.', '❌ Error creating course. Please try again.'), 
          type: 'error' 
        });
        setLoading(false);
        return;
      }
    }

    try {
      const teacherData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        contact: formData.contact,
        course_id: courseIdToAssign,
        academic_year: currentAcademicYear,
        actor_role: localStorage.getItem('userRole') || '',
        actor_username: localStorage.getItem('user') || ''
      };

      const response = await fetch('http://localhost:8000/api/Teachers/add/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teacherData)
      });

      const data = await response.json();

      if (data.success) {
        setMessage({ 
          text: formData.create_new_course
            ? lbl('✅ Enseignant ajouté et cours créé avec succès !', '✅ Teacher added and course created successfully!')
            : lbl('✅ Enseignant ajouté avec succès !', '✅ Teacher added successfully!'), 
          type: 'success' 
        });
        
        setFormData({
          first_name: '',
          last_name: '',
          contact: '',
          course_id: '',
          academic_year: currentAcademicYear,
          create_new_course: false,
          course_name: '',
          course_code: '',
          credit: '',
          semester: '',
          level_id: '',
          speciality_id: ''
        });
        
        setSelectedCourse('');
        setSelectedLevel('');
        setSelectedSpeciality('');
        setSelectedSemester('');
        setCourseSearch('');
        setLevelSearch('');
        setSpecialitySearch('');
        setSemesterSearch('');
        
        await loadAllDropdowns();
        
        setTimeout(() => {
          setMessage({ text: '', type: '' });
        }, 3000);
      } else {
        setMessage({ 
          text: `${lbl('❌ Erreur', '❌ Error')}: ${data.error}`, 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Submission error:', error);
      setMessage({ 
        text: lbl('❌ Impossible de se connecter au serveur. Vérifiez que Django est lancé.', '❌ Cannot connect to server. Make sure Django is running.'), 
        type: 'error' 
      });
    } finally {
      setLoading(false);
    }
  }, [formData, loadAllDropdowns, currentAcademicYear]);

  return (
    <div className="registration">
      <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
        {/* Back arrow (item #1) */}
        <button type="button" onClick={() => navigate(-1)}
          style={{ position:'absolute', top:12, left:14, background:'none', border:'none', color:'white', fontSize:20, cursor:'pointer', zIndex:11 }}
          title={t('back') || 'Back'}>
          ←
        </button>
        <h2>{lbl('Ajouter un Nouvel Enseignant', 'Add New Teacher')}</h2>
        
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
        
        <div className="form-grid">
          {/* First Name - Column 1 */}
          <div className="form-group">
            <label htmlFor="first_name">{lbl('Prénom', 'First Name')} *</label>
            <input 
              type="text" 
              id="first_name" 
              name="first_name"
              value={formData.first_name}
              onChange={handleChange}
              placeholder={lbl('Entrer le prénom', 'Enter first name')} 
              required 
              disabled={loading}
            />
          </div>
          
          {/* Last Name - Column 2 */}
          <div className="form-group">
            <label htmlFor="last_name">{lbl('Nom', 'Last Name')} *</label>
            <input 
              type="text" 
              id="last_name" 
              name="last_name"
              value={formData.last_name}
              onChange={handleChange}
              placeholder={lbl('Entrer le nom', 'Enter last name')} 
              required 
              disabled={loading}
            />
          </div>
          
          {/* Contact - Full Width */}
          <div className="form-full-width">
            <label htmlFor="contact">{lbl('Entrer le contact', 'Enter contact')} *</label>
            <input 
              type="tel" 
              id="contact" 
              name="contact"
              value={formData.contact}
              onChange={handleChange}
              maxLength={9}
              pattern="[0-9]{9}"
              required 
              disabled={loading}
            />
          </div>
          
          {/* Academic Year - Full Width */}
          <div className="form-full-width">
            <label htmlFor="academic_year">{t('academicYear')} *</label>
            <input 
              type="text" 
              id="academic_year" 
              name="academic_year"
              value={currentAcademicYear || lbl('Sélectionner l\'année en haut de la page', 'Select year from header')}
              readOnly
              disabled={loading}
              className="academic-year-display"
            />
          </div>
          
          {/* Course Selection - Full Width */}
          <div className="form-full-width">
            <div className="dropdown-group">
              <label htmlFor="course">{lbl('Assigner un Cours', 'Assign Course')} *</label>
              <div className="dropdown-container">
                <div className="search-dropdown">
                  <input
                    type="text"
                    className="search-input"
                    placeholder={lbl('Rechercher un cours existant...', 'Search existing course...')}
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    disabled={loading}
                  />
                  <select 
                    className="dropdown-select"
                    value={selectedCourse}
                    onChange={handleCourseSelect}
                    disabled={loading}
                  >
                    <option value="">{lbl('-- Sélectionner un cours existant --', '-- Select Existing Course --')}</option>
                    {filteredCourses.map(course => (
                      <option key={course.id} value={course.id}>
                        {course.course_code} - {course.name} ({course.credit} {t('credits') || 'credits'})
                      </option>
                    ))}
                  </select>
                </div>
                {/* FIX (item #2): "Or Create New Course" used to be an option
                    buried inside this select — the person had to open the
                    dropdown first just to find it, and the button to reveal
                    the new-course form was never visible on its own. Same
                    "+ Add" button pattern used for Speciality/Level
                    elsewhere in the app: always visible right here, right
                    below the Academic Year field above it and right where
                    the form itself then appears, directly underneath. */}
                <button type="button" className="add-new-btn"
                  onClick={() => { setSelectedCourse(''); setFormData(prev => ({ ...prev, create_new_course: true, course_id: '' })); }}
                  disabled={loading}>
                  {lbl('+ Créer un Nouveau Cours', '+ Create New Course')}
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* New Course Section */}
        {formData.create_new_course && (
          <div className="new-course-section">
            {/* FIX (item #9, take 2): icon removed from this heading
                too — the person meant the icon that appears here,
                after clicking "Or Create New Course", not (only) the
                dropdown option itself. */}
            <h3>{lbl('Créer un Nouveau Cours', 'Create New Course')}</h3>
            {/* FIX (item #8): the semester / level / speciality pickers below used to be
                <select size="5"> list boxes — three small compressed boxes, each with its
                own scrollbar, on top of the page's main scrollbar. They are ordinary
                dropdowns now, so the only scrollbar left is the main form's. */}
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="course_code">{t('courseCode')} *</label>
                <input 
                  type="text" 
                  id="course_code" 
                  name="course_code"
                  value={formData.course_code}
                  onChange={handleChange}
                  placeholder={lbl('Entrer le code du cours', 'Enter course code')} 
                  disabled={loading}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="credit">{lbl('Crédit', 'Credit')} *</label>
                <input 
                  type="number" 
                  id="credit" 
                  name="credit"
                  value={formData.credit}
                  onChange={handleChange}
                  placeholder={lbl('Entrer les crédits', 'Enter credit hours')} 
                  disabled={loading}
                />
              </div>
              
              <div className="form-full-width">
                <label htmlFor="course_name">{t('courseName')} *</label>
                <input 
                  type="text" 
                  id="course_name" 
                  name="course_name"
                  value={formData.course_name}
                  onChange={handleChange}
                  placeholder={lbl('Entrer le nom du cours', 'Enter course name')} 
                  disabled={loading}
                />
              </div>
              
              {/* Semester Dropdown */}
              <div className="dropdown-group">
                <label htmlFor="semester">{t('semester')} *</label>
                <div className="dropdown-container">
                  <div className="search-dropdown">
                    <input
                      type="text"
                      className="search-input"
                      placeholder={lbl('Rechercher un semestre...', 'Search semester...')}
                      value={semesterSearch}
                      onChange={(e) => setSemesterSearch(e.target.value)}
                      disabled={loading}
                    />
                    <select 
                      className="dropdown-select"
                      value={selectedSemester}
                      onChange={handleSemesterSelect}
                      disabled={loading}
                    >
                      <option value="">{lbl('-- Sélectionner le semestre --', '-- Select Semester --')}</option>
                      {filteredSemesters.map(sem => (
                        <option key={sem.id} value={sem.id}>
                          {sem.name}
                        </option>
                      ))}
                      <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                        ➕ {lbl('Ajouter un Nouveau Semestre', 'Add New Semester')}
                      </option>
                    </select>
                  </div>
                  <button 
                    type="button" 
                    className="add-new-btn"
                    onClick={() => setShowNewSemesterModal(true)}
                    disabled={loading}
                  >
                    + {lbl('Ajouter un Nouveau Semestre', 'Add New Semester')}
                  </button>
                </div>
              </div>

              {/* Level Dropdown */}
              <div className="dropdown-group">
                <label htmlFor="level">{t('level')} *</label>
                <div className="dropdown-container">
                  <div className="search-dropdown">
                    <input
                      type="text"
                      className="search-input"
                      placeholder={lbl('Rechercher un niveau...', 'Search level...')}
                      value={levelSearch}
                      onChange={(e) => setLevelSearch(e.target.value)}
                      disabled={loading}
                    />
                    <select 
                      className="dropdown-select"
                      value={selectedLevel}
                      onChange={handleLevelSelect}
                      disabled={loading}
                    >
                      <option value="">{lbl('-- Sélectionner le niveau --', '-- Select Level --')}</option>
                      {filteredLevels.map(level => (
                        <option key={level.id} value={level.id}>
                          {level.name}
                        </option>
                      ))}
                      <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                        ➕ {lbl('Ajouter un Nouveau Niveau', 'Add New Level')}
                      </option>
                    </select>
                  </div>
                  <button 
                    type="button" 
                    className="add-new-btn"
                    onClick={() => setShowNewLevelModal(true)}
                    disabled={loading}
                  >
                    + {lbl('Ajouter un Nouveau Niveau', 'Add New Level')}
                  </button>
                </div>
              </div>

              {/* Speciality Dropdown */}
              <div className="dropdown-group">
                <label htmlFor="speciality">{t('speciality')} *</label>
                <div className="dropdown-container">
                  <div className="search-dropdown">
                    <input
                      type="text"
                      className="search-input"
                      placeholder={lbl('Rechercher une filière...', 'Search speciality...')}
                      value={specialitySearch}
                      onChange={(e) => setSpecialitySearch(e.target.value)}
                      disabled={loading}
                    />
                    <select 
                      className="dropdown-select"
                      value={selectedSpeciality}
                      onChange={handleSpecialitySelect}
                      disabled={loading}
                    >
                      <option value="">{lbl('-- Sélectionner la filière --', '-- Select Speciality --')}</option>
                      {filteredSpecialities.map(spec => (
                        <option key={spec.id} value={spec.id}>
                          {spec.name}
                        </option>
                      ))}
                      <option value="add_new" style={{ color: '#28a745', fontWeight: 'bold' }}>
                        ➕ {lbl('Ajouter une Nouvelle Filière', 'Add New Speciality')}
                      </option>
                    </select>
                  </div>
                  <button 
                    type="button" 
                    className="add-new-btn"
                    onClick={() => setShowNewSpecialityModal(true)}
                    disabled={loading}
                  >
                    + {lbl('Ajouter une Nouvelle Filière', 'Add New Speciality')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FIX (bug #8): submit button moved here, after the New Course
            Section, so it's always the LAST thing in the form and stays
            visible at the bottom whether or not "create new course" is
            expanded. It used to sit right after the course-selection
            field, ABOVE this section — so expanding the section pushed it
            out of view instead of appearing below it. */}
        <div className="form-full-width" style={{ padding: '0 45px 35px' }}>
          <button type="submit" className="send" disabled={loading}>
            {loading ? lbl('Ajout en cours...', 'Adding Teacher...') : lbl('Ajouter l\'Enseignant', 'Add Teacher')}
          </button>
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
              placeholder={lbl('Entrer le nom du niveau', 'Enter level name')}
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
              placeholder={lbl('Entrer le nom de la filière', 'Enter speciality name')}
              value={newSpeciality}
              onChange={(e) => setNewSpeciality(e.target.value)}
              autoFocus
            />
            {/* FIX (#1): code now required alongside the name */}
            <input
              type="text"
              className="modal-input"
              placeholder={lbl('Code de la filière (ex: GL, INFO) — requis', 'Speciality code (e.g. GL, INFO) — required')}
              value={newSpecialityCode}
              maxLength={4}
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
              placeholder={lbl('Entrer le semestre (ex: Semestre 1)', 'Enter semester (e.g., Semester 1)')}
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
    </div>
  );
}

export default AddTeachers;