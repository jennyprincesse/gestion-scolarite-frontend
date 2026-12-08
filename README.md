# Gestion de Scolarité — Frontend (React)

Interface web pour un système de gestion de scolarité d'un établissement d'enseignement supérieur : étudiants, cours, enseignants, notes, frais de scolarité et relevés de notes.

Cette interface consomme l'API du backend Django et propose une expérience bilingue (français / anglais) avec des accès organisés par rôles (Administrateur, Frais, Académique).

## Fonctionnalités

Étudiants
- Liste de tous les étudiants, par niveau et par filière
- Fiche étudiant : consultation, modification, suppression
- Classement de classe et résumé des résultats

Cours
- Liste de tous les cours, par niveau et par filière
- Création, modification et suppression d'un cours
- Fiche de cours imprimable

Enseignants
- Liste des enseignants, création, modification, suppression
- Affichage des cours assignés

Notes
- Saisie et modification des notes (contrôle continu + examen)
- Relevé de notes individuel et impression en lot
- Moyenne pondérée : 30 % contrôle continu + 70 % examen

Frais de scolarité
- Inscription d'un nouvel étudiant
- Configuration du montant de pension
- Enregistrement des paiements et reçu imprimable
- Tableau de bord des impayés

Administration
- Gestion des filières et des niveaux
- Journal des notifications
- Années académiques
- Recherche globale (étudiants, enseignants, cours)

## Technologies utilisées

- React.js
- JavaScript (JSX)
- React Router
- react-icons
- CSS
- fetch pour les appels API

## Architecture

Le frontend React appelle l'API Django avec fetch.
L'année académique choisie dans l'en-tête filtre les données de toute l'application.
Les routes sont protégées par rôle avec un composant RequireRole.

## Structure du projet

gestion-scolarite-frontend/
- package.json
- public/
  - index.html
- src/
  - App.js
  - LanguageContext.js
  - header.js
  - sidebar.js
  - Students.js
  - allstudents.js
  - studentbylevel.js
  - Courses.js
  - allcourse.js
  - addnewcourse.js
  - Teachers.js
  - allteachers.js
  - addnewteacher.js
  - Grades.js
  - allgrades.js
  - transcript.js
  - Fees.js
  - RegisterStudent.js
  - PensionConfig.js
  - Notifications.js

## Installation

Prérequis
- Node.js 18+
- npm
- Le backend doit être lancé sur http://localhost:8000

1. Cloner le dépôt
   git clone https://github.com/jennyprincesse/gestion-scolarite-frontend.git
   cd gestion-scolarite-frontend

2. Installer les dépendances
   npm install

3. Lancer l'application
   npm start

L'application est accessible sur http://localhost:3000

Le frontend appelle http://localhost:8000/api/... Si vous déployez ailleurs, remplacez cette adresse dans le code.

## Rôles et accès

- Administrateur : vue complète, notifications, gestion des filières et niveaux
- Frais : module Frais (inscription, pensions, paiements, impayés, rapports)
- Académique : étudiants, cours, enseignants, notes, classements

## Bilinguisme

- Langue par défaut : français ; l'anglais est disponible via le bouton de langue.
- Tous les textes passent par LanguageContext.js (t('clé')) ou par un helper lbl('français', 'english').
- Les notifications sont stockées sous forme de valeurs brutes ; la phrase finale est construite côté frontend, dans la langue choisie.

## Auteur

Nom : Jenny Princesse Tsegui
GitHub : https://github.com/jennyprincesse
