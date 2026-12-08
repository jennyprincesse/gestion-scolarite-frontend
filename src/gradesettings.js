// src/gradesettings.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './gradesettings.css';

export const DEFAULT_WEIGHTS = { cc: 30, exam: 70 };
export const DEFAULT_SCALE = [
  { grade: 'A', min: 16,   max: 20,    label: 'Excellent'   },
  { grade: 'B', min: 14,   max: 15.99, label: 'Very Good'   },
  { grade: 'C', min: 12,   max: 13.99, label: 'Good'        },
  { grade: 'D', min: 10,   max: 11.99, label: 'Fairly Good' },
  { grade: 'F', min: 0,    max: 9.99,  label: 'Poor / Fail' },
];

export function loadGradeSettings() {
  try {
    const w = localStorage.getItem('gradeWeights');
    const s = localStorage.getItem('gradeScale');
    return {
      weights: w ? JSON.parse(w) : DEFAULT_WEIGHTS,
      scale:   s ? JSON.parse(s) : DEFAULT_SCALE,
    };
  } catch {
    return { weights: DEFAULT_WEIGHTS, scale: DEFAULT_SCALE };
  }
}

function GradeSettings() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [scale,   setScale]   = useState(DEFAULT_SCALE);
  const [saved,   setSaved]   = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => {
    const { weights: w, scale: s } = loadGradeSettings();
    setWeights(w);
    setScale(s);
  }, []);

  const handleCCChange = (val) => {
    const cc = Math.min(100, Math.max(0, parseInt(val) || 0));
    setWeights({ cc, exam: 100 - cc });
  };

  const handleScaleChange = (idx, field, val) => {
    setScale(prev => prev.map((row, i) =>
      i === idx
        ? { ...row, [field]: (field === 'grade' || field === 'label') ? val : parseFloat(val) || 0 }
        : row
    ));
  };

  const validate = () => {
    if (weights.cc + weights.exam !== 100) {
      setError(t('ccExamWeightError'));
      return false;
    }
    for (let i = 0; i < scale.length; i++) {
      if (scale[i].min > scale[i].max) {
        setError(`${t('letter')} ${i + 1}: ${t('minMaxError')}`);
        return false;
      }
    }
    setError('');
    return true;
  };

  const handleSave = () => {
    if (!validate()) return;
    localStorage.setItem('gradeWeights', JSON.stringify(weights));
    localStorage.setItem('gradeScale',   JSON.stringify(scale));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    setWeights(DEFAULT_WEIGHTS);
    setScale(DEFAULT_SCALE);
    localStorage.setItem('gradeWeights', JSON.stringify(DEFAULT_WEIGHTS));
    localStorage.setItem('gradeScale',   JSON.stringify(DEFAULT_SCALE));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const sampleCC   = 14;
  const sampleExam = 16;
  const preview    = parseFloat(
    ((sampleCC * weights.cc + sampleExam * weights.exam) / 100).toFixed(2)
  );
  const previewGrade = scale.find(r => preview >= r.min && preview <= r.max)?.grade || 'F';
  const previewLabel = scale.find(r => preview >= r.min && preview <= r.max)?.label || 'Poor';

  return (
    <div className="gs-container">
      <div className="gs-card">
        {/* Back arrow (item #1) */}
        <button type="button" onClick={() => navigate(-1)} title={t('back') || 'Back'}
          style={{ display:'inline-flex', alignItems:'center', gap:6, background:'#7c3aed', border:'none', borderRadius:8, padding:'8px 14px', fontSize:14, fontWeight:700, color:'white', cursor:'pointer', marginBottom: 14 }}>
          {t('back') || '← Back'}
        </button>
        <h2 className="gs-title">⚙️ {t('gradeSettingsTitle')}</h2>
        <p className="gs-subtitle">
          {t('gradeSettingsSubtitle')}
        </p>

        {error && <div className="gs-msg error">{error}</div>}
        {saved && <div className="gs-msg success">✅ {t('settingsSavedSuccess')}</div>}

        {/* ── WEIGHTS ── */}
        <section className="gs-section">
          <h3 className="gs-section-title">📊 {t('assessmentWeights')}</h3>
          <p className="gs-section-desc">
            {t('weightsTotalHint')}&nbsp;
            {t('formula')}: <code>(CC × {weights.cc}% + Exam × {weights.exam}%) / 100</code>
          </p>

          <div className="gs-weight-row">
            <div className="gs-weight-block cc">
              <label>{t('continuousAssessment')}</label>
              <div className="gs-slider-wrap">
                <input
                  type="range" min="0" max="100" step="5"
                  value={weights.cc}
                  onChange={e => handleCCChange(e.target.value)}
                  className="gs-slider cc-slider"
                />
                <span className="gs-pct">{weights.cc}%</span>
              </div>
            </div>

            <div className="gs-divider">+</div>

            <div className="gs-weight-block exam">
              <label>{t('finalExamNormal')}</label>
              <div className="gs-slider-wrap">
                <input
                  type="range" min="0" max="100" step="5"
                  value={weights.exam}
                  onChange={e => handleCCChange(100 - (parseInt(e.target.value) || 0))}
                  className="gs-slider exam-slider"
                />
                <span className="gs-pct">{weights.exam}%</span>
              </div>
            </div>

            <div className="gs-divider">=</div>

            <div className={`gs-total ${weights.cc + weights.exam === 100 ? 'ok' : 'err'}`}>
              {weights.cc + weights.exam}%
            </div>
          </div>

          <div className="gs-preview">
            <span>{t('livePreview')} — CC: <strong>{sampleCC}/20</strong>, Exam: <strong>{sampleExam}/20</strong></span>
            <span className="gs-preview-arrow">→</span>
            <span className="gs-preview-result">
              {t('average')}: <strong>{preview}/20</strong> &nbsp;|&nbsp;
              {t('grade')}: <strong>{previewGrade}</strong> &nbsp;|&nbsp;
              {previewLabel}
            </span>
          </div>
        </section>

        {/* ── GRADING SCALE ── */}
        <section className="gs-section">
          <h3 className="gs-section-title">📋 {t('gradingScale')}  <span className="gs-pass-note">{t('passNote')}</span></h3>
          <p className="gs-section-desc">
            {t('editScaleHint')}
          </p>

          <div className="gs-table-wrap">
            <table className="gs-table">
              <thead>
                <tr>
                  <th>{t('letter')}</th>
                  <th>{t('minScore')}</th>
                  <th>{t('maxScore')}</th>
                  <th>{t('label')}</th>
                  <th>{t('status')}</th>
                </tr>
              </thead>
              <tbody>
                {scale.map((row, idx) => (
                  <tr key={idx} className={row.min >= 10 ? 'gs-pass-row' : 'gs-fail-row'}>
                    <td>
                      <input
                        className="gs-input grade-input"
                        value={row.grade}
                        maxLength={2}
                        onChange={e => handleScaleChange(idx, 'grade', e.target.value.toUpperCase())}
                      />
                    </td>
                    <td>
                      <input
                        type="number" className="gs-input"
                        value={row.min} min="0" max="20" step="0.5"
                        onChange={e => handleScaleChange(idx, 'min', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number" className="gs-input"
                        value={row.max} min="0" max="20" step="0.5"
                        onChange={e => handleScaleChange(idx, 'max', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="gs-input label-input"
                        value={row.label}
                        onChange={e => handleScaleChange(idx, 'label', e.target.value)}
                      />
                    </td>
                    <td className="gs-center">
                      <span className={`gs-badge ${row.min >= 10 ? 'pass' : 'fail'}`}>
                        {row.min >= 10 ? t('pass') : t('fail')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── ASSESSMENT TYPES ── */}
        <section className="gs-section">
          <h3 className="gs-section-title">📝 {t('assessmentTypes')}</h3>
          <div className="gs-types">
            <div className="gs-type-card cc-card">
              <div className="gs-type-icon">📝</div>
              <div className="gs-type-name">{t('ccFullName')}</div>
              <div className="gs-type-desc">
                {t('ccDesc')}
              </div>
              <div className="gs-type-weight">{t('currentWeight')}: <strong>{weights.cc}%</strong></div>
            </div>
            <div className="gs-type-card exam-card">
              <div className="gs-type-icon">📖</div>
              <div className="gs-type-name">{t('normalFullName')}</div>
              <div className="gs-type-desc">
                {t('normalDesc')}
              </div>
              <div className="gs-type-weight">{t('currentWeight')}: <strong>{weights.exam}%</strong></div>
            </div>
          </div>
        </section>

        <div className="gs-btn-row">
          <button className="gs-btn reset" onClick={handleReset}>↩ {t('resetToDefaults')}</button>
          <button className="gs-btn save"  onClick={handleSave}>💾 {t('saveSettings')}</button>
        </div>
      </div>
    </div>
  );
}

export default GradeSettings;
