// Courses.js — bilingual
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Courses.css';
import { FaBook, FaLayerGroup, FaGraduationCap, FaPlusCircle, FaCogs, FaCheckCircle } from 'react-icons/fa';

function Courses() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

  const cards = [
    {
      id: 1, title: t('allCourses'), description: t('totalCourses'),
      icon: <FaBook className="card-icon" />, className: 'card-all',
      path: '/courses/allcourse'
    },
    {
      id: 2, title: t('byLevel'), description: t('filterByCourseLevel'),
      icon: <FaLayerGroup className="card-icon" />, className: 'card-level',
      path: '/courses/coursesbylevel'
    },
    {
      id: 3, title: t('bySpeciality'), description: t('filterByCourseSpeciality'),
      icon: <FaGraduationCap className="card-icon" />, className: 'card-speciality',
      path: '/courses/coursesbyspeciality'
    },
    {
      id: 4, title: t('addCourse'), description: t('createNewCourse'),
      icon: <FaPlusCircle className="card-icon" />, className: 'card-add',
      path: '/courses/addnewcourse'
    },
    {
      // NEW (item #8): same "manage specialities & levels" screen used
      // from Students — rename or delete a wrongly-created
      // speciality/level from here too.
      id: 5, title: t('manageAcademics'), description: t('manageAcademicsDesc'),
      icon: <FaCogs className="card-icon" />, className: 'card-manage',
      path: '/students/manage-academics'
    },
    {
      // NEW (item #2): tick the courses already taught, per speciality
      // + level, so nobody has to wonder whether a course is finished.
      id: 6, title: lang === 'fr' ? 'Suivi des Cours' : 'Course Progress',
      description: lang === 'fr' ? 'Cours déjà effectués par filière et niveau' : 'Courses already done per speciality and level',
      icon: <FaCheckCircle className="card-icon" />, className: 'card-add',
      path: '/courses/progress'
    }
  ];

  return (
    <div className="courses">
      <h1 className="courses-title">{t('coursesManagement')}</h1>
      <div className="courses-cards">
        {cards.map((card) => (
          <div key={card.id} className={`courses-card ${card.className}`}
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

export default Courses;
