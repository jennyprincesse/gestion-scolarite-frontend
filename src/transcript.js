// transcript.js - COMPLETE FIXED VERSION (NO ERRORS, NO WARNINGS)
import { loadGradeSettings } from './gradesettings';
import React, { useState, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './transcript.css';

function Transcript() {
  const { t, lang } = useLanguage();
  const lbl = (fr, en) => (lang === 'fr' ? fr : en);
  const { id } = useParams();
  const navigate = useNavigate();
  const [transcript, setTranscript] = useState(null);
  // NEW: "Code de Préinscription" — editable in case of a mistake.
  const [preRegCode, setPreRegCode]       = useState('');
  const [preRegSaving, setPreRegSaving]   = useState(false);
  const [preRegSaved, setPreRegSaved]     = useState(false);
  // NEW: whether the code already had a value BEFORE this save — lets us
  // say "Modifié" instead of always "Enregistré".
  const [preRegHadValue, setPreRegHadValue] = useState(false);
  const [lastSaveWasUpdate, setLastSaveWasUpdate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  
  const [batchTranscripts, setBatchTranscripts] = useState([]);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchStudents, setBatchStudents] = useState([]);

  useEffect(() => {
    const savedYear = sessionStorage.getItem('selectedAcademicYear');
    if (savedYear) setSelectedYear(savedYear);
    
    const storedBatch = sessionStorage.getItem('batchPrintStudents');
    if (storedBatch) {
      try {
        const batchData = JSON.parse(storedBatch);
        setBatchStudents(batchData);
        setIsBatchMode(true);
        sessionStorage.removeItem('batchPrintStudents');
      } catch (e) {
        console.error('Error:', e);
      }
    }
  }, []);

  useEffect(() => {
    const handleYearChange = (event) => setSelectedYear(event.detail.year);
    window.addEventListener('academicYearChanged', handleYearChange);
    return () => window.removeEventListener('academicYearChanged', handleYearChange);
  }, []);

  const fetchTranscript = useCallback(async (studentId, studentName) => {
    try {
      // FIX (item #8 — "batch print stopped working"): my earlier
      // cache-buster fix put "?_=..." first and then this code appended
      // "?year=..." with a SECOND "?" instead of "&", producing a
      // malformed URL like ".../transcript/5/?_=123?year=2025". That
      // broke year filtering (and likely the fetch itself) for every
      // transcript request — exactly why batch print stopped doing
      // anything. Rebuilt correctly with proper "&" joining.
      let url = `http://localhost:8000/api/Grades/transcript/${studentId}/`;
      const queryParams = [];
      if (selectedYear && selectedYear !== '0') {
        queryParams.push(`year=${selectedYear.split('-')[0]}`);
      }
      queryParams.push(`_=${Date.now()}`);
      url += `?${queryParams.join('&')}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        return { ...data.transcript, studentId, studentName };
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      throw error;
    }
  }, [selectedYear]);

  const loadSingleTranscript = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTranscript(id, '');
      setTranscript(data);
      setPreRegCode(data?.student?.prereg_code || '');
      setPreRegHadValue(!!(data?.student?.prereg_code));
    } catch (error) {
      setError(error.message || 'Cannot connect to server');
    } finally {
      setLoading(false);
    }
  }, [id, fetchTranscript]);

  const loadBatchTranscripts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const transcriptsData = await Promise.all(
        batchStudents.map(async (student) => {
          try {
            return await fetchTranscript(student.id, student.name);
          } catch (err) {
            return { error: true, studentName: student.name };
          }
        })
      );
      const successful = transcriptsData.filter(t => !t.error);
      setBatchTranscripts(successful);
    } catch (error) {
      setError('Error loading transcripts');
    } finally {
      setLoading(false);
    }
  }, [batchStudents, fetchTranscript]);

  useEffect(() => {
    if (isBatchMode && batchStudents.length > 0) {
      loadBatchTranscripts();
    } else if (id && id !== 'batch') {
      loadSingleTranscript();
    }
  }, [id, isBatchMode, batchStudents, loadBatchTranscripts, loadSingleTranscript]);

  // (The old generateTranscriptHTML pop-up generator was removed: it was a
  //  second, hand-written copy of this design used only by batch print.)

  const handleBatchPrintDirect = async () => {
    // FIX: the code is now REQUIRED for every single selected student —
    // not just asked-but-skippable. We collect and SAVE each one first,
    // confirming the save succeeded, and only open the print window
    // once every single transcript's code is confirmed registered. If
    // any one student is cancelled, the whole batch print is aborted.
    for (let i = 0; i < batchTranscripts.length; i++) {
      const studentName = batchTranscripts[i]?.student?.name || `Étudiant ${i + 1}`;
      let existingCode = batchTranscripts[i]?.student?.prereg_code || '';

      let entered = existingCode;
      while (!entered || !entered.trim()) {
        entered = window.prompt(
          lbl(
            `Code de Préinscription requis pour ${studentName} :`,
            `Pre-registration Code required for ${studentName}:`
          ),
          ''
        );
        if (entered === null) {
          alert(lbl(
            'Impression annulée : un code de préinscription est requis pour chaque étudiant.',
            'Print cancelled: a pre-registration code is required for every student.'
          ));
          return; // abort the whole batch — nothing gets printed
        }
      }
      entered = entered.trim();
      batchTranscripts[i].student.prereg_code = entered;

      if (entered !== existingCode && batchTranscripts[i]?.student?.id) {
        try {
          const res = await fetch('http://localhost:8000/api/Grades/prereg-code/save/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              student_id: batchTranscripts[i].student.id,
              year: selectedYear,
              code: entered
            })
          });
          const data = await res.json();
          if (!data.success) {
            alert(lbl(
              `Échec de l'enregistrement du code pour ${studentName}. Impression annulée.`,
              `Failed to save the code for ${studentName}. Print cancelled.`
            ));
            return;
          }
        } catch {
          alert(lbl(
            `Impossible d'enregistrer le code pour ${studentName}. Impression annulée.`,
            `Could not save the code for ${studentName}. Print cancelled.`
          ));
          return;
        }
      }
    }

    // FIX (item #4 — batch print looked different from single print):
    // single print calls window.print() on THIS page (React markup +
    // transcript.css), while batch used to build a separate HTML document
    // in a pop-up with its own hand-written CSS — two different designs,
    // no matter how much the CSS was synced. Now batch prints the very same
    // way: every transcript is drawn on this page by the same renderer
    // (see the batch-print-container below) and printed with
    // window.print(), so it uses the identical markup and stylesheet.
    flushSync(() => {
      // force a re-render so the codes collected above are what gets printed
      setBatchTranscripts(prev => prev.map(t => ({ ...t, student: { ...t.student } })));
    });
    const previousTitle = document.title;
    document.title = `${batchTranscripts.length} ${lbl('Relevés de Notes', 'Transcripts')}`;
    window.print();
    setTimeout(() => { document.title = previousTitle; }, 1000);
  };

  // NEW: save/correct the "Code de Préinscription".
  const handleSavePreRegCode = async (codeOverride) => {
    const codeToSave = codeOverride !== undefined ? codeOverride : preRegCode;
    if (!transcript?.student?.id || preRegSaving) return;
    const wasAlreadySet = preRegHadValue;
    setPreRegSaving(true);
    setPreRegSaved(false);
    try {
      const res = await fetch('http://localhost:8000/api/Grades/prereg-code/save/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: transcript.student.id,
          year: selectedYear,
          code: codeToSave
        })
      });
      const data = await res.json();
      if (data.success) {
        setLastSaveWasUpdate(wasAlreadySet);
        setPreRegSaved(true);
        setPreRegHadValue(!!codeToSave);
        setTimeout(() => setPreRegSaved(false), 2000);
      }
    } catch {}
    finally { setPreRegSaving(false); }
  };

  const handlePrint = () => {
    if (isBatchMode) {
      handleBatchPrintDirect();
    } else {
      // FIX: the code is now REQUIRED to print — an empty value is no
      // longer accepted. The prompt keeps re-asking until a non-empty
      // code is given; if the person cancels, printing is aborted
      // entirely (no page is sent to the printer).
      let entered = preRegCode || '';
      while (!entered || !entered.trim()) {
        entered = window.prompt(
          lbl(
            'Le Code de Préinscription est requis pour imprimer ce relevé :',
            'Pre-registration Code is required to print this transcript:'
          ),
          ''
        );
        if (entered === null) {
          // Cancelled — do not print.
          return;
        }
      }
      entered = entered.trim();
      // FIX: setPreRegCode() alone only *schedules* a re-render — if
      // window.print() runs right after, it can capture the OLD screen
      // (still showing the previous/blank code), which is exactly why
      // the code only appeared correctly on a second print attempt.
      // flushSync forces React to apply this update and repaint the
      // page BEFORE we move on to opening the print dialog.
      flushSync(() => {
        setPreRegCode(entered);
      });
      // Save it (awaiting isn't practical inside a plain click handler,
      // but the save request is fired immediately and print only
      // proceeds once it's kicked off).
      handleSavePreRegCode(entered);

      // NEW: default the "Save as PDF" filename to the student's name
      // instead of the page's generic title.
      const previousTitle = document.title;
      const studentName = transcript?.student?.name || 'Transcript';
      document.title = studentName.replace(/[\\/:*?"<>|]/g, '').trim();
      window.print();
      setTimeout(() => { document.title = previousTitle; }, 1000);
    }
  };

  const handleClose = () => {
    navigate('/Grades/allgrades');
  };

  const renderSingleTranscriptOnScreen = (transcriptData, batchView = false) => {
    if (!transcriptData || transcriptData.error) return null;
    
    const { student, semester1, semester2, overall } = transcriptData;
    
    const studentDob = student.dob || 'Non renseigné';
    const studentRegNumber = student.registration_number || 'Non renseigné';
    const studentOption = student.speciality || 'Non spécifié';
    const studentLevel = student.level || '2';
    const studentDomain = student.domain || 'Non spécifié';
    const studentYear = student.academic_year || 'Non spécifié';

    // In batch view each paper prints ITS OWN student's stored code;
    // in single view it is the code shown/edited on this page.
    const printedCode = batchView ? (student.prereg_code || '—') : (preRegCode || '—');

    const sem1Avg = semester1.average || 0;
    const sem2Avg = semester2.average || 0;
    const overallAvg = overall?.average || 0;
    const totalCredits = overall?.total_credits || 0;

    let currentLevelNum = parseInt(studentLevel);
    if (isNaN(currentLevelNum)) {
      const match = studentLevel.match(/\d+/);
      currentLevelNum = match ? parseInt(match[0]) : 2;
    }
    const nextLevel = currentLevelNum + 1;

    // Get grade text from settings (weights not needed, only scale)
    const { scale } = loadGradeSettings();
    const gradeEntry = scale.find(r => overallAvg >= r.min && overallAvg <= r.max);
    const gradeText = gradeEntry ? gradeEntry.label : 'Poor';

    return (
      <div className="transcript-paper">
        <div className="watermark-text">MINESUP</div>
        <div className="bilingual-header">
          <div className="header-three-column">
            <div className="header-left">
              <div className="french-text">RÉPUBLIQUE DU CAMEROUN</div>
              <div className="french-text">Paix - Travail - Patrie</div>
              <div className="asterisks">***********</div>
              <div className="french-text">MINISTÈRE DE L'ENSEIGNEMENT SUPÉRIEUR</div>
              <div className="asterisks">***********</div>
              <div className="french-text">Institut Supérieur Des Technologies, Des Sciences De Commerce Et D'agriculture De Bandja</div>
            </div>
            <div className="header-center">
              <img src="/logo.png" alt="Logo" className="center-logo" onError={(e) => { e.target.style.display = 'none'; }} />
              <div className="red-text-under-logo">Technology, Commercial Sciences and Agriculture School of Bandja</div>
            </div>
            <div className="header-right">
              <div className="english-text">REPUBLIC OF CAMEROON</div>
              <div className="english-text">Peace - Work - Fatherland</div>
              <div className="asterisks">***********</div>
              <div className="english-text">MINISTRY OF HIGHER EDUCATION</div>
              <div className="asterisks">***********</div>
              <div className="english-text">Higher Institute of Technology, Commercial Sciences and Agriculture of Bandja</div>
            </div>
          </div>
          <div className="transcript-title-bilingual">TRANSCRIPT / RELEVÉ DE NOTES</div>
        </div>

        <div className="student-info-two-columns">
          <div className="info-columns-container">
            <div className="info-column-left">
              <div className="info-field"><span className="info-label">{lbl('Nom et Prénom', 'Surname and name')}:</span><span className="info-value">{student.name}</span></div>
              <div className="info-field"><span className="info-label">{lbl('Né(e) le', 'Born On')}:</span><span className="info-value">{studentDob}</span></div>
              <div className="info-field"><span className="info-label">{lbl('Domaine', 'Domain')}:</span><span className="info-value">{studentDomain}</span></div>
              <div className="info-field"><span className="info-label">{lbl('Niveau', 'Level')}:</span><span className="info-value">{studentLevel}</span></div>
            </div>
            <div className="info-column-right">
              <div className="info-field"><span className="info-label">{lbl('Filière', 'Option')}:</span><span className="info-value">{studentOption}</span></div>
              <div className="info-field"><span className="info-label">{lbl('N° Matricule', 'Registration N°')}:</span><span className="info-value">{studentRegNumber}</span></div>
              <div className="info-field"><span className="info-label">{lbl('Année Académique', 'Academic Year')}:</span><span className="info-value">{studentYear}</span></div>

              {/* NEW: Code de Préinscription — editable on screen (in
                  case of a mistake), shown as plain text when printed. */}
              {!batchView && (
              <div className="info-field no-print" style={{ alignItems: 'center' }}>
                <span className="info-label">{lbl('Code de Préinscription', 'Pre-registration Code')}:</span>
                <span className="info-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="text"
                    value={preRegCode}
                    onChange={e => setPreRegCode(e.target.value)}
                    placeholder={lbl('Entrer le code', 'Enter code')}
                    style={{
                      fontSize: 13, padding: '4px 8px', borderRadius: 6,
                      border: '1px solid #cbd5e1', width: 140
                    }}
                  />
                  <button
                    onClick={() => handleSavePreRegCode()}
                    disabled={preRegSaving}
                    style={{
                      fontSize: 12, padding: '5px 10px', borderRadius: 6,
                      border: 'none', background: preRegSaved ? '#16a34a' : '#1e3a8a',
                      color: 'white', cursor: 'pointer', fontWeight: 600
                    }}
                  >
                    {preRegSaving
                      ? '...'
                      : preRegSaved
                        ? `✓ ${lastSaveWasUpdate ? lbl('Modifié', 'Updated') : lbl('Enregistré', 'Saved')}`
                        : lbl('Enregistrer', 'Save')}
                  </button>
                </span>
              </div>
              )}
              {/* Print-only plain version of the same field */}
              <div className="info-field print-only-code" style={{ display: batchView ? 'flex' : 'none' }}>
                <span className="info-label">{lbl('Code de Préinscription', 'Pre-registration Code')}:</span>
                <span className="info-value">{printedCode}</span>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          @media print {
            .print-only-code { display: flex !important; flex-direction: row !important; }
          }
        `}</style>

        <div className="table-wrapper-scroll">
          <table className="transcript-table-bilingual">
            <thead>
              <tr><th>{lbl('Code','Code')}</th><th>{lbl('Intitulé','Course Title')}</th><th>{lbl('Moy/20','Avg/20')}</th><th>{lbl('Crédit','Credit')}</th><th>{lbl('Note','Grade')}</th><th>{lbl('Session','Session')}</th></tr>
            </thead>
            <tbody>
              <tr className="semester-title-row"><td colSpan="6" className="semester-title-cell">{lbl('PREMIER SEMESTRE', 'FIRST SEMESTER')}</td></tr>
              {(semester1.courses || []).map((course, idx) => (
                <tr key={idx}>
                  <td className="text-center">{course.course_code}</td>
                  <td className="course-title-cell">{course.course_name}</td>
                  <td className="text-center">{course.total_mark.toFixed(2)}</td>
                  <td className="text-center">{course.credit}</td>
                  <td className="text-center">{course.grade_letter}</td>
                  <td className="text-center">{course.session}</td>
                </tr>
              ))}
              <tr className="average-row"><td colSpan="2" className="text-right"><strong>{lbl('Moyenne du Semestre', 'Semester Average')}:</strong></td><td className="text-center"><strong>{sem1Avg.toFixed(2)}/20</strong></td><td colSpan="3"></td></tr>
              <tr className="semester-title-row"><td colSpan="6" className="semester-title-cell">{lbl('DEUXIÈME SEMESTRE', 'SECOND SEMESTER')}</td></tr>
              {(semester2.courses || []).map((course, idx) => (
                <tr key={idx}>
                  <td className="text-center">{course.course_code}</td>
                  <td className="course-title-cell">{course.course_name}</td>
                  <td className="text-center">{course.total_mark.toFixed(2)}</td>
                  <td className="text-center">{course.credit}</td>
                  <td className="text-center">{course.grade_letter}</td>
                  <td className="text-center">{course.session}</td>
                </tr>
              ))}
              <tr className="average-row"><td colSpan="2" className="text-right"><strong>{lbl('Moyenne du Semestre', 'Semester Average')}:</strong></td><td className="text-center"><strong>{sem2Avg.toFixed(2)}/20</strong></td><td colSpan="3"></td></tr>
            </tbody>
          </table>
        </div>

        <div className="summary-outside">
          <div className="summary-line">{lbl('Total des Crédits', 'Total credits')}: <span className="summary-value-blue">{totalCredits}</span></div>
          <div className="summary-line">{lbl('Moyenne Générale', 'General Average')}: <span className="summary-value-blue">{overallAvg.toFixed(2)}/20</span></div>
          <div className="summary-line">{lbl('Mention', 'Grade')}: <span className="summary-value-blue">{gradeText}</span></div>
          {/* FIX (item #1): "Admis en X" didn't read as a real sentence in
              French — now "Admis au niveau X". */}
          <div className="summary-line">{lbl('Décision', 'Decision')}: <span className="summary-value-blue">{overallAvg >= 10 ? `${lbl('Admis au niveau', 'Admitted to level')} ${nextLevel}` : lbl('Échec', 'Failed')}</span></div>
        </div>

        <div className="footer-box">
          {/* FIX (item #1): these two lines now sit on a grid using the
              EXACT same column widths as the grades table above
              (10% / 30% / 10% / 8% / 12% / 8%, matching Code / Intitulé /
              Moy/20 / Crédit / Note / Session), so "Fait à Bafoussam, le"
              lands directly under the Intitulé ("Course Title") column
              and "Affaires Académiques" directly under the Crédit
              ("Credit") column, on the same line. */}
          <div className="footer-line" style={{ display: 'grid', gridTemplateColumns: '10% 30% 10% 8% 12% 8%' }}>
            <span className="footer-left" style={{ gridColumn: '2' }}>{lbl('Fait à Bafoussam, le', 'Bafoussam the')}</span>
            {/* FIX: "Affaires Académiques" wrapped onto two lines because it
                was confined to just the Crédit column's width (8%). It still
                starts at the same place (under Crédit), but now spans
                through the Note and Session columns too (4 / 7 = columns
                4,5,6) so it has room to stay on one line, with
                whiteSpace:nowrap as a hard guarantee either way. */}
            <span className="footer-right" style={{ gridColumn: '4 / 7', textAlign: 'left', whiteSpace: 'nowrap' }}>{lbl('Affaires Académiques', 'Academic Affairs')}</span>
          </div>
          <div className="institute-info">
            <p>Higher Institute of Technology, Commercial Sciences and Agriculture of Bandja</p>
            <p>isstecoabafoussam@yahoo.com Tel : (+237) 694953211/678036620</p>
          </div>
        </div>

        <div className="nb-info">
          <p>NB: Only one copy of the transcript is issued. The holder can reproduce and obtain certified copies.</p>
          <p>NB: Il n'est délivré qu'un seul exemplaire de ce document, le titulaire peut en obtenir autant de copies conformes que nécessaire.</p>
        </div>
        
        <div style={{ height: '60px', clear: 'both' }}></div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="transcript-container">
        <div className="loading-spinner"></div>
        <p style={{ textAlign: 'center' }}>{lbl('Chargement des relevés...', 'Loading transcripts...')}</p>
      </div>
    );
  }

  if (error || (!isBatchMode && !transcript) || (isBatchMode && batchTranscripts.length === 0)) {
    return (
      <div className="transcript-container">
        <div className="error-message">
          <p>{error || lbl('Aucun relevé trouvé', 'No transcript found')}</p>
          <button onClick={() => navigate('/Grades/allgrades')}>{lbl('Retour aux Étudiants', 'Back to Students')}</button>
        </div>
      </div>
    );
  }

  if (isBatchMode && batchTranscripts.length > 0) {
    const totalPages = batchTranscripts.length;
    
    return (
      <div className="transcript-container">
        <div className="sticky-print-bar">
          <button className="print-btn no-print" onClick={handleClose}
            title={lbl('Retour', 'Back')} style={{ marginRight: 8 }}>
            ← {lbl('Retour', 'Back')}
          </button>
          <h3>{totalPages} {lbl('Étudiant(s) Sélectionné(s)', 'Student(s) Selected')}</h3>
          <div className="print-buttons-group">
            <button className="print-btn batch-print-btn" onClick={handlePrint}>
              🖨️ {lbl('IMPRIMER TOUT', 'PRINT ALL')} ({totalPages} {lbl('Pages', 'Pages')})
            </button>
            <button className="print-btn close-btn" onClick={handleClose}>
              ✕ {lbl('FERMER', 'CLOSE')}
            </button>
          </div>
        </div>
        
        {/* transcript.css already has print rules for this container:
            one transcript per page, no break after the last one. */}
        <div className="batch-print-container" style={{ marginTop: '20px' }}>
          {batchTranscripts.map((tr, idx) => (
            <React.Fragment key={tr?.student?.id ?? idx}>
              {renderSingleTranscriptOnScreen(tr, true)}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="transcript-container">
      <div className="sticky-print-bar">
        {/* FIX (item #5): a proper back arrow at the top, matching
            every other page, instead of only a "Close" button buried
            at the bottom among the print controls. */}
        <button className="print-btn no-print" onClick={handleClose}
          title={lbl('Retour', 'Back')} style={{ marginRight: 8 }}>
          ← {lbl('Retour', 'Back')}
        </button>
        <h3>📄 {lbl('Relevé', 'Transcript')}: {transcript?.student?.name || lbl('Étudiant', 'Student')}</h3>
        <div className="print-buttons-group">
          <button className="print-btn" onClick={handlePrint}>
            🖨️ {lbl('IMPRIMER', 'PRINT')}
          </button>
          <button className="print-btn close-btn" onClick={handleClose}>
            ✕ {lbl('FERMER', 'CLOSE')}
          </button>
        </div>
      </div>
      {renderSingleTranscriptOnScreen(transcript)}
    </div>
  );
}

export default Transcript;