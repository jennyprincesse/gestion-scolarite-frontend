// StudentFees.js — v5
// Fix 1: After registration redirect → shows checklist + pension balance (not pension config)
// Fix 2: When no pension configured → show "set pension" form inline (not redirect to config page)
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

const BASE = 'http://localhost:8000/api/Fees';

function StudentFees() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const [checklist, setChecklist] = useState(null);
  const [pension, setPension]     = useState(null);
  const [yearId, setYearId]       = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate]     = useState(new Date().toISOString().split('T')[0]);
  const [payNotes, setPayNotes]   = useState('');
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [message, setMessage]     = useState({ text:'', type:'' });
  const [editingPayment, setEditingPayment] = useState(null);

  // For inline pension config when not yet set
  const [inlinePensionAmount, setInlinePensionAmount] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // Year
  useEffect(() => {
    const saved = sessionStorage.getItem('selectedAcademicYear');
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

  const fetchAll = useCallback(async () => {
    if (!yearId) return;
    setLoading(true);
    try {
      const [cRes, pRes] = await Promise.all([
        fetch(`${BASE}/checklist/${id}/?year_id=${yearId}`),
        fetch(`${BASE}/pension/${id}/?year_id=${yearId}`)
      ]);
      const cData = await cRes.json();
      const pData = await pRes.json();
      if (cData.success) setChecklist(cData);
      if (pData.success) setPension(pData);
    } catch {
      setMessage({ text: lang === 'fr' ? 'Impossible de contacter le serveur' : 'Cannot connect to server', type:'error' });
    } finally { setLoading(false); }
  }, [id, yearId, lang]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Tick / untick checklist item
  const toggleItem = async (itemId, current) => {
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/checklist/tick/`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ stud_id:id, year_id:yearId, item_id:itemId, is_brought:!current })
      });
      const data = await res.json();
      if (data.success) { fetchAll(); }
      else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
    finally { setSaving(false); }
  };

  // Save pension config inline (when not set yet)
  const savePensionConfig = async () => {
    if (!inlinePensionAmount || parseFloat(inlinePensionAmount) <= 0) {
      setMessage({ text: lang==='fr' ? 'Entrez un montant valide.' : 'Enter a valid amount.', type:'error' }); return;
    }
    if (!pension?.student?.speciality_id || !pension?.student?.level_id) {
      setMessage({ text: lang==='fr' ? 'Spécialité ou niveau manquant.' : 'Speciality or level missing.', type:'error' }); return;
    }
    setSavingConfig(true);
    try {
      const res = await fetch(`${BASE}/pension-config/save/`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          speciality_id: pension.student.speciality_id,
          level_id: pension.student.level_id,
          year_id: yearId,
          total_amount: parseFloat(inlinePensionAmount)
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lang==='fr' ? '✅ Pension configurée !' : '✅ Pension configured!', type:'success' });
        setInlinePensionAmount('');
        fetchAll();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
    finally { setSavingConfig(false); }
  };

  // Record pension payment
  const recordPayment = async () => {
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) { setMessage({ text: lang==='fr' ? 'Montant invalide.' : 'Invalid amount.', type:'error' }); return; }
    if (pension && pension.remaining <= 0) { setMessage({ text: t('fullyPaid'), type:'error' }); return; }
    if (pension && amt > pension.remaining) {
      setMessage({ text: lang==='fr' ? `Max: ${pension.remaining.toLocaleString()} F` : `Max allowed: ${pension.remaining.toLocaleString()} F`, type:'error' }); return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/pension/pay/`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          stud_id:id, year_id:yearId, amount_paid:amt, payment_date:payDate, notes:payNotes,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || '',
          academic_year: selectedYear || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text: lang==='fr' ? '✅ Paiement enregistré !' : '✅ Payment recorded!', type:'success' });
        setPayAmount(''); setPayNotes('');
        fetchAll();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
    finally { setSaving(false); }
  };

  // Update payment amount
  const updatePayment = async (paymentId, newAmount) => {
    if (!newAmount || parseFloat(newAmount) <= 0) { setMessage({ text: lang==='fr' ? 'Montant invalide.' : 'Invalid amount.', type:'error' }); return; }
    try {
      const res = await fetch(`${BASE}/pension/update/${paymentId}/`, {
        method:'PUT', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          amount_paid: parseFloat(newAmount),
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) { setMessage({ text: lang==='fr' ? '✅ Paiement modifié !' : '✅ Payment updated!', type:'success' }); setEditingPayment(null); fetchAll(); }
      else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  // Delete payment
  const deletePayment = async (paymentId) => {
    if (!window.confirm(lang==='fr' ? 'Supprimer ce paiement ?' : 'Delete this payment?')) return;
    try {
      await fetch(`${BASE}/pension/delete/${paymentId}/`, { method:'DELETE' });
      setMessage({ text: lang==='fr' ? '✅ Paiement supprimé.' : '✅ Payment deleted.', type:'success' });
      fetchAll();
    } catch { setMessage({ text:'❌ Error', type:'error' }); }
  };

  // Print receipt — saves payment data to sessionStorage then opens /fees/receipt in a new tab
  const printReceipt = (payment) => {
    const student = checklist?.student || pension?.student;

    // FIX (#1): include every payment made up to and including this one
    // (sorted by date, then by payment_id as a tiebreaker), so reprinting
    // an OLDER receipt never shows payments made after it, and its
    // "total paid" / "remaining balance" are FROZEN as they were at that
    // point in time — not recalculated from the current/live totals.
    // Previously this used pension.total_paid / pension.remaining
    // directly, which always reflect the LATEST state, so every old
    // receipt incorrectly showed the same (most recent) balance.
    const allPayments = [...(pension?.payments || [])].sort((a, b) => {
      const d = new Date(a.payment_date) - new Date(b.payment_date);
      return d !== 0 ? d : a.payment_id - b.payment_id;
    });
    const idx = allPayments.findIndex(p => p.payment_id === payment.payment_id);
    const paymentsUpToThis = idx >= 0 ? allPayments.slice(0, idx + 1) : allPayments;

    const totalPension = pension?.total_pension || 0;
    const totalPaidAsOfThisReceipt = paymentsUpToThis.reduce(
      (sum, p) => sum + Number(p.amount_paid), 0
    );
    const remainingAsOfThisReceipt = Math.max(0, totalPension - totalPaidAsOfThisReceipt);

    // FIX (#2): items brought for registration must appear on the receipt.
    // Bug was `checklist?.items` — the actual field returned by the
    // checklist endpoint is `checklist.checklist` (see fetchAll above).
    // Cumulative: a receipt only shows items brought ON OR BEFORE its own
    // payment date, so an earlier receipt never shows items brought later,
    // and each new receipt naturally includes everything from the
    // previous one plus whatever was brought since.
    const broughtItems = (checklist?.checklist || [])
      .filter(i => i.is_brought && (!i.brought_date || i.brought_date <= payment.payment_date));

    const receiptData = {
      receiptNumber:   `RCPT-${payment.payment_id}-${new Date().getFullYear()}`,
      studentName:     student?.name      || 'N/A',
      matricule:       student?.registration_number || 'N/A',
      speciality:      student?.speciality || 'N/A',
      level:           student?.level      || 'N/A',
      academicYear:    selectedYear        || 'N/A',
      amountPaid:      payment.amount_paid,
      totalPension:    totalPension,
      totalPaidSoFar:  totalPaidAsOfThisReceipt,
      remaining:       remainingAsOfThisReceipt,
      paymentDate:     payment.payment_date,
      notes:           payment.notes            || '',
      institutionName: 'ISSTECOA',
      payments:        paymentsUpToThis,
      broughtItems:    broughtItems,
    };
    sessionStorage.setItem('feeReceipt', JSON.stringify(receiptData));
    window.open('/fees/receipt', '_blank');
  };

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:48, height:48, border:'4px solid #e2e8f0', borderTop:'4px solid #3498db', borderRadius:'50%', animation:'spin 1s linear infinite', margin:'0 auto 12px' }}/>
        <p style={{ color:'#64748b' }}>{t('loading')}</p>
      </div>
    </div>
  );

  const student = checklist?.student || pension?.student;
  const allBrought = checklist ? checklist.total_items > 0 && checklist.brought_count === checklist.total_items : false;
  const pensionComplete = pension ? pension.total_pension > 0 && pension.total_paid >= pension.total_pension : false;
  const paidPct = pension && pension.total_pension > 0 ? Math.min(100, (pension.total_paid / pension.total_pension) * 100) : 0;
  const noPensionSet = pension && pension.total_pension === 0;

  const lbl = (fr, en) => lang === 'fr' ? fr : en;

  return (
    <div style={{ padding:'20px 28px 80px', background:'#f8fafc', minHeight:'100vh' }}>

      {/* Top banner */}
      {student && (
        <div style={{ background:'linear-gradient(135deg,#1e3a8a,#2980b9)', color:'white', borderRadius:14, padding:'18px 24px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}>
          <div>
            <div style={{ fontSize:22, fontWeight:700 }}>{student.name}</div>
            <div style={{ opacity:0.85, fontSize:14 }}>
              {student.registration_number || 'N/A'} · {student.speciality} · {student.level}
            </div>
          </div>
          <button onClick={() => navigate(-1)} style={{ background:'rgba(255,255,255,0.2)', color:'white', border:'none', padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13 }}>
            {t('backToOverview')}
          </button>
        </div>
      )}

      {message.text && (
        <div style={{ padding:'12px 18px', borderRadius:10, marginBottom:16, fontWeight:600, background: message.type==='success' ? '#dcfce7' : '#fee2e2', color: message.type==='success' ? '#166534' : '#991b1b', border:`1px solid ${message.type==='success' ? '#86efac' : '#fca5a5'}` }}>
          {message.text}
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>

        {/* Registration checklist */}
        {checklist && (
          <div style={{ background:'white', borderRadius:14, borderTop:`5px solid ${allBrought ? '#2ecc71' : '#3498db'}`, boxShadow:'0 4px 15px rgba(0,0,0,0.1)', overflow:'hidden' }}>
            <div style={{ background: allBrought ? '#e9f7ef' : '#eaf4fc', color: allBrought ? '#1e8449' : '#1a5276', padding:'14px 20px', fontWeight:700, fontSize:15, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span>{t('registrationChecklist')}</span>
              <span style={{ background: allBrought ? '#27ae60' : '#2980b9', color:'white', padding:'4px 12px', borderRadius:20, fontSize:12 }}>
                {checklist.brought_count}/{checklist.total_items} {allBrought ? `✅ ${t('complete')}` : ''}
              </span>
            </div>

            {checklist.checklist.map(item => (
              <div key={item.item_id} style={{ display:'flex', alignItems:'center', gap:14, padding:'13px 20px', borderBottom:'1px solid #f1f5f9', background: item.is_brought ? '#f0fdf4' : 'white', transition:'background 0.2s' }}>
                <input type="checkbox" checked={item.is_brought}
                  onChange={() => !saving && toggleItem(item.item_id, item.is_brought)}
                  disabled={saving}
                  style={{ width:20, height:20, cursor:'pointer', accentColor:'#27ae60', flexShrink:0 }} />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, fontSize:14, color: item.is_brought ? '#166534' : '#1e293b', textDecoration: item.is_brought ? 'line-through' : 'none' }}>{item.item_name}</div>
                  {item.description && <div style={{ fontSize:12, color:'#64748b' }}>{item.description}</div>}
                  {item.brought_date && <div style={{ fontSize:11, color:'#27ae60', marginTop:2 }}>✓ {t('broughtOn')} {item.brought_date}</div>}
                </div>
                <span style={{ background: item.is_brought ? '#dcfce7' : '#fee2e2', color: item.is_brought ? '#166534' : '#991b1b', padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                  {item.is_brought ? t('brought') : t('missing')}
                </span>
              </div>
            ))}

            <div style={{ padding:'14px 20px', background: allBrought ? '#dcfce7' : '#fff5f5', borderTop:`2px solid ${allBrought ? '#86efac' : '#fecaca'}`, textAlign:'center', fontWeight:700, fontSize:15, color: allBrought ? '#166534' : '#dc2626' }}>
              {allBrought ? `✅ ${t('complete')}` : `⏳ ${checklist.total_items - checklist.brought_count} ${t('missingItems')}`}
            </div>
          </div>
        )}

        {/* Pension Balance */}
        {pension && (
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

            <div style={{ background:'white', borderRadius:14, borderTop:`5px solid ${pensionComplete ? '#2ecc71' : '#9b59b6'}`, boxShadow:'0 4px 15px rgba(0,0,0,0.1)', overflow:'hidden' }}>
              <div style={{ background: pensionComplete ? '#e9f7ef' : '#f5eef8', color: pensionComplete ? '#1e8449' : '#6c3483', padding:'14px 20px', fontWeight:700, fontSize:15 }}>
                {t('pensionBalance')}
              </div>

              <div style={{ padding:'20px' }}>
                {/* FIX: When no pension configured → show inline config form, NOT a redirect button */}
                {noPensionSet ? (
                  <div>
                    <p style={{ color:'#1e293b', fontWeight:600, marginBottom:12 }}>
                      {lbl('Aucun montant de pension configuré pour cette classe.', 'No pension amount configured for this class yet.')}
                    </p>
                    <p style={{ fontSize:13, color:'#64748b', marginBottom:14 }}>
                      {lbl(`Filière: ${pension.student.speciality} | Niveau: ${pension.student.level}`, `Speciality: ${pension.student.speciality} | Level: ${pension.student.level}`)}
                    </p>
                    <input type="number" min="1"
                      value={inlinePensionAmount}
                      onChange={e => setInlinePensionAmount(e.target.value)}
                      style={{ width:'100%', padding:'10px 14px', border:'2px solid #e2e8f0', borderRadius:8, fontSize:14, marginBottom:10, boxSizing:'border-box' }} />
                    <button onClick={savePensionConfig} disabled={savingConfig} style={{ width:'100%', background:'#9b59b6', color:'white', border:'none', padding:'12px', borderRadius:8, fontWeight:700, fontSize:14, cursor:'pointer' }}>
                      {savingConfig ? lbl('Sauvegarde...', 'Saving...') : lbl('Définir la Pension', 'Set Pension Amount')}
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:14 }}>
                      <span style={{ color:'#1e293b' }}>{t('total')}: <strong>{pension.total_pension.toLocaleString()} F</strong></span>
                      <span style={{ color:'#27ae60' }}>{t('paid')}: <strong>{pension.total_paid.toLocaleString()} F</strong></span>
                    </div>
                    <div style={{ height:12, background:'#e2e8f0', borderRadius:99, overflow:'hidden', marginBottom:12 }}>
                      <div style={{ height:'100%', borderRadius:99, background: pensionComplete ? '#27ae60' : '#9b59b6', width:`${paidPct}%`, transition:'width 0.5s ease' }}/>
                    </div>
                    <div style={{ textAlign:'center', fontSize:20, fontWeight:800, color: pensionComplete ? '#27ae60' : '#c0392b' }}>
                      {pensionComplete ? t('fullyPaid') : `${pension.remaining.toLocaleString()} F ${t('remaining')}`}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Record payment — only when pension is configured and not fully paid */}
            {!noPensionSet && !pensionComplete && (
              <div style={{ background:'white', borderRadius:14, borderTop:'5px solid #27ae60', boxShadow:'0 4px 15px rgba(0,0,0,0.1)', padding:20 }}>
                <div style={{ fontWeight:700, color:'#1e293b', fontSize:15, marginBottom:14 }}>{t('recordPaymentBtn')}</div>
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <input type="number"
                    value={payAmount} onChange={e => setPayAmount(e.target.value)}
                    min="1" max={pension.remaining}
                    style={{ padding:'10px 14px', border:'2px solid #e2e8f0', borderRadius:8, fontSize:14 }} />
                  <input type="date" value={payDate} onChange={e => setPayDate(e.target.value)}
                    style={{ padding:'10px 14px', border:'2px solid #e2e8f0', borderRadius:8, fontSize:14 }} />
                  <input type="text" placeholder={t('notes')}
                    value={payNotes} onChange={e => setPayNotes(e.target.value)}
                    style={{ padding:'10px 14px', border:'2px solid #e2e8f0', borderRadius:8, fontSize:14 }} />
                  <button onClick={recordPayment} disabled={saving} style={{ background:'#9b59b6', color:'white', border:'none', padding:'12px', borderRadius:8, fontWeight:700, fontSize:14, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                    {saving ? t('loading') : t('savePayment')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment history */}
      {pension && pension.payments.length > 0 && (
        <div style={{ background:'white', borderRadius:14, borderTop:'5px solid #3498db', boxShadow:'0 4px 15px rgba(0,0,0,0.1)', overflow:'hidden' }}>
          <div style={{ background:'#eaf4fc', color:'#1a5276', padding:'14px 20px', fontWeight:700, fontSize:15 }}>{t('paymentHistory')}</div>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead style={{ background:'#f8fafc' }}>
              <tr>
                {['#', t('amountPaid'), t('date'), t('notes'), lbl('Modifier','Edit'), lbl('Reçu','Receipt'), t('delete')].map(h => (
                  <th key={h} style={{ padding:'12px', fontSize:12, textTransform:'uppercase', color:'#1e293b', textAlign:'center', fontWeight:700 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pension.payments.map((p, i) => (
                <tr key={p.payment_id} style={{ borderBottom:'1px solid #f1f5f9', background: editingPayment?.payment_id === p.payment_id ? '#fef9ec' : 'white' }}>
                  <td className="text-center" style={{ padding:'12px' }}>{i+1}</td>
                  <td className="text-center" style={{ padding:'12px' }}>
                    {editingPayment?.payment_id === p.payment_id ? (
                      <input type="number" value={editingPayment.amount_paid}
                        onChange={e => setEditingPayment(prev => ({ ...prev, amount_paid: e.target.value }))}
                        style={{ width:110, padding:'6px 8px', border:'2px solid #e67e22', borderRadius:6, fontWeight:700, fontSize:14, textAlign:'center' }} autoFocus />
                    ) : (
                      <span style={{ fontWeight:700, color:'#27ae60', fontSize:15 }}>{p.amount_paid.toLocaleString()} F</span>
                    )}
                  </td>
                  <td className="text-center" style={{ padding:'12px' }}>{p.payment_date}</td>
                  <td style={{ padding:'12px', color:'#1e293b' }}>{p.notes || '—'}</td>
                  <td className="text-center" style={{ padding:'12px' }}>
                    {editingPayment?.payment_id === p.payment_id ? (
                      <div style={{ display:'flex', gap:4, justifyContent:'center' }}>
                        <button onClick={() => updatePayment(p.payment_id, editingPayment.amount_paid)} style={{ background:'#e67e22', color:'white', border:'none', padding:'4px 10px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                          {lbl('OK','Save')}
                        </button>
                        <button onClick={() => setEditingPayment(null)} style={{ background:'#6c757d', color:'white', border:'none', padding:'4px 10px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setEditingPayment({ payment_id: p.payment_id, amount_paid: p.amount_paid })} style={{ background:'#e67e22', color:'white', border:'none', padding:'4px 12px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                        {lbl('Modifier','Edit')}
                      </button>
                    )}
                  </td>
                  <td className="text-center" style={{ padding:'12px' }}>
                    <button onClick={() => printReceipt(p)} style={{ background:'#0f766e', color:'white', border:'none', padding:'4px 12px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                      {lbl('Reçu','Receipt')}
                    </button>
                  </td>
                  <td className="text-center" style={{ padding:'12px' }}>
                    <button onClick={() => deletePayment(p.payment_id)} style={{ background:'#e74c3c', color:'white', border:'none', padding:'4px 12px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                      {t('delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default StudentFees;
