// updatestudent.js — SAME FORM AS RegisterStudent
// Student can change speciality mid-year here — matricule does NOT change
import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './addnewstudent.css';

function UpdateStudent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id }   = useParams();
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  const initialStudent = location.state?.student;
  // FIX (bug #9 root cause): the row handed over from allstudents.js /
  // studentbylevel.js / studentsbyspeciality.js never carried DOMAIN,
  // SPECIALITY_ID, LEVEL_ID or SPECIALITY_CODE — only display names. That
  // made this form guess those values by matching names client-side
  // instead of editing the real register row, and DOMAIN in particular
  // always started blank (so leaving it untouched then saving wiped out
  // whatever domain was already on file). We now always re-fetch the
  // full, authoritative record for this student right when the page
  // opens, so every field — including the one actually needed to save
  // to the correct academic year (YEAR_ID) — is real.
  const [originalStudent, setOriginalStudent] = useState(initialStudent || null);
  const [detailsLoading, setDetailsLoading] = useState(true);

  const [formData, setFormData] = useState({
    first_name:   initialStudent?.name?.split(' ')[0] || '',
    last_name:    initialStudent?.name?.split(' ').slice(1).join(' ') || '',
    dob:          initialStudent?.dob || '',
    contact:      String(initialStudent?.contact || ''),
    last_diploma: initialStudent?.last_diploma || '',
    // FIX (item #1/#2 — dropdown restored): Speciality/Level are a
    // dropdown of existing entries + an "Add New" button/modal below it
    // for creating one that doesn't exist yet — matching the original
    // UI, and removing the free-text "type to rename" ambiguity that
    // caused the "says updated but nothing changed" bug. Renaming an
    // existing speciality/level (fixing a typo for everyone who shares
    // it) now lives on its own dedicated screen (Manage Specialities &
    // Levels), which is the more correct place for an edit that affects
    // every student under it, not just the one being edited here.
    speciality_name: '',
    speciality_id_selected: '',
    level_name:      '',
    level_id_selected: '',
    speciality_code: '',
    domain:       ''
  });

  const [specialities, setSpecialities] = useState([]);
  const [allLevels, setAllLevels]       = useState([]);
  const [loading, setLoading]           = useState(false);
  const [message, setMessage]           = useState({ text:'', type:'' });
  const [contactError, setContactError] = useState('');

  const [existingCode, setExistingCode]               = useState('');
  const [yearId, setYearId]                           = useState('');
  const [selectedYear, setSelectedYear]               = useState('');
  // FIX: needed to know the CURRENT speciality/level id (not just the
  // name) so a rename call targets the right row, and so we can tell
  // "unchanged" apart from "needs to be created/renamed/reassigned".
  const [currentSpecialityId, setCurrentSpecialityId] = useState(null);
  const [currentLevelId, setCurrentLevelId]           = useState(null);
  // NEW: suggestion list for the Domain field (select-or-type, like on
  // the registration form).
  const [existingDomains, setExistingDomains]         = useState([]);
  // NEW: "+ Add New" modal state for Speciality/Level (restored, as
  // requested, alongside the dropdown below).
  const [showNewSpecialityModal, setShowNewSpecialityModal] = useState(false);
  const [newSpecialityName, setNewSpecialityName] = useState('');
  const [newSpecialityCode, setNewSpecialityCode] = useState('');
  const [showNewLevelModal, setShowNewLevelModal] = useState(false);
  const [newLevelName, setNewLevelName] = useState('');
  // NEW: "+ Add New Domain" modal state (Domain has no id/master
  // table — it's just a free-text value stored on the register row —
  // so "adding" one just means picking a new string and it becomes
  // immediately selectable).
  const [showNewDomainModal, setShowNewDomainModal] = useState(false);
  const [newDomainName, setNewDomainName] = useState('');
  // FIX (item #15): rename the current domain in place, for every
  // student sharing this speciality+level — same idea as fixing a
  // course's Semester, since a domain isn't personal to one student.
  const [showRenameDomainModal, setShowRenameDomainModal] = useState(false);
  const [renameDomainValue, setRenameDomainValue] = useState('');
  const [renamingDomain, setRenamingDomain] = useState(false);

  const handleRenameDomain = async () => {
    const name = renameDomainValue.trim();
    if (!name) return;
    const specId = formData.speciality_id_selected || currentSpecialityId;
    const levelId = formData.level_id_selected || currentLevelId;
    if (!specId || !levelId) return;
    setRenamingDomain(true);
    try {
      const res = await fetch('http://localhost:8000/api/Register/domain/rename/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speciality_id: specId, level_id: levelId, old_domain: formData.domain, new_domain: name })
      });
      const data = await res.json();
      if (data.success) {
        setExistingDomains(prev => prev.map(d => d === formData.domain ? name : d));
        setFormData(p => ({ ...p, domain: name }));
        setShowRenameDomainModal(false);
      } else {
        setMessage({ text: `❌ ${data.error}`, type: 'error' });
      }
    } catch {
      setMessage({ text: lbl('❌ Connexion impossible', '❌ Cannot connect'), type: 'error' });
    } finally {
      setRenamingDomain(false);
    }
  };

  // FIX (bug #9 root cause): fetch the authoritative record for this
  // student directly from the backend as soon as the page opens, instead
  // of relying only on the thin row passed via navigation state. This is
  // what actually carries the real YEAR_ID, DOMAIN, SPECIALITY_ID,
  // LEVEL_ID and SPECIALITY_CODE of the registration being edited, so
  // saving updates that exact row rather than possibly creating a new
  // one under whatever academic year happens to be selected in the
  // header at that moment.
  useEffect(() => {
    const studentId = id || initialStudent?.id;
    if (!studentId) { setDetailsLoading(false); return; }
    fetch(`http://localhost:8000/api/Students/view/${studentId}/`)
      .then(r => r.json())
      .then(d => {
        if (d.success && d.student) {
          const s = d.student;
          setOriginalStudent(prev => ({ ...(prev || {}), ...s, speciality__name: s.speciality, level__name: s.level }));
          setFormData(p => ({
            ...p,
            first_name: s.first_name || p.first_name,
            last_name:  s.last_name  || p.last_name,
            dob:        s.dob || p.dob,
            contact:    String(s.contact && s.contact !== 'Not provided' ? s.contact : p.contact),
            speciality_name: (s.speciality && s.speciality !== 'Not Assigned') ? s.speciality : '',
            level_name:      (s.level && s.level !== 'Not Assigned') ? s.level : '',
            speciality_code: s.speciality_code || '',
            domain: s.domain || ''
          }));
          if (s.year_id) setYearId(s.year_id);
          if (s.speciality_code) setExistingCode(s.speciality_code);
          setCurrentSpecialityId(s.speciality_id || null);
          setCurrentLevelId(s.level_id || null);
        }
      })
      .catch(() => {})
      .finally(() => setDetailsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Year
  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  // FIX (bug #9 root cause continued): this used to unconditionally
  // overwrite yearId by matching the CURRENTLY selected header year —
  // which is not necessarily the year of the registration actually being
  // edited. It now only acts as a fallback for the rare case where the
  // authoritative fetch above didn't return a year_id at all (e.g. the
  // student has no register row yet); once we have the real year_id from
  // the student's own record, it's never overridden.
  useEffect(() => {
    if (!selectedYear || yearId) return;
    const yv = selectedYear.split('-')[0];
    fetch('http://localhost:8000/api/academic-years/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const f = d.years.find(y => String(y.raw_year || y.name) === yv);
          if (f) setYearId(f.id);
        }
      }).catch(() => {});
  }, [selectedYear, yearId]);

  // FIX: was '/api/Students/specialities-dropdown/' — a Students-only
  // endpoint that could return a different list than Course/Teacher/
  // Grade/Fee. Now uses the single shared master endpoint. Kept only to
  // power the <datalist> suggestions on the plain text fields below.
  const fetchSpecialities = useCallback(async () => {
    try {
      const res  = await fetch('http://localhost:8000/api/Register/master/specialities/');
      const data = await res.json();
      if (data.success) {
        const unique = new Map();
        data.specialities.forEach(s => {
          const key = s.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: s.id, name: s.name.trim() });
        });
        setSpecialities(Array.from(unique.values()).sort((a,b) => a.name.localeCompare(b.name)));
      }
    } catch {}
  }, []);

  // FIX: was '/api/Students/levels-dropdown/' — Students-only endpoint.
  const fetchAllLevels = useCallback(async () => {
    try {
      const res  = await fetch('http://localhost:8000/api/Register/master/levels/');
      const data = await res.json();
      if (data.success) {
        const unique = new Map();
        data.levels.forEach(l => {
          const key = l.name.toUpperCase().trim();
          if (!unique.has(key)) unique.set(key, { id: l.id, name: l.name.trim() });
        });
        setAllLevels(Array.from(unique.values()).sort((a,b) => a.name.localeCompare(b.name)));
      }
    } catch {}
  }, []);

  useEffect(() => { fetchSpecialities(); fetchAllLevels(); }, [fetchSpecialities, fetchAllLevels]);

  // NEW: fetch domain suggestions
  useEffect(() => {
    fetch('http://localhost:8000/api/Register/master/domains/')
      .then(r => r.json())
      .then(d => { if (d.success) setExistingDomains([...new Set(d.domains.map(x => (x.name || x).trim()).filter(Boolean))]); })
      .catch(() => {});
  }, []);

  // Speciality/Level: dropdown of existing entries (pick to
  // reassign/transfer) + "+ Add New" modal below it (creates via the
  // real Views_Register.py endpoints). Renaming an existing
  // speciality/level for everyone who shares it lives on its own
  // screen (Manage Specialities & Levels) instead of here, which
  // removes the ambiguity that caused "says updated but nothing
  // changed". Speciality Code stays a plain editable field — saving it
  // calls update_speciality_code, which also regenerates matricules.

  const handleContactChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 9);
    setFormData(p => ({ ...p, contact: val }));
    setContactError(val.length > 0 && val.length !== 9 ? lbl('9 chiffres exactement requis', 'Exactly 9 digits required') : '');
  };

  // FIX (item #2 continued): resolve the Speciality field into a real
  // ID. With the dropdown restored, this is now unambiguous: either the
  // dropdown was used (id_selected set), the "+ Add New" modal was used
  // (which also sets id_selected once the new row is created), or
  // nothing was touched (keep whatever the student already had).
  const resolveSpeciality = async () => {
    const resolvedId = formData.speciality_id_selected
      ? parseInt(formData.speciality_id_selected, 10)
      : currentSpecialityId;

    // Speciality Code — only push a change if it actually differs from
    // what's on file. This is the call that regenerates matricules.
    const newCode = formData.speciality_code.trim().toUpperCase();
    if (resolvedId && newCode && newCode !== existingCode) {
      const res = await fetch(`http://localhost:8000/api/Register/specialitycode/update/${resolvedId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: newCode })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || lbl('Échec de la mise à jour du code', 'Failed to update code'));
    }

    return resolvedId;
  };

  const resolveLevel = async () => {
    return formData.level_id_selected
      ? parseInt(formData.level_id_selected, 10)
      : currentLevelId;
  };

  // "+ Add New Speciality" modal — creates it immediately via the real
  // endpoint, then selects it (same as picking it from the dropdown).
  const handleCreateSpeciality = async () => {
    const name = newSpecialityName.trim();
    const code = newSpecialityCode.trim().toUpperCase();
    if (!name || !code) {
      setMessage({ text: '❌ ' + lbl('Nom et code requis', 'Name and code required'), type: 'error' });
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/Register/speciality/create/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, code })
      });
      const data = await res.json();
      if (!data.success) { setMessage({ text: `❌ ${data.error}`, type:'error' }); return; }
      setSpecialities(p => [...p, { id: data.id, name }]);
      setFormData(p => ({ ...p, speciality_id_selected: String(data.id), speciality_name: name, speciality_code: code }));
      setShowNewSpecialityModal(false);
      setNewSpecialityName(''); setNewSpecialityCode('');
    } catch {
      setMessage({ text: '❌ ' + lbl('Impossible de contacter le serveur', 'Cannot connect to server'), type:'error' });
    }
  };

  // "+ Add New Level" modal — same pattern.
  const handleCreateLevel = async () => {
    const name = newLevelName.trim();
    if (!name) {
      setMessage({ text: '❌ ' + lbl('Nom requis', 'Name required'), type: 'error' });
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/Register/level/create/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      if (!data.success) { setMessage({ text: `❌ ${data.error}`, type:'error' }); return; }
      setAllLevels(p => [...p, { id: data.id, name }]);
      setFormData(p => ({ ...p, level_id_selected: String(data.id), level_name: name }));
      setShowNewLevelModal(false);
      setNewLevelName('');
    } catch {
      setMessage({ text: '❌ ' + lbl('Impossible de contacter le serveur', 'Cannot connect to server'), type:'error' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.contact.length !== 9) { setMessage({ text: lbl('Contact: 9 chiffres requis', 'Contact: exactly 9 digits required'), type:'error' }); return; }
    setLoading(true);
    try {
      const studentId = id || originalStudent?.id;

      // FIX (item #2): resolve Speciality/Level through the real,
      // already-existing Register endpoints FIRST (rename/create/pick),
      // then send only the resolved IDs to update_student — which now
      // just does the register FK update, the same way it always did
      // for every other field.
      const resolvedSpecialityId = await resolveSpeciality();
      const resolvedLevelId = await resolveLevel();

      const res = await fetch(`http://localhost:8000/api/Students/update/${studentId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: formData.first_name,
          last_name: formData.last_name,
          dob: formData.dob,
          contact: formData.contact,
          last_diploma: formData.last_diploma,
          domain: formData.domain,
          speciality_id: resolvedSpecialityId,
          level_id: resolvedLevelId,
          year_id: yearId, academic_year: selectedYear,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lbl('✅ Étudiant mis à jour !', '✅ Student updated!'), type:'success' });
        setTimeout(() => navigate('/students/allstudents'), 1500);
      } else {
        setMessage({ text: `❌ ${data.error}`, type:'error' });
      }
    } catch (err) {
      setMessage({ text: '❌ ' + (err?.message || lbl('Impossible de contacter le serveur', 'Cannot connect to server')), type:'error' });
    }
    finally { setLoading(false); }
  };

  if (!originalStudent && !id) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <h2>{lbl('Aucune donnée étudiant trouvée', 'No student data found')}</h2>
        <button onClick={() => navigate('/students/allstudents')} className="send" style={{ maxWidth: 200 }}>
          {lbl('Retour', 'Back')}
        </button>
      </div>
    );
  }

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
        {/* Back arrow — steps back one page at a time in browser history,
            instead of jumping straight to the students list. */}
        <button type="button" onClick={() => navigate(-1)}
          style={{ position:'absolute', top:12, left:14, background:'none', border:'none', color:'white', fontSize:20, cursor:'pointer', zIndex:11 }}
          aria-label={lbl('Retour','Back')} title={lbl('Retour','Back')}>
          ←
        </button>
        <h2>{lbl('Modifier l\'Étudiant', 'Update Student')}</h2>

        {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

        {/* Matricule — display only, it never changes */}
        {originalStudent?.registration_number && (
          <div style={{ background:'#e8f5e9', border:'2px solid #a5d6a7', borderRadius:8, padding:'10px 20px', margin:'0 30px 10px', textAlign:'center' }}>
            <strong style={{ color:'#1b5e20', fontSize:15 }}>
              {lbl('Matricule','Matricule')}: {originalStudent.registration_number}
            </strong>
          </div>
        )}

        <div className="form-grid">
          {/* Year */}
          <div className="form-group form-full-width">
            <label>{lbl('Année Académique','Academic Year')}</label>
            <input value={selectedYear || lbl('Non défini','Not set')} readOnly className="academic-year-display" />
          </div>

          {/* Names */}
          <div className="form-group">
            <label>{lbl('Prénom *','First Name *')}</label>
            <input type="text" name="first_name" value={formData.first_name}
              onChange={e => setFormData(p => ({...p, first_name: e.target.value}))}
              required disabled={loading} />
          </div>
          <div className="form-group">
            <label>{lbl('Nom *','Last Name *')}</label>
            <input type="text" name="last_name" value={formData.last_name}
              onChange={e => setFormData(p => ({...p, last_name: e.target.value}))}
              required disabled={loading} />
          </div>

          {/* DOB */}
          <div className="form-group">
            <label>{lbl('Date de Naissance *','Date of Birth *')}</label>
            <input type="date" name="dob" value={formData.dob}
              onChange={e => setFormData(p => ({...p, dob: e.target.value}))}
              required disabled={loading} />
          </div>

          {/* Contact */}
          <div className="form-group">
            <label>{lbl('Contact *','Contact *')}</label>
            <input type="tel" value={formData.contact} onChange={handleContactChange}
              maxLength={9} required disabled={loading} />
            {contactError && <small style={{ color:'#ef4444', fontSize:11 }}>{contactError}</small>}
          </div>

          {/* Last diploma */}
          <div className="form-group form-full-width">
            <label>{lbl('Dernier Diplôme','Last Diploma')}</label>
            <input type="text" value={formData.last_diploma}
              onChange={e => setFormData(p => ({...p, last_diploma: e.target.value}))}
              disabled={loading} />
          </div>

          {/* Speciality — type to rename the current one (or create a
              new one), OR pick an existing speciality from the dropdown
              to transfer the student to it exactly (no ambiguity, no
              risk of creating an accidental duplicate). Picking from
              the dropdown locks in that exact ID; typing anything
              afterward unlocks it again and goes back to free text. */}
          <div className="form-group">
            <label>
              {lbl('Filière','Speciality')}{' '}
              {/* FIX (item #13): jump to Manage Specialities & Levels to
                  fix the actual name/code, instead of only being able
                  to reassign the student to a different existing one
                  here. Highlights the current speciality there. */}
              <button type="button"
                onClick={() => navigate('/students/manage-academics', { state: { highlightSpecId: formData.speciality_id_selected || currentSpecialityId } })}
                disabled={loading}
                style={{ fontSize:11, color:'#0f766e', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
                ✎ {lbl('gérer les filières', 'manage specialities')}
              </button>
            </label>
            <select
              value={formData.speciality_id_selected || currentSpecialityId || ''}
              onChange={e => {
                const id = e.target.value;
                const found = specialities.find(s => String(s.id) === id);
                setFormData(p => ({ ...p, speciality_id_selected: id, speciality_name: found ? found.name : p.speciality_name }));
                // FIX: refresh the Code field to the NEWLY picked
                // speciality's actual code — otherwise the old
                // speciality's code stayed in the field and would get
                // pushed onto the new speciality on save, silently
                // overwriting its real code.
                if (id) {
                  fetch(`http://localhost:8000/api/Register/specialitycode/${id}/`)
                    .then(r => r.json())
                    .then(d => {
                      const code = d.success ? (d.code || '') : '';
                      setExistingCode(code);
                      setFormData(p => ({ ...p, speciality_code: code }));
                    })
                    .catch(() => {});
                }
              }}
              disabled={loading}>
              <option value="">{lbl('— Sélectionner —','— Select —')}</option>
              {specialities.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button type="button" onClick={() => setShowNewSpecialityModal(true)} disabled={loading}
              style={{ marginTop:6, background:'#0f766e', color:'white', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, fontWeight:700, cursor:'pointer' }}>
              {lbl('+ Ajouter une nouvelle filière','+ Add new speciality')}
            </button>
          </div>

          {/* Speciality code */}
          <div className="form-group">
            <label>{lbl('Code Filière','Speciality Code')}</label>
            <input type="text" value={formData.speciality_code}
              onChange={e => setFormData(p => ({...p, speciality_code: e.target.value.toUpperCase()}))}
              maxLength={6}
              style={{ fontWeight:700, textTransform:'uppercase', letterSpacing:2, borderColor: existingCode ? '#0f766e' : '#e2e8f0' }}
              disabled={loading} />
          </div>

          {/* Domain — editable here too, in case it was never set at
              registration time (or needs correcting). Real dropdown +
              "Add New" now, matching Speciality/Level, instead of a
              free-text field with a barely-visible suggestion list. */}
          <div className="form-group">
            <label>
              {lbl('Domaine','Domain')}{' '}
              {formData.domain && (
                <button type="button" title={lbl('Corriger ce domaine','Fix this domain')}
                  onClick={() => { setRenameDomainValue(formData.domain); setShowRenameDomainModal(true); }}
                  disabled={loading}
                  style={{ fontSize:11, color:'#e67e22', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
                  ✏️ {lbl('Modifier','Update')}
                </button>
              )}
            </label>
            <select
              value={formData.domain || ''}
              onChange={e => setFormData(p => ({ ...p, domain: e.target.value }))}
              disabled={loading}>
              <option value="">{lbl('— Sélectionner —','— Select —')}</option>
              {existingDomains.map((d, i) => <option key={i} value={d}>{d}</option>)}
            </select>
            <button type="button" onClick={() => setShowNewDomainModal(true)} disabled={loading}
              style={{ marginTop:6, background:'#0f766e', color:'white', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, fontWeight:700, cursor:'pointer' }}>
              {lbl('+ Ajouter un nouveau domaine','+ Add new domain')}
            </button>
          </div>

          {/* Level — same dropdown + Add New pattern as Speciality. */}
          <div className="form-group">
            <label>
              {lbl('Niveau','Level')}{' '}
              <button type="button"
                onClick={() => navigate('/students/manage-academics', { state: { highlightLevelId: formData.level_id_selected || currentLevelId } })}
                disabled={loading}
                style={{ fontSize:11, color:'#0f766e', background:'none', border:'none', cursor:'pointer', textDecoration:'underline', padding:0 }}>
                ✎ {lbl('gérer les niveaux', 'manage levels')}
              </button>
            </label>
            <select
              value={formData.level_id_selected || currentLevelId || ''}
              onChange={e => {
                const id = e.target.value;
                const found = allLevels.find(l => String(l.id) === id);
                setFormData(p => ({ ...p, level_id_selected: id, level_name: found ? found.name : p.level_name }));
              }}
              disabled={loading}>
              <option value="">{lbl('— Sélectionner —','— Select —')}</option>
              {allLevels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <button type="button" onClick={() => setShowNewLevelModal(true)} disabled={loading}
              style={{ marginTop:6, background:'#0f766e', color:'white', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, fontWeight:700, cursor:'pointer' }}>
              {lbl('+ Ajouter un nouveau niveau','+ Add new level')}
            </button>
          </div>

          {/* Submit */}
          <div className="form-full-width">
            <button type="submit" className="send" disabled={loading || formData.contact.length !== 9}>
              {loading ? lbl('Mise à jour...','Updating...') : lbl('✅ Sauvegarder les Modifications','✅ Save Changes')}
            </button>
          </div>
          <div className="form-full-width" style={{ textAlign:'center' }}>
            <button type="button" onClick={() => navigate(-1)}
              style={{ background:'#6c757d', color:'white', border:'none', padding:'10px 30px', borderRadius:8, cursor:'pointer', fontSize:14, fontWeight:600 }}>
              {lbl('Annuler','Cancel')}
            </button>
          </div>
        </div>
      </form>

      {/* Fix Domain modal (item #15) — renames the domain for every
          student sharing this speciality+level, not just this one. */}
      {showRenameDomainModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Corriger le Domaine','Fix Domain')}</h3>
            <p style={{ fontSize:12, color:'#64748b', marginBottom:8 }}>
              {lbl(
                'Ceci mettra à jour le domaine pour TOUS les étudiants de cette filière et ce niveau.',
                'This will update the domain for ALL students in this speciality and level.'
              )}
            </p>
            <input type="text" className="modal-input"
              value={renameDomainValue} onChange={e => setRenameDomainValue(e.target.value)} autoFocus />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => setShowRenameDomainModal(false)}>{lbl('Annuler','Cancel')}</button>
              <button className="modal-btn confirm" disabled={renamingDomain} onClick={handleRenameDomain}>
                {renamingDomain ? '...' : lbl('Modifier','Update')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* + Add New Speciality modal */}
      {showNewSpecialityModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Nouvelle Filière','New Speciality')}</h3>
            <input type="text" className="modal-input" placeholder={lbl('Nom de la filière','Speciality name')}
              value={newSpecialityName} onChange={e => setNewSpecialityName(e.target.value)} autoFocus />
            <input type="text" className="modal-input" placeholder={lbl('Code (ex: GL)','Code (e.g. GL)')}
              value={newSpecialityCode} onChange={e => setNewSpecialityCode(e.target.value.toUpperCase())}
              maxLength={6} style={{ marginTop:8, fontWeight:700, letterSpacing:2 }} />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => { setShowNewSpecialityModal(false); setNewSpecialityName(''); setNewSpecialityCode(''); }}>{lbl('Annuler','Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleCreateSpeciality}>{lbl('Créer','Create')}</button>
            </div>
          </div>
        </div>
      )}

      {/* + Add New Level modal */}
      {showNewLevelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Nouveau Niveau','New Level')}</h3>
            <input type="text" className="modal-input" placeholder={lbl('Nom du niveau (numérique)','Level name (numeric)')}
              value={newLevelName} onChange={e => setNewLevelName(e.target.value)} autoFocus />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => { setShowNewLevelModal(false); setNewLevelName(''); }}>{lbl('Annuler','Cancel')}</button>
              <button className="modal-btn confirm" onClick={handleCreateLevel}>{lbl('Créer','Create')}</button>
            </div>
          </div>
        </div>
      )}

      {/* + Add New Domain modal — no server call needed, Domain is
          just a free-text value on the register row. */}
      {showNewDomainModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{lbl('Nouveau Domaine','New Domain')}</h3>
            <input type="text" className="modal-input" placeholder={lbl('Nom du domaine','Domain name')}
              value={newDomainName} onChange={e => setNewDomainName(e.target.value)} autoFocus />
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => { setShowNewDomainModal(false); setNewDomainName(''); }}>{lbl('Annuler','Cancel')}</button>
              <button className="modal-btn confirm" onClick={() => {
                const name = newDomainName.trim();
                if (!name) return;
                setExistingDomains(p => p.includes(name) ? p : [...p, name]);
                setFormData(p => ({ ...p, domain: name }));
                setShowNewDomainModal(false);
                setNewDomainName('');
              }}>{lbl('Ajouter','Add')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UpdateStudent;
