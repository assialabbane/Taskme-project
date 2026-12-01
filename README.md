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
- **Base de données** : MongoDB Atlas
- **Temps réel** : WebSocket
- **Outils** : VS Code, Postman

## 📐 Conception UML

Diagramme de classes, cas d'utilisation et 5 diagrammes de séquence.

## 🚀 Installation

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm start
```

### Configuration

Créer un fichier `backend/.env` local à partir des variables nécessaires à l'application. Ne jamais publier ce fichier, car il contient les secrets JWT, SMTP et MongoDB.

## 📁 Structure

```text
backend/   API Express, modèles MongoDB, services et routes
frontend/  Application React
```
