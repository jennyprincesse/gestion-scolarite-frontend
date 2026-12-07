// FeeReceipt.js
// Opened via: /fees/receipt  (payment data passed via sessionStorage)
// Prints automatically and can be reprinted manually.
// Fully bilingual (EN/FR) — uses LanguageContext.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './feereceipt.css';

function FeeReceipt() {
  const navigate  = useNavigate();
  const { lang }  = useLanguage();
  const lbl       = (fr, en) => lang === 'fr' ? fr : en;

  const [receipt, setReceipt] = useState(null);
  const [error,   setError]   = useState('');

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('feeReceipt');
      if (!raw) { setError(lbl('Aucune donnée de reçu trouvée.', 'No receipt data found.')); return; }
      setReceipt(JSON.parse(raw));
    } catch {
      setError(lbl('Erreur lors du chargement du reçu.', 'Error loading receipt.'));
    }
  }, []); // eslint-disable-line

  // Auto-print as soon as data loads
  useEffect(() => {
    if (receipt) {
      const t = setTimeout(() => window.print(), 600);
      return () => clearTimeout(t);
    }
  }, [receipt]);

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <p style={{ color: '#dc2626', fontSize: 16, marginBottom: 20 }}>{error}</p>
        <button onClick={() => {
          // FIX: this page always opens in a brand-new tab/window
          // (window.open from StudentFees.js), which has no browser
          // history to go back to — navigate(-1) silently did nothing.
          // Closing the tab is the correct "go back" here; if for some
          // reason it can't be closed (e.g. not opened via script),
          // fall back to browser history.
          window.close();
          setTimeout(() => navigate(-1), 100);
        }} className="receipt-back-btn">
          {lbl('Retour', 'Go Back')}
        </button>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
        {lbl('Chargement du reçu...', 'Loading receipt...')}
      </div>
    );
  }

  const {
    studentName,
    matricule,
    speciality,
    level,
    academicYear,
    amountPaid,
    totalPension,
    totalPaidSoFar,
    remaining,
    paymentDate,
    notes,
    payments,
    broughtItems,
  } = receipt;

  return (
    <div className="receipt-page">

      {/* Screen-only controls (hidden when printing) */}
      <div className="receipt-controls no-print">
        <button onClick={() => window.print()} className="receipt-print-btn">
          🖨️ {lbl('Imprimer', 'Print')}
        </button>
        <button onClick={() => {
          // FIX: this page always opens in a brand-new tab/window
          // (window.open from StudentFees.js), which has no browser
          // history to go back to — navigate(-1) silently did nothing.
          // Closing the tab is the correct "go back" here; if for some
          // reason it can't be closed (e.g. not opened via script),
          // fall back to browser history.
          window.close();
          setTimeout(() => navigate(-1), 100);
        }} className="receipt-back-btn">
          ← {lbl('Retour', 'Back')}
        </button>
      </div>

      {/* RECEIPT DOCUMENT */}
      <div className="receipt-document">

        {/* Header */}
        <div className="receipt-header">
          <img src="/logo.png" alt="Logo" className="receipt-logo" />
          <div className="receipt-institution">
            <p className="receipt-institution-sub">
              {lbl('Reçu de Paiement des Frais de Scolarité', 'Tuition Fee Payment Receipt')}
            </p>
          </div>
        </div>

        <div className="receipt-divider"/>

        {/* Date + Academic Year only — no receipt number */}
        <div className="receipt-meta-row">
          <div className="receipt-meta-item">
            <span className="receipt-meta-label">{lbl('Date de Paiement', 'Payment Date')}</span>
            <span className="receipt-meta-value">{paymentDate}</span>
          </div>
          <div className="receipt-meta-item">
            <span className="receipt-meta-label">{lbl('Année Académique', 'Academic Year')}</span>
            <span className="receipt-meta-value">{academicYear}</span>
          </div>
        </div>

        <div className="receipt-divider"/>

        {/* Student Info */}
        <div className="receipt-section-title">
          {lbl('Informations Étudiant', 'Student Information')}
        </div>
        <div className="receipt-info-grid">
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Nom Complet', 'Full Name')}</span>
            <span className="receipt-info-value receipt-bold">{studentName}</span>
          </div>
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Matricule', 'Matricule')}</span>
            <span className="receipt-info-value receipt-bold receipt-blue">{matricule}</span>
          </div>
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Filière', 'Speciality')}</span>
            <span className="receipt-info-value">{speciality}</span>
          </div>
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Niveau', 'Level')}</span>
            <span className="receipt-info-value">{lbl('Niveau', 'Level')} {level}</span>
          </div>
        </div>

        <div className="receipt-divider"/>

        {/* Payment Detail */}
        <div className="receipt-section-title">
          {lbl('Détail du Paiement', 'Payment Details')}
        </div>

        <div className="receipt-info-grid">
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Pension scolaire totale', 'Total school pension')}</span>
            <span className="receipt-info-value">{totalPension.toLocaleString()} F CFA</span>
          </div>
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Montant du présent paiement', 'Amount paid this transaction')}</span>
            <span className="receipt-info-value receipt-paid receipt-bold">{amountPaid.toLocaleString()} F CFA</span>
          </div>
          <div className="receipt-info-row">
            <span className="receipt-info-label">{lbl('Total payé à ce jour', 'Total paid to date')}</span>
            <span className="receipt-info-value">{totalPaidSoFar.toLocaleString()} F CFA</span>
          </div>
          <div className={`receipt-info-row ${remaining <= 0 ? 'receipt-row-zero' : 'receipt-row-remaining'}`}>
            <span className="receipt-info-label receipt-bold">{lbl('Solde restant', 'Remaining balance')}</span>
            <span className="receipt-info-value receipt-bold">
              {remaining <= 0
                ? `✅ ${lbl('Intégralement payé', 'Fully paid')}`
                : `${remaining.toLocaleString()} F CFA`
              }
            </span>
          </div>
        </div>

        {/* FIX (#1): payment history — every payment made so far, so this
            receipt (and every one printed after it) shows the full trail,
            not just today's transaction. */}
        {payments && payments.length > 1 && (
          <>
            <div className="receipt-section-title">
              {lbl('Historique des Paiements', 'Payment History')}
            </div>
            <div className="receipt-info-grid">
              {payments.map((p, idx) => (
                <div className="receipt-info-row" key={p.payment_id || idx}>
                  <span className="receipt-info-label">
                    {idx + 1}. {p.payment_date}
                    {/* FIX (item #13 — transparency): show the note
                        attached to THIS specific payment, right next to
                        it, in brackets — instead of only ever showing
                        one single note for the whole receipt. */}
                    {p.notes && <span style={{ fontStyle: 'italic', color: '#555' }}> ({p.notes})</span>}
                  </span>
                  <span className="receipt-info-value">
                    {Number(p.amount_paid).toLocaleString()} F CFA
                  </span>
                </div>
              ))}
            </div>
            <div className="receipt-divider"/>
          </>
        )}

        {/* FIX (#2): only the items the student has actually brought —
            not the full required checklist. */}
        {broughtItems && broughtItems.length > 0 && (
          <>
            <div className="receipt-section-title">
              {lbl('Pièces Fournies', 'Items Provided')}
            </div>
            <div className="receipt-info-grid">
              {broughtItems.map((it, idx) => (
                <div className="receipt-info-row" key={it.item_id || idx}>
                  <span className="receipt-info-label">{it.item_name}</span>
                  {it.brought_date && (
                    <span className="receipt-info-value receipt-item-date">{it.brought_date}</span>
                  )}
                </div>
              ))}
            </div>
            <div className="receipt-divider"/>
          </>
        )}

        {notes && !(payments && payments.length > 1) && (
          /* FIX (item #17): when the Payment History table above is
             showing (2+ payments), it already displays this exact note
             in brackets right next to its date and amount — repeating
             it down here was a pure duplicate. Only shown here now for
             a first/single payment, where the history table (and its
             inline note) isn't rendered at all. */
          <div className="receipt-notes">
            <span className="receipt-info-label">{lbl('Observation', 'Note')}: </span>
            <span>{notes}</span>
          </div>
        )}

        <div className="receipt-divider"/>

        {/* Signature area */}
        <div className="receipt-signature-row">
          <div className="receipt-signature-box">
            <div className="receipt-signature-line"/>
            <p className="receipt-signature-label">
              {lbl('Signature de l\'établissement', 'Institution Signature')}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="receipt-footer">
          <p>{lbl(
            'Ce reçu constitue la preuve officielle du paiement effectué. Conservez-le précieusement.',
            'This receipt constitutes official proof of the payment made. Please keep it in a safe place.'
          )}</p>
          
        </div>

      </div>
    </div>
  );
}

export default FeeReceipt;
