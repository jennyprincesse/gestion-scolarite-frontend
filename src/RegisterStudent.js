// RegisterStudent.js — v4
// - No registration number field (auto-generated)
// - Speciality code asked inline when speciality selected
// - Contact = exactly 9 digits
// - Last diploma field added
// - Bilingual
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewstudent.css';

function RegisterStudent() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const [formData, setFormData] = useState({
    first_name: '', last_name: '', dob: '',
    level_id: '', speciality_id: '',
    contact: '', last_diploma: '',
    speciality_code: '',  // entered inline when speciality selected
    domain: '',            // NEW — entered inline right under speciality
    section: 'Francophone' // Anglophone or Francophone — structural, not UI language
  });

  const [levels, setLevels]             = useState([]);
  const [allLevels, setAllLevels]       = useState([]);
  const [specialities, setSpecialities] = useState([]);
  const [loading, setLoading]           = useState(false);
  const [message, setMessage]           = useState({ text: '', type: '' });
  const [contactError, setContactError] = useState('');

  const [selectedLevel, setSelectedLevel]         = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [showNewLevelModal, setShowNewLevelModal]       = useState(false);
  const [showNewSpecialityModal, setShowNewSpecialityModal] = useState(false);
  const [newLevel, setNewLevel]         = useState('');
  const [newSpeciality, setNewSpeciality] = useState('');
  const [newSpecialityCode, setNewSpecialityCode] = useState('');
  const [currentAcademicYear, setCurrentAcademicYear] = useState('');
  const [yearId, setYearId]             = useState('');
  const [existingCode, setExistingCode] = useState(''); // code already saved for selected speciality
  const [existingStudentStatus, setExistingStudentStatus] = useState(null); // {exists, matricule, complete}
  // NEW: list of domains already used, so the field behaves like a
  // dropdown-you-can-also-type-into (native <datalist>).
  const [existingDomains, setExistingDomains] = useState([]);
  // FIX (item #15): Domain is now a real dropdown (select from existing
  // or add a new one), same pattern as Speciality/Level, instead of a
  // free-text input with a barely-visible datalist suggestion.
  const [showNewDomainModal, setShowNewDomainModal] = useState(false);
  const [newDomain, setNewDomain] = useState('');

  // Academic year
  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setCurrentAcademicYear(saved);
    const handler = e => setCurrentAcademicYear(e.detail.year);
    window.addEventListener('academicYearChanged', handler);
    return () => window.removeEventListener('academicYearChanged', handler);
  }, []);

  useEffect(() => {
    if (!currentAcademicYear) return;
    const yv = currentAcademicYear.split('-')[0];
    fetch('http://localhost:8000/api/academic-years/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const f = d.years.find(y => String(y.raw_year || y.name) === yv);
          if (f) setYearId(f.id);
        }
      }).catch(() => {});
  }, [currentAcademicYear]);

  // Fetch specialities
  const fetchSpecialities = useCallback(async () => {
    try {
      // FIX: was '/api/Students/specialities-dropdown/' — Students-only
      // endpoint, inconsistent with the other modules. Now uses the
      // shared master endpoint.
      const res  = await fetch('http://localhost:8000/api/Register/master/specialities/');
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

  const fetchAllLevels = useCallback(async () => {
    try {
      // FIX: was '/api/Students/levels-dropdown/' — same issue as above.
      const res  = await fetch('http://localhost:8000/api/Register/master/levels/');
      const data = await res.json();
      if (data.success) {
        const unique = new Map();
        data.levels.forEach(l => {
          const key = l.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: l.id, name: l.name.trim() });
        });
        setAllLevels(Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch {}
  }, []);

  // NEW: fetch the list of domains already used across students, so the
  // Domain field can suggest them (still lets you type a brand new one).
  // NOTE FOR BACKEND: this expects an endpoint at
  // /api/Register/master/domains/ returning { success: true, domains: [...] }
  // — it doesn't exist yet, so this silently falls back to an empty
  // suggestion list until it's added.
  const fetchDomains = useCallback(async () => {
    try {
      const res  = await fetch('http://localhost:8000/api/Register/master/domains/');
      const data = await res.json();
      if (data.success) {
        setExistingDomains([...new Set(data.domains.map(d => (d.name || d).trim()).filter(Boolean))]);
      }
    } catch {}
  }, []);

  useEffect(() => { fetchSpecialities(); fetchAllLevels(); fetchDomains(); }, [fetchSpecialities, fetchAllLevels, fetchDomains]);

  // FIX (#5): as soon as first name, last name and DOB are all filled,
  // check if this student already exists and show a status badge
  // (red/blinking = last year not complete, green = complete). This is
  // purely informational — it never blocks registration either way.
  useEffect(() => {
    const { first_name, last_name, dob } = formData;
    if (!first_name.trim() || !last_name.trim() || !dob) {
      setExistingStudentStatus(null);
      return;
    }
    const t = setTimeout(() => {
      const params = new URLSearchParams({ first_name: first_name.trim(), last_name: last_name.trim(), dob });
      fetch(`http://localhost:8000/api/Register/check-existing/?${params.toString()}`)
        .then(r => r.json())
        .then(d => { if (d.success) setExistingStudentStatus(d.exists ? d : null); })
        .catch(() => setExistingStudentStatus(null));
    }, 500); // debounce so it doesn't fire on every keystroke
    return () => clearTimeout(t);
  }, [formData.first_name, formData.last_name, formData.dob]); // eslint-disable-line

  // When speciality selected, load its levels AND fetch existing code
  useEffect(() => {
    if (!formData.speciality_id || String(formData.speciality_id).startsWith('new_')) {
      setLevels([]); return;
    }
    // Load levels for this speciality
    const url = `http://localhost:8000/api/Fees/levels/?speciality_id=${formData.speciality_id}${yearId ? `&year_id=${yearId}` : ''}`;
    fetch(url)
      .then(r => r.json())
      .then(d => { if (d.success && d.levels.length > 0) setLevels(d.levels); else setLevels(allLevels); })
      .catch(() => setLevels(allLevels));

    // Fetch existing code for this speciality
    // FIX: URL had a stray hyphen ('speciality-code') that doesn't match
    // the actual registered route ('specialitycode', no hyphen — see
    // urls_register.py). Was silently 404ing.
    fetch(`http://localhost:8000/api/Register/specialitycode/${formData.speciality_id}/`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setExistingCode(d.code || '');
          setFormData(p => ({ ...p, speciality_code: d.code || '' }));
        }
      }).catch(() => {});
  }, [formData.speciality_id, yearId, allLevels]);

  const handleSpecialitySelect = (e) => {
    const id = e.target.value;
    if (id === 'add_new') { setShowNewSpecialityModal(true); return; }
    setSelectedSpeciality(id);
    setFormData(p => ({ ...p, speciality_id: id, level_id: '', speciality_code: '' }));
    setSelectedLevel('');
  };

  const handleLevelSelect = (e) => {
    const id = e.target.value;
    if (id === 'add_new') { setShowNewLevelModal(true); return; }
    setSelectedLevel(id);
    setFormData(p => ({ ...p, level_id: id }));
  };

  const handleAddNewSpeciality = () => {
    if (!newSpeciality.trim()) { alert(lang === 'fr' ? 'Entrez un nom de filière' : 'Enter a speciality name'); return; }
    if (!newSpecialityCode.trim()) { alert(lang === 'fr' ? 'Entrez le code de la filière' : 'Enter the speciality code'); return; }
    setFormData(p => ({
      ...p,
      speciality_id: `new_${newSpeciality.trim()}`,
      speciality_code: newSpecialityCode.trim().toUpperCase()
    }));
    setSelectedSpeciality('new');
    setShowNewSpecialityModal(false);
    setNewSpeciality(''); setNewSpecialityCode('');
  };

  const handleAddNewLevel = () => {
    if (!newLevel.trim()) { alert(lang === 'fr' ? 'Entrez un numéro de niveau' : 'Enter a level number'); return; }
    if (!/^\d+$/.test(newLevel.trim())) {
      alert(lang === 'fr' ? 'Le niveau doit être un nombre uniquement (ex: 1, 2, 3)' : 'Level must be a number only (e.g. 1, 2, 3)');
      return;
    }
    setFormData(p => ({ ...p, level_id: `new_${newLevel.trim()}` }));
    setSelectedLevel('new');
    setShowNewLevelModal(false);
    setNewLevel('');
  };

  // Contact: exactly 9 digits
  const handleContactChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 9);
    setFormData(p => ({ ...p, contact: val }));
    if (val.length > 0 && val.length !== 9) {
      setContactError(lang === 'fr' ? 'Le contact doit avoir exactement 9 chiffres' : 'Contact must be exactly 9 digits');
    } else {
      setContactError('');
    }
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(p => ({ ...p, [name]: value }));
  };

  // NOTE: search inputs removed (unnecessary extra step) — dropdowns now
  // always show the full list directly.
  const filteredSpecialities = specialities;
  const filteredLevels = (levels.length > 0 ? levels : allLevels);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!currentAcademicYear) {
      setMessage({ text: `❌ ${t('selectYearFirst')}`, type: 'error' }); return;
    }
    if (!formData.speciality_id || !formData.level_id) {
      setMessage({ text: `❌ ${t('selectSpecialityLevel')}`, type: 'error' }); return;
    }
    // FIX (item #10): if the selected speciality is an EXISTING one
    // that has no code saved yet, force the code to be entered now —
    // creating the student without it would leave the speciality
    // permanently without a code, breaking matricule generation later.
    const specialityIsExisting = formData.speciality_id && !String(formData.speciality_id).startsWith('new_');
    if (specialityIsExisting && !existingCode && !formData.speciality_code.trim()) {
      setMessage({
        text: lang === 'fr'
          ? "❌ Cette filière n'a pas encore de code. Veuillez entrer son code avant d'ajouter l'étudiant."
          : "❌ This speciality has no code yet. Please enter its code before adding the student.",
        type: 'error'
      });
      return;
    }
    if (formData.contact.length !== 9) {
      setMessage({ text: lang === 'fr' ? '❌ Contact doit avoir 9 chiffres exactement' : '❌ Contact must be exactly 9 digits', type: 'error' }); return;
    }
    setLoading(true);
    try {
      const res  = await fetch('http://localhost:8000/api/Register/register-student/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData, year_id: yearId, academic_year: currentAcademicYear,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({
          text: lang === 'fr'
            ? `✅ Étudiant inscrit ! Matricule : ${data.matricule}`
            : `✅ Student registered! Matricule: ${data.matricule}`,
          type: 'success'
        });
        setTimeout(() => navigate(`/fees/student/${data.student_id}`), 2000);
      } else {
        setMessage({ text: `❌ ${data.error}`, type: 'error' });
      }
    } catch {
      setMessage({ text: '❌ Cannot connect to server', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const lbl = {
    title:        lang === 'fr' ? 'Inscrire un Nouvel Étudiant' : 'Register New Student',
    firstName:    lang === 'fr' ? 'Prénom *' : 'First Name *',
    lastName:     lang === 'fr' ? 'Nom *' : 'Last Name *',
    dob:          lang === 'fr' ? 'Date de Naissance *' : 'Date of Birth *',
    contact:      lang === 'fr' ? 'Contact *' : 'Contact *',
    lastDiploma:  lang === 'fr' ? 'Dernier Diplôme *' : 'Last Diploma *',
    specCode:     lang === 'fr' ? 'Code Filière *' : 'Speciality Code *',
    specCodeHint: '',
    specCodeSaved:lang === 'fr' ? 'Code déjà enregistré pour cette filière' : 'Code already saved for this speciality',
    domain:       lang === 'fr' ? 'Domaine' : 'Domain',
    domainPlaceholder: '',
    year:         lang === 'fr' ? 'Année Académique' : 'Academic Year',
    yearHint:     '',
    register:     lang === 'fr' ? '✅ Inscrire l\'Étudiant' : '✅ Register Student',
    registering:  lang === 'fr' ? 'Inscription...' : 'Registering...',
    cancel:       lang === 'fr' ? 'Annuler' : 'Cancel',
    addSpec:      lang === 'fr' ? '+ Ajouter une Filière' : '+ Add New Speciality',
    addLevel:     lang === 'fr' ? '+ Ajouter un Niveau' : '+ Add New Level',
    specName:     lang === 'fr' ? 'Nom de la filière' : 'Speciality name',
    specCode2:    lang === 'fr' ? 'Code filière' : 'Speciality code',
    levelName:    lang === 'fr' ? 'Nom du niveau' : 'Level name',
    save:         lang === 'fr' ? 'Sauvegarder' : 'Save',
    selectSpec:   lang === 'fr' ? '— Sélectionner la Filière —' : '— Select Speciality —',
    selectLevel:  lang === 'fr' ? '— Sélectionner le Niveau —' : '— Select Level —',
    diplomaEx:    lang === 'fr' ? 'Ex: Baccalauréat, BEPC, Probatoire...' : 'e.g. Baccalaureate, BEPC, A-Level...',
  };

  return (
    <div className="registration">
      <form onSubmit={handleSubmit}>
        <h2>{lbl.title}</h2>

        {message.text && (
          <div className={`message ${message.type}`} style={{ fontSize: 15, padding: '14px 20px' }}>
            {message.text}
          </div>
        )}

        <div className="form-grid">

          {/* Academic year — read only */}
          <div className="form-group form-full-width">
            <label>{lbl.year}</label>
            <input value={currentAcademicYear || (lang === 'fr' ? 'Non défini' : 'Not set')}
              readOnly className="academic-year-display" />
            <small className="auto-year-hint">{lbl.yearHint}</small>
          </div>

          {/* First name */}
          <div className="form-group">
            <label>{lbl.firstName}</label>
            <input type="text" name="first_name" value={formData.first_name}
              onChange={handleChange} placeholder={lbl.firstName.replace(' *','')} required disabled={loading} />
          </div>

          {/* Last name */}
          <div className="form-group">
            <label>{lbl.lastName}</label>
            <input type="text" name="last_name" value={formData.last_name}
              onChange={handleChange} placeholder={lbl.lastName.replace(' *','')} required disabled={loading} />
          </div>

          {/* DOB */}
          <div className="form-group">
            <label>{lbl.dob}</label>
            {/* FIX (item #7): a native <input type="date"> does not accept a
                real `placeholder` — Chrome/Edge always show the format hint
                in the OS locale regardless of any attribute here, no matter
                the app's own language. `lang` is added for the browsers that
                DO honor it (Firefox), and a small always-correct hint text
                is shown underneath as the reliable, guaranteed-language
                fallback for every browser. */}
            <input type="date" name="dob" value={formData.dob} lang={lang}
              onChange={handleChange} required disabled={loading} />
            <small style={{ color: '#64748b', fontSize: 11 }}>
              {lang === 'fr' ? 'Format : JJ/MM/AAAA' : 'Format: MM/DD/YYYY'}
            </small>
          </div>

          {/* FIX (#5): informational status badge — never blocks registration */}
          {existingStudentStatus && existingStudentStatus.exists && (
            <div className="form-group form-full-width">
              {existingStudentStatus.complete ? (
                <div style={{
                  background: '#dcfce7', color: '#166534', border: '2px solid #16a34a',
                  borderRadius: 10, padding: '10px 16px', fontWeight: 700, fontSize: 13,
                  textAlign: 'center'
                }}>
                  ✅ {lang === 'fr'
                    ? `Terminé — matricule ${existingStudentStatus.matricule} (dernière année à jour)`
                    : `Finished — matricule ${existingStudentStatus.matricule} (last year up to date)`}
                </div>
              ) : (
                <div style={{
                  background: '#fee2e2', color: '#991b1b', border: '2px solid #dc2626',
                  borderRadius: 10, padding: '10px 16px', fontWeight: 700, fontSize: 13,
                  textAlign: 'center', animation: 'blinkRed 1s infinite'
                }}>
                  ⚠️ {lang === 'fr'
                    ? `Étudiant non complet — matricule ${existingStudentStatus.matricule} (pension et/ou pièces manquantes l'année dernière). Vous pouvez tout de même l'inscrire.`
                    : `Student not complete — matricule ${existingStudentStatus.matricule} (pension and/or items missing last year). You can still register them.`}
                  <style>{`@keyframes blinkRed { 0%,100% { opacity:1; } 50% { opacity:0.45; } }`}</style>
                </div>
              )}
            </div>
          )}

          {/* Contact — exactly 9 digits */}
          <div className="form-group">
            <label>{lbl.contact}</label>
            <input type="tel" name="contact" value={formData.contact}
              onChange={handleContactChange}
              placeholder=""
              maxLength={9}
              pattern="[0-9]{9}"
              required disabled={loading} />
            {contactError && (
              <small style={{ color:'#ef4444', fontSize:11, marginTop:4, display:'block' }}>
                {contactError}
              </small>
            )}
          </div>

          {/* Last diploma */}
          <div className="form-group form-full-width">
            <label>{lbl.lastDiploma}</label>
            <input type="text" name="last_diploma" value={formData.last_diploma}
              onChange={handleChange}
              placeholder=""
              required disabled={loading} />
          </div>

          {/* Speciality dropdown */}
          <div className="dropdown-group">
            <label>{t('speciality')} *</label>
            <div className="dropdown-container">
              <select className="dropdown-select" value={selectedSpeciality}
                onChange={handleSpecialitySelect} disabled={loading} size="5">
                <option value="">{lbl.selectSpec}</option>
                {filteredSpecialities.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>
                  {lbl.addSpec}
                </option>
              </select>
              <button type="button" className="add-new-btn"
                onClick={() => setShowNewSpecialityModal(true)} disabled={loading}>
                {lbl.addSpec}
              </button>
            </div>
          </div>

          {/* Domain — now a real dropdown + "Add new" pattern, matching
              Speciality/Level: either select an existing domain, or add
              a brand-new one via the modal. */}
          <div className="dropdown-group">
            <label>{lbl.domain}</label>
            <div className="dropdown-container">
              <select className="dropdown-select"
                value={formData.domain}
                onChange={e => {
                  if (e.target.value === 'add_new') { setShowNewDomainModal(true); return; }
                  setFormData(p => ({ ...p, domain: e.target.value }));
                }}
                disabled={loading}>
                <option value="">{lang === 'fr' ? '— Sélectionner —' : '— Select —'}</option>
                {existingDomains.map((d, i) => <option key={i} value={d}>{d}</option>)}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>
                  {lang === 'fr' ? '+ Ajouter un nouveau domaine' : '+ Add new domain'}
                </option>
              </select>
              <button type="button" className="add-new-btn"
                onClick={() => setShowNewDomainModal(true)} disabled={loading}>
                {lang === 'fr' ? '+ Ajouter' : '+ Add'}
              </button>
            </div>
          </div>

          {/* Speciality code — shown right after speciality is selected */}
          {formData.speciality_id && (
            <div className="form-group">
              <label>{lbl.specCode}</label>
              <input type="text" name="speciality_code"
                value={formData.speciality_code}
                onChange={e => setFormData(p => ({ ...p, speciality_code: e.target.value.toUpperCase() }))}
                placeholder={lang === 'fr' ? 'Code de la filière' : 'Speciality code'}
                maxLength={6}
                style={{
                  fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2,
                  borderColor: existingCode ? '#0f766e' : '#e2e8f0'
                }}
                disabled={loading} />
              {/* FIX (item #15): removed the "✅ Code already saved for
                  this speciality: GL" hint and its icon entirely. */}
            </div>
          )}

          {/* Level dropdown */}
          <div className="dropdown-group">
            <label>{t('level')} *</label>
            <div className="dropdown-container">
              <select className="dropdown-select" value={selectedLevel}
                onChange={handleLevelSelect}
                disabled={loading || !formData.speciality_id} size="5">
                <option value="">{lbl.selectLevel}</option>
                {filteredLevels.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
                <option value="add_new" style={{ color:'#0f766e', fontWeight:'bold' }}>
                  {lbl.addLevel}
                </option>
              </select>
              <button type="button" className="add-new-btn"
                onClick={() => setShowNewLevelModal(true)}
                disabled={loading || !formData.speciality_id}>
                {lbl.addLevel}
              </button>
            </div>
          </div>

          {/* Section — Anglophone / Francophone (structural, NOT the UI language) */}
          <div className="form-group form-full-width">
            <label>{lang === 'fr' ? 'Section *' : 'Section *'}</label>
            <div style={{ display:'flex', gap:14 }}>
              <label style={{
                flex:1, display:'flex', alignItems:'center', gap:8,
                padding:'12px 16px', border: formData.section === 'Francophone' ? '2px solid #0f766e' : '2px solid #e2e8f0',
                borderRadius:10, cursor:'pointer', background: formData.section === 'Francophone' ? '#f0fdfa' : 'white',
                fontWeight: 600, fontSize: 14, textTransform: 'none'
              }}>
                <input type="radio" name="section" value="Francophone"
                  checked={formData.section === 'Francophone'}
                  onChange={() => setFormData(p => ({ ...p, section: 'Francophone' }))}
                  disabled={loading} />
                🇫🇷 {lang === 'fr' ? 'Francophone' : 'Francophone'}
              </label>
              <label style={{
                flex:1, display:'flex', alignItems:'center', gap:8,
                padding:'12px 16px', border: formData.section === 'Anglophone' ? '2px solid #0f766e' : '2px solid #e2e8f0',
                borderRadius:10, cursor:'pointer', background: formData.section === 'Anglophone' ? '#f0fdfa' : 'white',
                fontWeight: 600, fontSize: 14, textTransform: 'none'
              }}>
                <input type="radio" name="section" value="Anglophone"
                  checked={formData.section === 'Anglophone'}
                  onChange={() => setFormData(p => ({ ...p, section: 'Anglophone' }))}
                  disabled={loading} />
                {/* FIX (item #1): was the UK flag emoji, replaced with
                    plain "EN" text as requested. */}
                EN {lang === 'fr' ? 'Anglophone' : 'Anglophone'}
              </label>
            </div>
            
          </div>

          {/* Submit */}
          <div className="form-full-width">
            <button type="submit" className="send"
              disabled={loading || !currentAcademicYear || formData.contact.length !== 9}>
              {loading ? lbl.registering : lbl.register}
            </button>
          </div>

          <div className="form-full-width" style={{ textAlign:'center' }}>
            <button type="button" onClick={() => navigate('/fees/overview')}
              style={{ background:'#6c757d', color:'white', border:'none',
                padding:'10px 30px', borderRadius:8, cursor:'pointer', fontSize:14, fontWeight:600 }}>
              {lbl.cancel}
            </button>
          </div>

        </div>
      </form>

      {/* New Speciality Modal */}
      {showNewSpecialityModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl.addSpec}</h3>
            <input type="text" className="modal-input"
              placeholder={lbl.specName}
              value={newSpeciality}
              onChange={e => setNewSpeciality(e.target.value)} autoFocus />
            <input type="text" className="modal-input"
              placeholder={lbl.specCode2}
              value={newSpecialityCode}
              onChange={e => setNewSpecialityCode(e.target.value.toUpperCase())}
              maxLength={6}
              style={{ fontWeight:700, letterSpacing:2, marginTop:8 }} />
            <small style={{ fontSize:11, color:'#1e40af', display:'block', marginBottom:12 }}>
              {lbl.specCodeHint}
            </small>
            <div className="modal-actions">
              <button className="modal-btn cancel"
                onClick={() => { setShowNewSpecialityModal(false); setNewSpeciality(''); setNewSpecialityCode(''); }}>
                {lbl.cancel}
              </button>
              <button className="modal-btn confirm" onClick={handleAddNewSpeciality}>
                {lbl.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Level Modal */}
      {showNewLevelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl.addLevel}</h3>
            <input type="number" className="modal-input"
              placeholder=""
              value={newLevel}
              min="1"
              onChange={e => setNewLevel(e.target.value.replace(/\D/g, ''))} autoFocus />
            <div className="modal-actions">
              <button className="modal-btn cancel"
                onClick={() => { setShowNewLevelModal(false); setNewLevel(''); }}>
                {lbl.cancel}
              </button>
              <button className="modal-btn confirm" onClick={handleAddNewLevel}>
                {lbl.save}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* New Domain Modal */}
      {showNewDomainModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lang === 'fr' ? '+ Ajouter un Nouveau Domaine' : '+ Add New Domain'}</h3>
            <input type="text" className="modal-input"
              placeholder={lang === 'fr' ? 'Nom du domaine' : 'Domain name'}
              value={newDomain}
              onChange={e => setNewDomain(e.target.value)} autoFocus />
            <div className="modal-actions">
              <button className="modal-btn cancel"
                onClick={() => { setShowNewDomainModal(false); setNewDomain(''); }}>
                {lbl.cancel}
              </button>
              <button className="modal-btn confirm" onClick={() => {
                const trimmed = newDomain.trim();
                if (!trimmed) return;
                if (!existingDomains.includes(trimmed)) {
                  setExistingDomains(prev => [...prev, trimmed]);
                }
                setFormData(p => ({ ...p, domain: trimmed }));
                setShowNewDomainModal(false);
                setNewDomain('');
              }}>
                {lbl.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegisterStudent;
