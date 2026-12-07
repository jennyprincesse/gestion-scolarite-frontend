// Students.js — bilingual
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Students.css';
import { FaUsers, FaLayerGroup, FaGraduationCap, FaTrophy, FaChartBar, FaCogs } from 'react-icons/fa';

function Students() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const cards = [
    {
      id: 1, title: t('allStudents'), description: t('totalEnrolled'),
      icon: <FaUsers className="card-icon" />, className: 'card-all',
      path: '/students/allstudents'
    },
    {
      id: 2, title: t('byLevel'), description: t('filterByLevel'),
      icon: <FaLayerGroup className="card-icon" />, className: 'card-level',
      path: '/students/studentbylevel'
    },
    {
      id: 3, title: t('bySpeciality'), description: t('filterBySpeciality'),
      icon: <FaGraduationCap className="card-icon" />, className: 'card-speciality',
      path: '/students/studentsbyspeciality'
    },
    {
      id: 5, title: t('classRanking'), description: t('rankByGrades'),
      icon: <FaTrophy className="card-icon" />, className: 'card-ranking',
      path: '/students/classranking'
    },
    {
      id: 6, title: t('resultSummary'), description: t('passFailStats'),
      icon: <FaChartBar className="card-icon" />, className: 'card-results',
      path: '/students/resultsummary'
    },
    {
      // Manage (rename/delete) specialities and levels.
      id: 7, title: t('manageAcademics'), description: t('manageAcademicsDesc'),
      icon: <FaCogs className="card-icon" />, className: 'card-manage',
      path: '/students/manage-academics'
    },
  ];

  return (
    <div className="students">
      <h1 className="students-title">{t('studentManagement')}</h1>
      <div className="students-cards">
        {cards.map((card) => (
          <div key={card.id} className={`students-card ${card.className}`}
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

export default Students;
