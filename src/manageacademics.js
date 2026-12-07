// manageacademics.js
// NEW (items #6/#7): a small screen to rename a wrongly-typed
// speciality/level (name and speciality code), or delete one that
// nothing is using yet. Wired to the new backend endpoints in
// Views_Student.py: update_speciality, delete_speciality,
// update_level, delete_level.
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './manageacademics.css';

function ManageAcademics() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);

  // FIX (items #12 & #13): other pages (Pension Configuration, Update
  // Student/Course/Teacher) now send the user here to fix a
  // speciality/level name or code instead of editing it in place. They
  // pass which one via navigation state so we can highlight it and
  // scroll it into view, with a hover tooltip confirming it's the
  // right one.
  const highlightSpecId = location.state?.highlightSpecId ? String(location.state.highlightSpecId) : null;
  const highlightLevelId = location.state?.highlightLevelId ? String(location.state.highlightLevelId) : null;
  const highlightRef = useRef(null);

  const [specialities, setSpecialities] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Inline-edit state: which row is being edited, and its draft values.
  const [editingSpecId, setEditingSpecId] = useState(null);
  const [specDraft, setSpecDraft] = useState({ name: '', code: '' });
  const [editingLevelId, setEditingLevelId] = useState(null);
  const [levelDraft, setLevelDraft] = useState('');

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  // FIX (item #0.1 — bilingual error messages): the backend now returns
  // structured counts ({ students, courses, fees }) instead of a
  // ready-made French sentence, so the actual message can be built in
  // whichever language the app is currently in.
  const buildBlockedMessage = (blockers, kind) => {
    const parts = [];
    if (blockers.students) parts.push(lbl(`${blockers.students} étudiant(s)`, `${blockers.students} student(s)`));
    if (blockers.courses) parts.push(lbl(`${blockers.courses} cours de programme`, `${blockers.courses} program course(s)`));
    if (blockers.fees) parts.push(lbl(`${blockers.fees} configuration(s) de frais`, `${blockers.fees} fee configuration(s)`));
    const list = parts.join(lbl(', ', ', '));
    return kind === 'speciality'
      ? lbl(`Impossible de supprimer : cette filière est encore utilisée par ${list}.`, `Cannot delete: this speciality is still used by ${list}.`)
      : lbl(`Impossible de supprimer : ce niveau est encore utilisé par ${list}.`, `Cannot delete: this level is still used by ${list}.`);
  };

  const describeError = (data, kind) => {
    if (data.error === 'blocked' && data.blockers) return buildBlockedMessage(data.blockers, kind);
    return data.error || lbl('Échec de la suppression', 'Delete failed');
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [specRes, levelRes] = await Promise.all([
        fetch('http://localhost:8000/api/Register/master/specialities/'),
        fetch('http://localhost:8000/api/Register/master/levels/')
      ]);
      const specData = await specRes.json();
      const levelData = await levelRes.json();
      if (specData.success) setSpecialities(specData.specialities || specData.data || []);
      if (levelData.success) setLevels(levelData.levels || levelData.data || []);
    } catch {
      showMessage(lbl('Erreur de connexion au serveur', 'Error connecting to server'), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Once loaded, scroll the highlighted row into view.
  useEffect(() => {
    if (!loading && (highlightSpecId || highlightLevelId) && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, highlightSpecId, highlightLevelId]);

  const startEditSpec = (s) => {
    setEditingSpecId(s.id);
    setSpecDraft({ name: s.name || '', code: s.code || '' });
  };

  const saveSpec = async (id) => {
    if (!specDraft.name.trim()) {
      showMessage(lbl('Le nom est requis', 'Name is required'), 'error');
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/api/Register/speciality/rename/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: specDraft.name.trim(), code: specDraft.code.trim() })
      });
      const data = await res.json();
      if (data.success) {
        showMessage(lbl('Filière mise à jour', 'Speciality updated'), 'success');
        setEditingSpecId(null);
        fetchAll();
      } else {
        showMessage(data.error || lbl('Échec de la mise à jour', 'Update failed'), 'error');
      }
    } catch {
      showMessage(lbl('Erreur de connexion au serveur', 'Error connecting to server'), 'error');
    }
  };

  const deleteSpec = async (id, name) => {
    if (!window.confirm(lbl(`Supprimer la filière "${name}" ?`, `Delete speciality "${name}"?`))) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Register/speciality/delete/${id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showMessage(lbl('Filière supprimée', 'Speciality deleted'), 'success');
        fetchAll();
      } else {
        showMessage(describeError(data, 'speciality'), 'error');
      }
    } catch {
      showMessage(lbl('Erreur de connexion au serveur', 'Error connecting to server'), 'error');
    }
  };

  const startEditLevel = (l) => {
    setEditingLevelId(l.id);
    setLevelDraft(l.name || '');
  };

  const saveLevel = async (id) => {
    if (!levelDraft.trim()) {
      showMessage(lbl('Le nom est requis', 'Name is required'), 'error');
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/api/Register/level/rename/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: levelDraft.trim() })
      });
      const data = await res.json();
      if (data.success) {
        showMessage(lbl('Niveau mis à jour', 'Level updated'), 'success');
        setEditingLevelId(null);
        fetchAll();
      } else {
        showMessage(data.error || lbl('Échec de la mise à jour', 'Update failed'), 'error');
      }
    } catch {
      showMessage(lbl('Erreur de connexion au serveur', 'Error connecting to server'), 'error');
    }
  };

  const deleteLevel = async (id, name) => {
    if (!window.confirm(lbl(`Supprimer le niveau "${name}" ?`, `Delete level "${name}"?`))) return;
    try {
      const res = await fetch(`http://localhost:8000/api/Register/level/delete/${id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showMessage(lbl('Niveau supprimé', 'Level deleted'), 'success');
        fetchAll();
      } else {
        showMessage(describeError(data, 'level'), 'error');
      }
    } catch {
      showMessage(lbl('Erreur de connexion au serveur', 'Error connecting to server'), 'error');
    }
  };

  return (
    <div className="manage-academics-container">
      <div className="manage-header">
        <button className="manage-back-btn" onClick={() => navigate(-1)} aria-label={t('back') || 'Back'} title={t('back') || 'Back'}>←</button>
        <h2>{lbl('Gérer Filières & Niveaux', 'Manage Specialities & Levels')}</h2>
      </div>

      {message.text && <div className={`manage-message ${message.type}`}>{message.text}</div>}

      {loading ? (
        <div className="loading-container"><div className="spinner"></div></div>
      ) : (
        <div className="manage-columns">
          {/* Specialities */}
          <div className="manage-panel">
            <h3>{lbl('Filières', 'Specialities')}</h3>
            <div className="manage-list">
              {specialities.length === 0 && <p className="manage-empty">{lbl('Aucune filière', 'No specialities')}</p>}
              {specialities.map(s => (
                <div key={s.id} className="manage-row"
                  ref={String(s.id) === highlightSpecId ? highlightRef : null}
                  title={String(s.id) === highlightSpecId ? lbl("C'est celle-ci que vous vouliez modifier", 'This is the one you wanted to update') : undefined}
                  style={String(s.id) === highlightSpecId ? { background:'#fef9ec', outline:'2px solid #f59e0b', borderRadius:8 } : undefined}>
                  {editingSpecId === s.id ? (
                    <>
                      <input value={specDraft.name} onChange={e => setSpecDraft(p => ({ ...p, name: e.target.value }))} />
                      <input value={specDraft.code} onChange={e => setSpecDraft(p => ({ ...p, code: e.target.value.toUpperCase() }))} maxLength={6} style={{ maxWidth: 90, textTransform: 'uppercase' }} />
                      <button className="save-btn" onClick={() => saveSpec(s.id)}>{lbl('Enregistrer', 'Save')}</button>
                      <button className="cancel-btn" onClick={() => setEditingSpecId(null)}>{lbl('Annuler', 'Cancel')}</button>
                    </>
                  ) : (
                    <>
                      <span className="manage-name">{s.name}{s.code ? ` (${s.code})` : ''}</span>
                      <button className="edit-btn" onClick={() => startEditSpec(s)}>{lbl('Modifier', 'Edit')}</button>
                      <button className="delete-btn" onClick={() => deleteSpec(s.id, s.name)}>{lbl('Supprimer', 'Delete')}</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Levels */}
          <div className="manage-panel">
            <h3>{lbl('Niveaux', 'Levels')}</h3>
            <div className="manage-list">
              {levels.length === 0 && <p className="manage-empty">{lbl('Aucun niveau', 'No levels')}</p>}
              {levels.map(l => (
                <div key={l.id} className="manage-row"
                  ref={String(l.id) === highlightLevelId ? highlightRef : null}
                  title={String(l.id) === highlightLevelId ? lbl("C'est celui-ci que vous vouliez modifier", 'This is the one you wanted to update') : undefined}
                  style={String(l.id) === highlightLevelId ? { background:'#fef9ec', outline:'2px solid #f59e0b', borderRadius:8 } : undefined}>
                  {editingLevelId === l.id ? (
                    <>
                      <input value={levelDraft} onChange={e => setLevelDraft(e.target.value)} />
                      <button className="save-btn" onClick={() => saveLevel(l.id)}>{lbl('Enregistrer', 'Save')}</button>
                      <button className="cancel-btn" onClick={() => setEditingLevelId(null)}>{lbl('Annuler', 'Cancel')}</button>
                    </>
                  ) : (
                    <>
                      <span className="manage-name">{l.name}</span>
                      <button className="edit-btn" onClick={() => startEditLevel(l)}>{lbl('Modifier', 'Edit')}</button>
                      <button className="delete-btn" onClick={() => deleteLevel(l.id, l.name)}>{lbl('Supprimer', 'Delete')}</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <p className="manage-note">
        {lbl(
          'La suppression est refusée tant que la filière/niveau est encore utilisé par des étudiants ou des cours — la raison exacte s\'affiche si ça arrive.',
          'Delete is refused while the speciality/level is still used by any student or course — the exact reason is shown if that happens.'
        )}
      </p>
    </div>
  );
}

export default ManageAcademics;
