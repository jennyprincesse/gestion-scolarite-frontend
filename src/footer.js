// footer.js — bilingual
import React from 'react';
import { useLanguage } from './LanguageContext';
import './footer.css';

function Footer() {
  const { lang } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-content">
        <p>
          &copy; {year}{' '}
          {lang === 'fr'
            ? 'Système de Gestion Scolaire. Tous droits réservés.'
            : 'School Management System. All rights reserved.'}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
