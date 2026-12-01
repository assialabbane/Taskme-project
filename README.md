# 🗂️ Taskme — Gestion et affectation intelligente des tâches

Application web de gestion et d'affectation intelligente des tâches pédagogiques.  
Projet réalisé au **Département d'Informatique — FST Errachidia (Cycle ingénieur ILIA)**.

## 🎯 Objectif

Centraliser la gestion des tâches, garantir une répartition **équitable**, assurer la **transparence** et faciliter la **communication** entre coordinateurs et auditeurs.

## ✨ Fonctionnalités

- 🔐 Authentification sécurisée avec gestion des rôles
- 👥 Gestion des utilisateurs (profils, spécialités, grades)
- 📝 Gestion des tâches (création, modification, affectation)
- 🤖 Affectation intelligente (manuelle / semi-automatisée / automatisée)
- ✅ Acceptation, refus ou délégation des tâches par les auditeurs
- 🚗 Gestion des véhicules pour les missions
- 📊 Tableaux de bord et statistiques d'équité
- 💬 Chat interne en temps réel + notifications
- 🕓 Historique et traçabilité

## 👤 Acteurs

- **SuperAdministrateur** : comptes, rôles, véhicules, statistiques
- **Coordinateur** : création et affectation des tâches, dashboard
- **Auditeur** : consultation, réponse aux tâches, chat

## 🛠️ Technologies

- **Frontend** : React.js, Context API
- **Backend** : Node.js, Express.js, API REST
- **Base de données** : MongoDB avec Mongoose (local ou MongoDB Atlas)
- **Temps réel** : Socket.IO
- **Emails** : SMTP optionnel ; sans identifiants SMTP, les emails sont simulés dans le terminal backend
- **Outils** : VS Code, Postman

## 📐 Conception UML

Diagramme de classes, cas d'utilisation et 5 diagrammes de séquence.

## 🚀 Installation

Prérequis : Node.js et MongoDB local, ou un URI MongoDB Atlas.

Installer les dépendances dans deux terminaux :

### Backend

```bash
cd backend
npm install
npm start
```

### Frontend

```bash
cd frontend
npm install
npm start
```

L'interface est disponible sur `http://localhost:3000` et l'API sur `http://localhost:5000`.

### Configuration du backend

Copier `backend/.env.example` vers `backend/.env`, puis définir les valeurs selon votre environnement. Sous PowerShell :

```powershell
Copy-Item backend/.env.example backend/.env
```

- **MongoDB local** : `MONGO_URI=mongodb://localhost:27017/taskme` (valeur par défaut du serveur).
- **MongoDB Atlas** : remplacer `MONGO_URI` par l'URI de votre cluster.
- **Emails en mode développement** : laisser `SMTP_USER` et `SMTP_PASS` vides ; les messages seront affichés dans le terminal.
- **Envoi réel d'emails** : renseigner les identifiants SMTP et `SMTP_FROM`.
- **JWT** : définir `JWT_SECRET` avec une valeur aléatoire privée.

Ne partagez pas et ne poussez jamais `backend/.env` : il peut contenir des identifiants et secrets.

## 📁 Structure

```text
backend/   API Express, modèles MongoDB, services et routes
frontend/  Application React
```
