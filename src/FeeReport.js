// FeeReport.js — full report of all payments in the institute
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

const BASE = 'http://localhost:8000/api/Fees';

function FeeReport() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [report, setReport]         = useState(null);
  const [overview, setOverview]     = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [yearId, setYearId]         = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('selectedAcademicYear');
    if (saved) setSelectedYear(saved);
    const h = e => setSelectedYear(e.detail.year);
    window.addEventListener('academicYearChanged', h);
    return () => window.removeEventListener('academicYearChanged', h);
  }, []);

  useEffect(() => {
    if (!selectedYear) return;
    const yv = selectedYear.split('-')[0];
    fetch('http://localhost:8000/api/academic-years/')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const f = d.years.find(y => String(y.raw_year || y.name) === yv);
          if (f) setYearId(f.id);
        }
      }).catch(() => {});
  }, [selectedYear]);

  const fetchData = useCallback(async () => {
    if (!yearId) return;
    setLoading(true); setError('');
    try {
      // Pension report
      const rRes   = await fetch(`${BASE}/report/?year_id=${yearId}`);
      const rData  = await rRes.json();

      // Full overview (all students, no filter) for registration summary
      const oRes   = await fetch(`${BASE}/overview/?year_id=${yearId}`);
      const oData  = await oRes.json();

      if (rData.success) setReport(rData);
      if (oData.success) setOverview(oData);
      if (!rData.success) setError(rData.error || 'Error');
    } catch { setError('Cannot connect to server'); }
    finally { setLoading(false); }
  }, [yearId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const hdr = (bg) => ({
    background: bg, color:'white',
    padding:'14px 20px', fontWeight:700, fontSize:15, margin:0
  });

  const card = {
    background:'white', borderRadius:14,
    boxShadow:'0 2px 10px rgba(0,0,0,0.06)',
    overflow:'hidden', marginBottom:20
  };

  // Registration stats from overview
  const regComplete  = overview ? overview.summary.registration_complete  : 0;
  const regPending   = overview ? overview.summary.registration_pending   : 0;
  const totalStudents= overview ? overview.summary.total_students         : 0;
  const penFull      = overview ? overview.summary.pension_fully_paid     : 0;
  const penPartial   = overview ? overview.summary.pension_partial        : 0;
  const penUnpaid    = overview ? overview.summary.pension_unpaid         : 0;

  return (
    <div style={{ padding:'24px 28px 80px', background:'#f8fafc', minHeight:'100vh' }}>
      <style>{`
        @media print {
          .no-print { display:none !important; }
          .feereport-print-title { display:block !important; }
          body { background:white !important; }
          table { font-size: 10px !important; }
          th, td { padding: 6px 8px !important; }
          /* FIX (item #14): same scroll-artifact fix as the other Fees
             print pages — the on-screen table area scrolls for comfort,
             but that must not carry over to the printed page. */
          .table-wrapper, .table-container {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
          }
          @page { size: A4 landscape; margin: 10mm; }
          .print-only-logo-header { display:flex !important; justify-content:center; margin-bottom:8px; }
        }
        .feereport-print-title { display:none; }
      `}</style>

      {/* Print-only logo header — same icon as the sidebar/transcript. */}
      <div className="print-only-logo-header" style={{ display:'none' }}>
        <img src="/logo.png" alt="Logo" style={{ width:44, height:44, objectFit:'contain' }} />
      </div>

      {/* Print-only title — the colored header/back-button below are
          hidden on paper, so this plain heading replaces them. */}
      <h2 className="feereport-print-title" style={{ margin:'0 0 12px' }}>
        {t('feeReport')} — {selectedYear}
      </h2>

      {/* Header */}
      <div className="no-print" style={{
        background:'linear-gradient(135deg,#064e3b,#10b981)',
        color:'white', borderRadius:14, padding:'16px 24px',
        marginBottom:24, display:'flex',
        justifyContent:'space-between', alignItems:'center'
      }}>
        <div>
          <div style={{ fontSize:18, fontWeight:700 }}>{t('feeReport')}</div>
          <div style={{ opacity:0.85, fontSize:12 }}>{t('feeReportDesc')} — {selectedYear}</div>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          {report && (
            <button onClick={() => window.print()} style={{
              background:'rgba(255,255,255,0.2)', color:'white', border:'none',
              padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13, fontWeight:600
            }}>🖨️ {t('print') || 'Imprimer'}</button>
          )}
          <button onClick={() => navigate(-1)} style={{
            background:'rgba(255,255,255,0.2)', color:'white', border:'none',
            padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13
          }}>{t('back')}</button>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign:'center', padding:60 }}>
          <div style={{
            width:48, height:48, border:'4px solid #e2e8f0',
            borderTop:'4px solid #10b981', borderRadius:'50%',
            animation:'spin 1s linear infinite', margin:'0 auto 16px'
          }}/>
          <p style={{ color:'#64748b' }}>{t('loading')}</p>
        </div>
      )}

      {error && (
        <div style={{ background:'#fee2e2', color:'#991b1b', padding:16,
          borderRadius:10, marginBottom:16 }}>{error}</div>
      )}

      {!loading && !error && !report && (
        <div style={{ textAlign:'center', padding:60, color:'#94a3b8' }}>
          {t('selectYear')}
        </div>
      )}

      {!loading && !error && report && (
        <>
          {/* Grand total */}
          <div style={{
            background:'linear-gradient(135deg,#064e3b,#10b981)',
            color:'white', borderRadius:14, padding:'16px 24px',
            marginBottom:18, display:'flex',
            justifyContent:'space-between', alignItems:'center'
          }}>
            <div>
              <div style={{ fontSize:12, opacity:0.85 }}>{t('grandTotal')}</div>
              <div style={{ fontSize:26, fontWeight:800 }}>
                {report.grand_total_pension_collected.toLocaleString()} F
              </div>
            </div>
          </div>

          {/* Registration summary */}
          {overview && (
            <div style={card}>
              <div style={hdr('#1e3a8a')}>{t('registrationSummary')}</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:0 }}>
                {[
                  { label:t('totalRegistered'), val:totalStudents, color:'#3b82f6' },
                  { label:t('completeReg'),     val:regComplete,   color:'#16a34a' },
                  { label:t('incompleteReg'),   val:regPending,    color:'#dc2626' },
                ].map((s,i) => (
                  <div key={i} style={{
                    padding:'14px', textAlign:'center',
                    borderRight: i < 2 ? '1px solid #f1f5f9' : 'none'
                  }}>
                    <div style={{ fontSize:22, fontWeight:800, color:s.color }}>{s.val}</div>
                    <div style={{ fontSize:11.5, color:'#64748b', marginTop:3 }}>{s.label}</div>
                    {totalStudents > 0 && (
                      <div style={{ fontSize:10.5, color:'#94a3b8' }}>
                        {Math.round((s.val/totalStudents)*100)}%
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Pension stats */}
              <div style={{ borderTop:'1px solid #f1f5f9' }}>
                <div style={{ padding:'11px 18px', fontWeight:700,
                  color:'#475569', fontSize:11.5, textTransform:'uppercase' }}>
                  {t('pension')}
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)' }}>
                  {[
                    { label:t('paid'),           val:penFull,    color:'#16a34a' },
                    { label:'Partial',            val:penPartial, color:'#d97706' },
                    { label:t('unpaidStudents'),  val:penUnpaid,  color:'#dc2626' },
                  ].map((s,i) => (
                    <div key={i} style={{
                      padding:'12px', textAlign:'center',
                      borderRight: i < 2 ? '1px solid #f1f5f9' : 'none'
                    }}>
                      <div style={{ fontSize:20, fontWeight:800, color:s.color }}>{s.val}</div>
                      <div style={{ fontSize:11.5, color:'#64748b', marginTop:3 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Pension by class */}
          <div style={card}>
            <div style={hdr('#1e293b')}>{t('pensionByClass')}</div>
            {report.classes.length === 0 ? (
              <div style={{ textAlign:'center', padding:40, color:'#94a3b8' }}>
                {t('noData')}
              </div>
            ) : (
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead style={{ background:'#f8fafc' }}>
                  <tr>
                    {[t('speciality'), t('level'), t('studentsCount'),
                      t('pensionPerStudent'), t('expectedTotal'),
                      t('collected'), t('remainingF')].map(h => (
                      <th key={h} style={{ padding:'10px', fontSize:10.5,
                        textTransform:'uppercase', color:'#475569',
                        textAlign:'center', fontWeight:700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.classes.map((c, i) => {
                    const pct = c.expected_total > 0
                      ? Math.round((c.collected / c.expected_total) * 100) : 0;
                    return (
                      <tr key={i} style={{ borderBottom:'1px solid #f1f5f9',
                        background: i%2===0 ? 'white' : '#f8fafc' }}>
                        <td style={{ padding:'9px', fontWeight:600, fontSize:12.5 }}>{c.speciality}</td>
                        <td style={{ padding:'9px', textAlign:'center', fontSize:12.5 }}>{c.level}</td>
                        <td style={{ padding:'9px', textAlign:'center', fontWeight:700, fontSize:12.5 }}>
                          {c.total_students}
                        </td>
                        <td style={{ padding:'9px', textAlign:'center', fontSize:12.5 }}>
                          {c.pension_per_student.toLocaleString()}
                        </td>
                        <td style={{ padding:'9px', textAlign:'center', fontSize:12.5 }}>
                          {c.expected_total.toLocaleString()}
                        </td>
                        <td style={{ padding:'9px', textAlign:'center',
                          fontWeight:700, fontSize:12.5, color:'#16a34a' }}>
                          {c.collected.toLocaleString()}
                          <div style={{ fontSize:9.5, color:'#94a3b8', fontWeight:400 }}>
                            ({pct}%)
                          </div>
                        </td>
                        <td style={{ padding:'9px', textAlign:'center',
                          fontWeight:700, fontSize:12.5,
                          color: c.remaining > 0 ? '#dc2626' : '#16a34a' }}>
                          {c.remaining.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default FeeReport;
