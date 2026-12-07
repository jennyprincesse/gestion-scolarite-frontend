import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Grades.css';
import { FaChartLine, FaLayerGroup, FaGraduationCap, FaPlusCircle, FaCog, FaFileAlt, FaCogs } from 'react-icons/fa';

function Grades() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const cards = [
    {
      id: 1, title: t('allGrades'), description: t('viewAllTranscripts'),
      icon: <FaChartLine className="card-icon" />, className: 'card-all',
      path: '/Grades/allgrades'
    },
    {
      id: 2, title: t('byLevel'), description: t('filterGradesByLevel'),
      icon: <FaLayerGroup className="card-icon" />, className: 'card-level',
      path: '/Grades/gradelevel'
    },
    {
      id: 3, title: t('bySpeciality'), description: t('filterGradesBySpeciality'),
      icon: <FaGraduationCap className="card-icon" />, className: 'card-speciality',
      path: '/Grades/gradespeciality'
    },
    {
      id: 4, title: t('addUpdateGrades'), description: t('enterMarks'),
      icon: <FaPlusCircle className="card-icon" />, className: 'card-add',
      path: '/Grades/addnewgrade'
    },
    {
      id: 5, title: t('gradeSettings'), description: t('configureWeights'),
      icon: <FaCog className="card-icon" />, className: 'card-settings',
      path: '/Grades/settings'
    },
    {
      id: 6, title: t('classResultSummaryCard'), description: t('passFailStatsPerClass'),
      icon: <FaFileAlt className="card-icon" />, className: 'card-summary',
      path: '/students/resultsummary'
    },
    {
      // NEW (item #8)
      id: 7, title: t('manageAcademics'), description: t('manageAcademicsDesc'),
      icon: <FaCogs className="card-icon" />, className: 'card-manage',
      path: '/students/manage-academics'
    },
    {
      // NEW (item #7): spot at a glance which courses still need CC or
      // Normal marks entered, plus a rattrapage view highlighting
      // failing averages in red / passing in green.
      id: 8, title: lang === 'fr' ? 'Vérification des Notes' : 'Grade Completion Check',
      description: lang === 'fr' ? 'Notes manquantes et rattrapage' : 'Missing grades and resits',
      icon: <FaFileAlt className="card-icon" />, className: 'card-summary',
      path: '/Grades/completion'
    },
  ];

  return (
    <div className="grades">
      <h1 className="grades-title">{t('gradeManagement')}</h1>
      <div className="grades-cards">
        {cards.map((card) => (
          <div key={card.id} className={`grades-card ${card.className}`}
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

export default Grades;
