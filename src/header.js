// header.js — bilingual, academic year selector
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './header.css';

function Header({ onYearChange, currentYear }) {
  const { t, lang } = useLanguage();
  // NEW: multi-user roles — the Fees manager only needs the Fees module,
  // so this app-wide student/teacher/course search bar (unrelated to fee
  // management) is hidden for that role. It stays visible for Admin and
  // Academic, who both work with students/teachers/courses directly.
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  const showSearch = userRole !== 'FEES';
  // FIX (item #1): adding, renaming and deleting academic years is an
  // Admin-only action. Every role can still SELECT a year to work in.
  const isAdmin = userRole === 'ADMIN';
  const [academicYears, setAcademicYears]   = useState([]);
  const [selectedYear, setSelectedYear]     = useState(currentYear || '');
  const [loading, setLoading]               = useState(false);
  const [showDropdown, setShowDropdown]     = useState(false);
  const [showAddYearInput, setShowAddYearInput] = useState(false);
  const [newYear, setNewYear]               = useState('');
  const [message, setMessage]               = useState({ text: '', type: '' });
  const [searchQuery, setSearchQuery]       = useState('');
  const [searchResults, setSearchResults]   = useState({ students: [], teachers: [], courses: [] });
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searching, setSearching]           = useState(false);
  const searchTimeoutRef  = useRef(null);
  const searchResultsRef  = useRef(null);
  const navigate = useNavigate();
  // FIX (item #0 — "years show at login, then disappear later"): the
  // real bug was that fetchAcademicYears was recreated every time
  // selectedYear/onYearChange/currentYear changed, and that recreation
  // itself was the useEffect's only dependency — so ANY parent
  // re-render (which happens on every page navigation, since
  // onYearChange/currentYear are typically fresh inline props each
  // render) retriggered a brand-new fetch of the years list. Under
  // normal conditions this just re-fetched redundantly, but repeated,
  // overlapping in-flight requests (fired on every navigation) could
  // race — an older, slower response arriving after a newer one would
  // silently overwrite the correct list. Refs hold the latest
  // onYearChange/currentYear so the fetch logic can still use them
  // without needing them as effect dependencies, and the fetch now
  // Refs hold the latest onYearChange/currentYear so the fetch logic
  // can still use them without needing them as effect dependencies,
  // and the fetch now runs once on mount plus once whenever the year
  // is deliberately changed — never as a side effect of unrelated
  // re-renders.
  const onYearChangeRef = useRef(onYearChange);
  const currentYearRef  = useRef(currentYear);
  useEffect(() => { onYearChangeRef.current = onYearChange; }, [onYearChange]);
  useEffect(() => { currentYearRef.current = currentYear; }, [currentYear]);

  // ── Fetch academic years ──────────────────────────────────
  const fetchAcademicYears = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch('http://localhost:8000/api/academic-years/');
      const data = await res.json();
      if (data.success) {
        setAcademicYears(data.years);
        // FIX (item #13, take 2): switched from localStorage to
        // sessionStorage. localStorage survives fully closing and
        // reopening the app, so a year picked in an earlier session
        // kept silently overriding "default to the greatest year"
        // below, every single time. sessionStorage still keeps the
        // choice consistent while navigating within one visit, but is
        // cleared the moment the tab/app closes — so the next time it
        // opens, nothing is saved yet and the greatest-year rule below
        // always wins again, exactly as asked.
        const savedYear = sessionStorage.getItem('selectedAcademicYear');
        let yearToUse = '';
        if (savedYear && data.years.some(y => y.name === savedYear)) yearToUse = savedYear;
        // FIX (item #6): default to the GREATEST/latest year (e.g.
        // 2026-2027 over 2025-2026) whenever nothing is already saved
        // — the school is always moving forward, so the newest year
        // should be what opens by default, not whatever
        // data.current_year happened to compute (which could be based
        // on today's date and lag behind the latest year actually
        // created).
        if (!yearToUse && data.years && data.years.length > 0) {
          const latest = [...data.years].sort((a, b) => {
            const numA = parseInt(String(a.name).split('-')[0], 10) || 0;
            const numB = parseInt(String(b.name).split('-')[0], 10) || 0;
            return numB - numA;
          })[0];
          if (latest) yearToUse = latest.name;
        }
        if (!yearToUse && data.current_year) yearToUse = data.current_year;
        if (!yearToUse && currentYearRef.current) yearToUse = currentYearRef.current;
        // FIX: read/compare against selectedYear via its setter's
        // functional form instead of closing over the outer variable —
        // this is what let selectedYear be dropped from the dependency
        // array below without going stale.
        // FIX (item #5 — data from different years mixed together): the
        // default year (greatest) was shown in the header but never
        // saved, so every page opened afterwards found nothing in
        // sessionStorage, called the API with NO year filter, and
        // displayed all years' data mixed. Saving it here means every
        // page knows the active year from the very first render.
        if (yearToUse) sessionStorage.setItem('selectedAcademicYear', yearToUse);
        setSelectedYear(prev => {
          if (yearToUse && yearToUse !== prev) {
            onYearChangeRef.current?.(yearToUse);
            window.dispatchEvent(new CustomEvent('academicYearChanged', { detail: { year: yearToUse } }));
            return yearToUse;
          }
          return prev;
        });
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
    // FIX: stable — no longer recreated on every render, so the
    // mount-only effect below actually only runs once.
  }, []);

  // Runs once on mount only — not on every unrelated re-render.
  useEffect(() => { fetchAcademicYears(); }, [fetchAcademicYears]);

  // ── Year selection ─────────────────────────────────────────
  const handleYearSelect = (year) => {
    setSelectedYear(year.name);
    setShowDropdown(false);
    setShowAddYearInput(false);
    onYearChange?.(year.name);
    window.dispatchEvent(new CustomEvent('academicYearChanged', { detail: { year: year.name } }));
    sessionStorage.setItem('selectedAcademicYear', year.name);

    // NEW: let the Admin know when Fees or Academic switches which
    // academic year they're working in — this is the piece that makes
    // "even in a different year" notifications make sense to them.
    const currentRole = localStorage.getItem('userRole') || '';
    if (currentRole && currentRole !== 'ADMIN') {
      fetch('http://localhost:8000/api/Notifications/create/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_role: currentRole,
          actor_username: localStorage.getItem('user') || '',
          action: 'UPDATE',
          entity_type: 'academic_year',
          entity_label: `A changé d'année académique: ${year.name}`,
          academic_year: year.name
        })
      }).catch(() => {});
    }

    setMessage({
      text: lang === 'fr' ? `✅ Année ${year.name} sélectionnée` : `✅ Switched to ${year.name}`,
      type: 'success'
    });
    setTimeout(() => setMessage({ text: '', type: '' }), 2000);
  };

  // ── Year validation ────────────────────────────────────────
  const validateYearFormat = (year) => {
    const pattern = /^\d{4}-\d{4}$/;
    if (!pattern.test(year)) return {
      valid: false,
      error: lang === 'fr'
        ? '❌ Format invalide ! Utilisez le format : AAAA-AAAA'
        : '❌ Invalid format! Use the format: YYYY-YYYY'
    };
    const [s, e] = year.split('-').map(Number);
    if (e !== s + 1) return {
      valid: false,
      error: lang === 'fr'
        ? `❌ La 2ème année (${e}) doit être égale à la 1ère + 1`
        : `❌ Second year (${e}) must equal first year + 1`
    };
    return { valid: true, error: null };
  };

  // ── Add year ───────────────────────────────────────────────
  const handleAddYear = async () => {
    setMessage({ text: '', type: '' });
    if (!newYear.trim()) {
      setMessage({
        text: lang === 'fr' ? '❌ Veuillez entrer une année académique' : '❌ Please enter an academic year',
        type: 'error'
      });
      return;
    }
    const v = validateYearFormat(newYear.trim());
    if (!v.valid) { setMessage({ text: v.error, type: 'error' }); return; }
    setLoading(true);
    try {
      const res  = await fetch('http://localhost:8000/api/academic-years/add/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: newYear.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({
          text: lang === 'fr' ? `✅ Année ${newYear.trim()} ajoutée !` : `✅ ${newYear.trim()} added!`,
          type: 'success'
        });
        setNewYear(''); setShowAddYearInput(false);
        await fetchAcademicYears();
      } else {
        setMessage({ text: data.error || '❌ Erreur', type: 'error' });
      }
    } catch {
      setMessage({
        text: lang === 'fr' ? '❌ Impossible de contacter le serveur' : '❌ Cannot connect to server',
        type: 'error'
      });
    } finally {
      setLoading(false);
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    }
  };

  // ── Rename / delete year (Admin only) ──────────────────────
  const [editingYearId, setEditingYearId] = useState(null);
  const [editYearValue, setEditYearValue] = useState('');

  const flash = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const yearErrorText = (data) => {
    switch (data.error_code) {
      case 'BAD_FORMAT': return lang === 'fr' ? '❌ Format invalide ! Utilisez le format : AAAA-AAAA' : '❌ Invalid format! Use the format: YYYY-YYYY';
      case 'BAD_RANGE':  return lang === 'fr' ? '❌ La 2ème année doit être égale à la 1ère + 1' : '❌ Second year must equal first year + 1';
      case 'DUPLICATE':  return lang === 'fr' ? '❌ Cette année existe déjà' : '❌ This year already exists';
      case 'NOT_FOUND':  return lang === 'fr' ? '❌ Année introuvable' : '❌ Academic year not found';
      case 'IN_USE': {
        const names = { register: lang === 'fr' ? 'inscriptions' : 'registrations',
                        teache:   lang === 'fr' ? "affectations d'enseignants" : 'teacher assignments' };
        const list = (data.details || []).map(d => `${d.count} ${names[d.table] || d.table}`).join(', ');
        return lang === 'fr'
          ? `❌ Suppression impossible : cette année contient encore des données (${list}).`
          : `❌ Cannot delete: this year still has data attached (${list}).`;
      }
      default: return data.error || (lang === 'fr' ? '❌ Erreur' : '❌ Error');
    }
  };

  const handleRenameYear = async (year) => {
    const v = validateYearFormat(editYearValue.trim());
    if (!v.valid) { flash(v.error, 'error'); return; }
    try {
      const res = await fetch(`http://localhost:8000/api/academic-years/update/${year.id}/`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: editYearValue.trim() })
      });
      const data = await res.json();
      if (!data.success) { flash(yearErrorText(data), 'error'); return; }
      const wasSelected = selectedYear === year.name;
      if (wasSelected) {
        sessionStorage.setItem('selectedAcademicYear', editYearValue.trim());
        setSelectedYear(editYearValue.trim());
        window.dispatchEvent(new CustomEvent('academicYearChanged', { detail: { year: editYearValue.trim() } }));
      }
      setEditingYearId(null);
      await fetchAcademicYears();
      flash(lang === 'fr' ? '✅ Année modifiée' : '✅ Year updated', 'success');
    } catch { flash(lang === 'fr' ? '❌ Impossible de contacter le serveur' : '❌ Cannot connect to server', 'error'); }
  };

  const handleDeleteYear = async (year) => {
    const ok = window.confirm(lang === 'fr'
      ? `Supprimer l'année académique ${year.name} ?`
      : `Delete academic year ${year.name}?`);
    if (!ok) return;
    try {
      const res = await fetch(`http://localhost:8000/api/academic-years/delete/${year.id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) { flash(yearErrorText(data), 'error'); return; }
      if (selectedYear === year.name) {
        // The active year is gone: forget it so the greatest remaining
        // year is picked by fetchAcademicYears below.
        sessionStorage.removeItem('selectedAcademicYear');
        setSelectedYear('');
      }
      await fetchAcademicYears();
      flash(lang === 'fr' ? '✅ Année supprimée' : '✅ Year deleted', 'success');
    } catch { flash(lang === 'fr' ? '❌ Impossible de contacter le serveur' : '❌ Cannot connect to server', 'error'); }
  };

  // ── Search ─────────────────────────────────────────────────
  const performSearch = useCallback(async (query) => {
    if (query.trim().length < 2) {
      setSearchResults({ students: [], teachers: [], courses: [] });
      setShowSearchResults(false); return;
    }
    setSearching(true); setShowSearchResults(true);
    try {
      const yr  = selectedYear || sessionStorage.getItem('selectedAcademicYear') || '';
      let url   = `http://localhost:8000/api/search/?q=${encodeURIComponent(query)}&_=${Date.now()}`;
      if (yr) url += `&year=${encodeURIComponent(yr)}`;
      const res  = await fetch(url);
      const data = await res.json();
      if (data.success) setSearchResults({
        students: data.students || [],
        teachers: data.teachers || [],
        courses:  data.courses  || []
      });
    } catch { setSearchResults({ students: [], teachers: [], courses: [] }); }
    finally { setSearching(false); }
  }, [selectedYear]);

  const handleSearchInputChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => performSearch(q), 300);
  };

  const handleResultClick = (type, item) => {
    setSearchQuery(''); setShowSearchResults(false);
    setSearchResults({ students: [], teachers: [], courses: [] });
    if      (type === 'student') navigate(`/students/view/${item.id}`, { state: { student: item } });
    else if (type === 'teacher') navigate(`/Teachers/view/${item.id}`);
    else if (type === 'course')  navigate(`/courses/view/${item.id}`, { state: { course: item } });
  };

  useEffect(() => {
    const h = e => { if (searchResultsRef.current && !searchResultsRef.current.contains(e.target)) setShowSearchResults(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    const h = e => { if (!e.target.closest('.academic-year-selector')) { setShowDropdown(false); setShowAddYearInput(false); } };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);

  // ── Labels ─────────────────────────────────────────────────
  const lbl = {
    searchPlaceholder: lang === 'fr'
      ? 'Rechercher par nom étudiant, cours, enseignant...'
      : 'Search by student name, course name, or teacher name...',
    selectYear:  lang === 'fr' ? 'Sélectionner l\'Année' : 'Select Year',
    academicYears: lang === 'fr' ? 'Années Académiques'  : 'Academic Years',
    addNew:      lang === 'fr' ? '+ Ajouter'             : '+ Add New',
    format:      lang === 'fr' ? 'Format: AAAA-AAAA' : 'Format: YYYY-YYYY',
    noYears:     lang === 'fr' ? 'Aucune année. Cliquez + Ajouter' : 'No years added. Click + Add New',
    add:         lang === 'fr' ? 'Ajouter'   : 'Add',
    cancel:      lang === 'fr' ? 'Annuler'   : 'Cancel',
    students:    lang === 'fr' ? 'Étudiants' : 'Students',
    teachers:    lang === 'fr' ? 'Enseignants' : 'Teachers',
    courses:     lang === 'fr' ? 'Cours'     : 'Courses',
    noResults:   lang === 'fr' ? 'Aucun résultat pour' : 'No results found for',
    searching:   lang === 'fr' ? 'Recherche en cours...' : 'Searching...',
    level:       lang === 'fr' ? 'Niveau'    : 'Level',
    contact:     lang === 'fr' ? 'Contact'   : 'Contact',
    code:        lang === 'fr' ? 'Code'      : 'Code',
    credits:     lang === 'fr' ? 'Crédits'   : 'Credits',
  };

  return (
    <header className="header">
      <div className="header-row">

        {/* ── Search Bar (hidden for the Fees role) ── */}
        {showSearch && (
        <div className="search-container">
          <div className="search-wrapper" ref={searchResultsRef}>
            <input
              type="text"
              placeholder={lbl.searchPlaceholder}
              className="search-bar"
              value={searchQuery}
              onChange={handleSearchInputChange}
              onFocus={() => {
                if (searchQuery.trim().length >= 2 &&
                    (searchResults.students.length > 0 ||
                     searchResults.teachers.length > 0 ||
                     searchResults.courses.length  > 0))
                  setShowSearchResults(true);
              }}
            />
            {searching && <span className="search-spinner">⏳</span>}

            {showSearchResults && searchQuery.trim().length >= 2 && (
              <div className="search-results">
                {searching ? (
                  <div className="search-result-item">{lbl.searching}</div>
                ) : (
                  <>
                    {searchResults.students?.length > 0 && (
                      <div className="search-category">
                        <div className="search-category-title">
                          {lbl.students} ({searchResults.students.length})
                        </div>
                        {searchResults.students.map(s => (
                          <div key={`s-${s.id}`} className="search-result-item"
                            onClick={() => handleResultClick('student', s)}>
                            <span className="result-icon">👨‍🎓</span>
                            <div className="result-info">
                              <span className="result-name">{s.name}</span>
                              <span className="result-detail">
                                {s.speciality__name} | {lbl.level}: {s.level__name}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {searchResults.teachers?.length > 0 && (
                      <div className="search-category">
                        <div className="search-category-title">
                          {lbl.teachers} ({searchResults.teachers.length})
                        </div>
                        {searchResults.teachers.map(t => (
                          <div key={`t-${t.id}`} className="search-result-item"
                            onClick={() => handleResultClick('teacher', t)}>
                            <span className="result-icon">👨‍🏫</span>
                            <div className="result-info">
                              <span className="result-name">{t.name}</span>
                              <span className="result-detail">{lbl.contact}: {t.contact}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {searchResults.courses?.length > 0 && (
                      <div className="search-category">
                        <div className="search-category-title">
                          {lbl.courses} ({searchResults.courses.length})
                        </div>
                        {searchResults.courses.map(c => (
                          <div key={`c-${c.id}`} className="search-result-item"
                            onClick={() => handleResultClick('course', c)}>
                            <span className="result-icon">📚</span>
                            <div className="result-info">
                              <span className="result-name">{c.name}</span>
                              <span className="result-detail">
                                {lbl.code}: {c.course_code} | {lbl.credits}: {c.credit}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {!searchResults.students?.length &&
                     !searchResults.teachers?.length &&
                     !searchResults.courses?.length && (
                      <div className="search-result-item no-results">
                        😕 {lbl.noResults} "{searchQuery}"
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        )}

        {/* ── Academic Year Selector ── */}
        <div className="academic-year-selector">
          {message.text && (
            <div className={`year-message ${message.type}`}>{message.text}</div>
          )}

          <button className="year-selector-btn"
            onClick={() => { setShowDropdown(!showDropdown); setShowAddYearInput(false); setMessage({ text: '', type: '' }); }}
            disabled={loading}>
            📅 {selectedYear || lbl.selectYear} ▼
          </button>

          {showDropdown && (
            <div className="year-dropdown-menu">
              <div className="year-dropdown-header">
                <span>{lbl.academicYears}</span>
                {isAdmin && (
                  <button className="add-year-quick"
                    onClick={e => { e.stopPropagation(); setShowAddYearInput(true); setMessage({ text: '', type: '' }); }}>
                    {lbl.addNew}
                  </button>
                )}
              </div>

              {isAdmin && showAddYearInput && (
                <div className="add-year-input-container">
                  <input type="text" className="add-year-input"
                    placeholder={lang === 'fr' ? 'Format : AAAA-AAAA' : 'Format: YYYY-YYYY'}
                    value={newYear}
                    onChange={e => setNewYear(e.target.value)}
                    autoFocus
                    onKeyPress={e => e.key === 'Enter' && handleAddYear()} />
                  <div style={{ fontSize: 11, color: '#ef4444', marginTop: 4, padding: '0 5px' }}>
                    ⚠️ {lbl.format}
                  </div>
                  <div className="add-year-actions">
                    <button className="add-year-confirm" onClick={handleAddYear}>{lbl.add}</button>
                    <button className="add-year-cancel" onClick={() => { setShowAddYearInput(false); setNewYear(''); }}>
                      {lbl.cancel}
                    </button>
                  </div>
                </div>
              )}

              <div className="year-list">
                {academicYears.length === 0 ? (
                  <div className="year-empty">{lbl.noYears}</div>
                ) : academicYears.map(year => (
                  editingYearId === year.id ? (
                    <div key={year.id} className="year-option" onClick={e => e.stopPropagation()}
                      style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input type="text" className="add-year-input" value={editYearValue} autoFocus
                        onChange={e => setEditYearValue(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && handleRenameYear(year)}
                        style={{ flex: 1, minWidth: 0 }} />
                      <button className="add-year-confirm" onClick={() => handleRenameYear(year)}>
                        {lang === 'fr' ? 'OK' : 'OK'}
                      </button>
                      <button className="add-year-cancel" onClick={() => setEditingYearId(null)}>{lbl.cancel}</button>
                    </div>
                  ) : (
                    <div key={year.id}
                      className={`year-option ${selectedYear === year.name ? 'active' : ''}`}
                      onClick={() => handleYearSelect(year)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span>{year.name}{selectedYear === year.name && <span className="year-check"> ✓</span>}</span>
                      {isAdmin && (
                        <span style={{ display: 'flex', gap: 8, fontSize: 11 }}>
                          <button type="button"
                            onClick={e => { e.stopPropagation(); setEditingYearId(year.id); setEditYearValue(year.name); }}
                            style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                            {lang === 'fr' ? 'Modifier' : 'Edit'}
                          </button>
                          <button type="button"
                            onClick={e => { e.stopPropagation(); handleDeleteYear(year); }}
                            style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                            {lang === 'fr' ? 'Supprimer' : 'Delete'}
                          </button>
                        </span>
                      )}
                    </div>
                  )
                ))}
              </div>

              {academicYears.length > 0 && (
                <div className="year-dropdown-footer">
                  <small>{lbl.format}</small>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
