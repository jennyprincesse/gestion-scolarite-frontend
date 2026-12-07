import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import './Dashboard.css';
import { FaUsers, FaChalkboardTeacher, FaBook, FaChartLine } from 'react-icons/fa';

function Dashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const cards = [
    {
      id: 1, title: t('studentsCard'), description: t('totalStudents'),
      icon: <FaUsers className="card-icon" />, className: 'card-students', path: '/students'
    },
    {
      id: 2, title: t('teachersCard'), description: t('teachingStaff'),
      icon: <FaChalkboardTeacher className="card-icon" />, className: 'card-teachers', path: '/teachers'
    },
    {
      id: 3, title: t('coursesCard'), description: t('availableCourses'),
      icon: <FaBook className="card-icon" />, className: 'card-courses', path: '/courses'
    },
    {
      id: 4, title: t('gradesCard'), description: t('gradeManagement'),
      icon: <FaChartLine className="card-icon" />, className: 'card-grades', path: '/grades'
    }
  ];

  return (
    <div className="dashboard">
      <h1 className="dashboard-title">{t('dashboardOverview')}</h1>
      <div className="dashboard-cards">
        {cards.map((card) => (
          <div key={card.id} className={`dashboard-card ${card.className}`}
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

export default Dashboard;
