// sidebar.js — with bilingual support + role-based navigation
import './sidebar.css';
import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

function Sidebar() {
  const navigate = useNavigate();
  const { t, lang, toggleLanguage } = useLanguage();

  // NEW: multi-user roles.
  //   ADMIN    → sees everything
  //   FEES     → sees only the Fees module (not Students/Courses/Teachers/Grades)
  //   ACADEMIC → sees Students/Courses/Teachers/Grades (not Fees)
  // Everyone sees Sections, Password Reset and Logout — set by the boss's
  // instructions ("all of them are supposed to see this part").
  const role = localStorage.getItem('userRole') || 'ADMIN';
  const isAdmin    = role === 'ADMIN';
  const isFees     = role === 'FEES';
  const isAcademic = role === 'ACADEMIC';

  // NEW: notification badge — Admin only. Polls every 30s so the count
  // stays fresh without needing a page refresh, and without needing a
  // full websocket setup for something this low-frequency.
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    if (!isAdmin) return;
    const fetchCount = () => {
      fetch('http://localhost:8000/api/Notifications/unread-count/')
        .then(r => r.json())
        .then(d => { if (d.success) setUnreadCount(d.count); })
        .catch(() => {});
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  const handleLogout = () => {
    if (window.confirm(lang === 'fr' ? 'Êtes-vous sûr de vouloir vous déconnecter ?' : 'Are you sure you want to logout?')) {
      localStorage.removeItem('user');
      localStorage.removeItem('userRole');
      navigate('/');
    }
  };

  return (
    <aside className="sidebar">
      <div className="logo-container">
        <img src="/logo.png" alt="Logo" className="sidebar-logo" />
        <button
          onClick={toggleLanguage}
          style={{
            marginTop: 10, background: 'rgba(255,255,255,0.15)',
            border: '1px solid rgba(255,255,255,0.3)', color: 'white',
            borderRadius: 20, padding: '5px 16px', cursor: 'pointer',
            fontSize: 13, fontWeight: 600, letterSpacing: 1,
            display: 'flex', alignItems: 'center', gap: 6,
            margin: '10px auto 0',
          }}
          title={lang === 'en' ? 'Switch to French / Passer en français' : 'Switch to English / Passer en anglais'}
        >
          🌐 {lang === 'en' ? 'EN' : 'FR'}
        </button>
      </div>

      <nav className="sidebar-nav">
        {/* Dashboard hidden for the Fees role — the Fees page already
            contains all the fees management/stats they need, so it IS
            their home now, not a separate dashboard. */}
        {(isAdmin || isAcademic) && (
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📊</span><span className="nav-text">{t('dashboard')}</span>
          </NavLink>
        )}

        {(isAdmin || isAcademic) && (
          <>
            <NavLink to="/students" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">👨‍🎓</span><span className="nav-text">{t('students')}</span>
            </NavLink>
            <NavLink to="/courses" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">📚</span><span className="nav-text">{t('courses')}</span>
            </NavLink>
            <NavLink to="/Grades" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">📝</span><span className="nav-text">{t('grades')}</span>
            </NavLink>
            <NavLink to="/Teachers" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">👩‍🏫</span><span className="nav-text">{t('teachers')}</span>
            </NavLink>
          </>
        )}

        {(isAdmin || isFees) && (
          <>
            <div style={{ margin:'12px 10px 4px', borderTop:'1px solid rgba(255,255,255,0.15)', paddingTop:10 }}>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:1, paddingLeft:10, marginBottom:4 }}>{t('finance')}</div>
            </div>
            {/* FIX (item #11): Fees now gets the same "Students" link as
                Academic, placed above Fees exactly as asked — a Fees
                user can reach students directly instead of only through
                a card buried inside the Fees hub page. */}
            <NavLink to="/students" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">👨‍🎓</span><span className="nav-text">{t('students')}</span>
            </NavLink>
            <NavLink to="/fees" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">💰</span><span className="nav-text">{t('fees')}</span>
            </NavLink>
          </>
        )}

        {/* Sections: visible to everyone. The section page itself filters
            which of its 5 tabs (Students/Courses/Teachers/Grades/Fees)
            each role can see. */}
        <NavLink to="/section" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          <span className="nav-icon">🏫</span><span className="nav-text">{lang === 'fr' ? 'Sections' : 'Sections'}</span>
        </NavLink>

        <div style={{ margin:'12px 10px 4px', borderTop:'1px solid rgba(255,255,255,0.15)', paddingTop:10 }}>
          <div style={{ color:'rgba(255,255,255,0.4)', fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:1, paddingLeft:10, marginBottom:4 }}>{t('system')}</div>
        </div>
        {/* NEW: Notifications — Admin only. Shows what Fees/Academic
            users have changed or deleted, even across academic years. */}
        {isAdmin && (
          <NavLink to="/notifications" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">🔔</span>
            <span className="nav-text">{lang === 'fr' ? 'Notifications' : 'Notifications'}</span>
            {unreadCount > 0 && (
              <span style={{
                marginLeft: 'auto', background: '#dc2626', color: 'white',
                borderRadius: 20, fontSize: 11, fontWeight: 700,
                padding: '2px 7px', minWidth: 18, textAlign: 'center'
              }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        )}

        <NavLink to="/password-reset" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          <span className="nav-icon">🔐</span><span className="nav-text">{t('passwordReset')}</span>
        </NavLink>
        <button className="logout-btn" onClick={handleLogout}>
          <span className="nav-icon">🚪</span><span className="nav-text">{t('logout')}</span>
        </button>
      </nav>
    </aside>
  );
}

export default Sidebar;
