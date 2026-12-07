// Fees.js — Record Payment card removed (no standalone form needed)
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Fees.css';
import { FaMoneyBillWave, FaClipboardList, FaCalendarAlt,
         FaExclamationTriangle, FaChartPie, FaUserGraduate, FaCogs } from 'react-icons/fa';

function Fees() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const cards = [
    {
      id:1, title:t('feeOverview'), description:t('seeAllStudents'),
      icon:<FaMoneyBillWave className="card-icon"/>,
      className:'card-overview', path:'/fees/overview'
    },
    {
      id:2, title:t('registrationFees'), description:t('regFeeDesc'),
      icon:<FaClipboardList className="card-icon"/>,
      className:'card-registration', path:'/fees/registration'
    },
    {
      id:3, title:t('pension'), description:t('pensionDesc'),
      icon:<FaCalendarAlt className="card-icon"/>,
      className:'card-pension', path:'/fees/pension'
    },
    {
      id:4, title:t('unpaidStudents'), description:t('unpaidDesc'),
      icon:<FaExclamationTriangle className="card-icon"/>,
      className:'card-unpaid', path:'/fees/unpaid'
    },
    {
      id:5, title:t('feeReports'), description:t('reportsDesc'),
      icon:<FaChartPie className="card-icon"/>,
      className:'card-report', path:'/fees/report'
    },
    // FIX (item #10): the "All Students" card was removed — students are
    // now reached from the sidebar's Students entry.
    {
      // NEW (item #8)
      id:7, title:t('manageAcademics'), description:t('manageAcademicsDesc'),
      icon:<FaCogs className="card-icon"/>,
      className:'card-manage', path:'/students/manage-academics'
    },
    // FIX (item #14): "Speciality Codes" card removed — Manage
    // Academics (above) already covers renaming a speciality's name
    // and code, making this separate card redundant here.
  ];

  return (
    <div className="fees">
      <h1 className="fees-title">{t('feeManagement')}</h1>
      <div className="fees-cards">
        {cards.map(card => (
          <div key={card.id}
            className={`fees-card ${card.className}`}
            onClick={() => navigate(card.path)}>
            {card.icon}
            <h2 className="card-title">{card.title}</h2>
            <p className="card-description">{card.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Fees;
