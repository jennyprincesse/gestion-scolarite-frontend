// Teachers.js — bilingual
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Teachers.css';
import { FaChalkboardTeacher, FaLayerGroup, FaGraduationCap, FaUserPlus, FaCogs } from 'react-icons/fa';

function Teachers() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const cards = [
    {
      id: 1, title: t('allTeachers'), description: t('teachingStaffDesc'),
      icon: <FaChalkboardTeacher className="card-icon" />, className: 'card-all',
      path: '/Teachers/allteachers'
    },
    {
      id: 2, title: t('byLevel'), description: t('teachersByLevel'),
      icon: <FaLayerGroup className="card-icon" />, className: 'card-level',
      path: '/Teachers/teacherbyevel'
    },
    {
      id: 3, title: t('bySpeciality'), description: t('teachersBySpeciality'),
      icon: <FaGraduationCap className="card-icon" />, className: 'card-speciality',
      path: '/Teachers/teacherbyspeciality'
    },
    {
      id: 4, title: t('addTeacher'), description: t('hireNewTeacher'),
      icon: <FaUserPlus className="card-icon" />, className: 'card-add',
      path: '/Teachers/addnewteacher'
    },
    {
      // NEW (item #8)
      id: 5, title: t('manageAcademics'), description: t('manageAcademicsDesc'),
      icon: <FaCogs className="card-icon" />, className: 'card-manage',
      path: '/students/manage-academics'
    }
  ];

  return (
    <div className="teachers">
      <h1 className="teachers-title">{t('teacherManagement')}</h1>
      <div className="teachers-cards">
        {cards.map((card) => (
          <div key={card.id} className={`teachers-card ${card.className}`}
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

export default Teachers;
