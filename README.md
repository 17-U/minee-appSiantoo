# MEE Cameroun — Plateforme de Suivi des Projets

Migration React + Node.js du projet PHP/MySQL original. Application full-stack pour le suivi des projets, tâches, équipes, rapports et inspections du Ministère de l'Eau et de l'Énergie du Cameroun.

## 🏗️ Architecture

```
minee-app/
├── backend/         # API REST Node.js + Express + Prisma
│   ├── src/
│   │   ├── server.js
│   │   ├── routes/         # auth, projets, taches, rapports, equipes, inspections, utilisateurs, stats
│   │   ├── middleware/     # auth (JWT), upload (multer)
│   │   ├── utils/          # prisma client, jwt, seed
│   └── prisma/schema.prisma
│
└── frontend/        # SPA React + Vite + TypeScript + Tailwind
    └── src/
        ├── App.tsx
        ├── context/AuthContext.tsx
        ├── components/     # Layout, ui (StatCard, Modal, ProgressBar)
        ├── pages/
        │   ├── auth/       # Connexion, Inscription
        │   ├── admin/      # Dashboard + Utilisateurs
        │   ├── chefProjet/ # Dashboard
        │   ├── chefEquipe/ # Dashboard
        │   ├── inspecteur/ # Dashboard
        │   └── shared/     # ProjetsListe, ProjetDetail, TachesListe,
        │                     RapportsListe, EquipesListe, InspectionsListe
        ├── lib/            # api (axios), utils (formatters, badges)
        └── types/          # types TypeScript partagés
```

## 🚀 Démarrage rapide

### Prérequis
- **Node.js 18+** (téléchargez sur https://nodejs.org)
- **MySQL** (XAMPP / WAMP suffisent — ce qu'utilise votre projet PHP actuel)

### 1. Préparer la base de données

Démarrez MySQL via XAMPP/WAMP. Ouvrez phpMyAdmin (`http://localhost/phpmyadmin`) et créez une base `minee` :

```sql
CREATE DATABASE minee CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> Vous pouvez aussi garder votre base PHP existante : Prisma créera ses propres tables sans toucher aux anciennes. Mais pour repartir propre, créez `minee_v2` et adaptez `DATABASE_URL` plus bas.

### 2. Backend

```bash
cd backend

# Installer les dépendances
npm install

# Copier la config
cp .env.example .env
# Éditer .env si besoin (mot de passe MySQL différent, etc.)

# Générer le client Prisma + créer les tables
npx prisma generate
npx prisma db push

# Insérer les données de test
npm run seed

# Démarrer le serveur
npm run dev
```

Le backend tourne sur **http://localhost:4000**. Test : http://localhost:4000/api/health

### 3. Frontend

Ouvrez un **second terminal** :

```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

Le frontend tourne sur **http://localhost:5173**. Ouvrez cette URL dans votre navigateur.

## 🔐 Comptes de test

Tous avec le mot de passe **`password123`** :

| Rôle              | Email                  | Page d'accueil         |
| ----------------- | ---------------------- | ---------------------- |
| Administrateur    | `admin@mee.cm`         | `/admin`               |
| Chef de projet    | `chef.projet@mee.cm`   | `/chef-projet`         |
| Chef d'équipe     | `chef.equipe@mee.cm`   | `/chef-equipe`         |
| Inspecteur        | `inspecteur@mee.cm`    | `/inspecteur`          |

## 🔑 Endpoints API principaux

| Méthode | Route                            | Description                          |
| ------- | -------------------------------- | ------------------------------------ |
| POST    | `/api/auth/connexion`            | Login → renvoie `{ user, token }`    |
| POST    | `/api/auth/inscription`          | Création de compte                   |
| GET     | `/api/auth/me`                   | Profil de l'utilisateur connecté     |
| GET     | `/api/projets`                   | Liste filtrée selon le rôle          |
| POST    | `/api/projets`                   | Créer (admin, chef projet)           |
| GET     | `/api/projets/:id`               | Détail avec tâches/équipes/inspections |
| GET/POST/PUT/DELETE | `/api/taches`         | CRUD tâches                          |
| POST    | `/api/rapports`                  | Soumettre (multipart, jusqu'à 5 photos) |
| GET/POST | `/api/equipes`, `/membres`      | Gestion équipes et membres           |
| GET/POST/PUT | `/api/inspections`          | Gestion inspections                  |
| GET     | `/api/utilisateurs`              | Liste (filtrable par `?role=`)       |
| GET     | `/api/stats/dashboard`           | Stats adaptées au rôle               |

Toutes les routes (sauf `/auth/*` et `/health`) exigent un header `Authorization: Bearer <token>`.

## 🎨 Pages disponibles par rôle

**Administrateur** : tableau de bord global, gestion utilisateurs, tous les projets, rapports, inspections
**Chef de projet** : ses projets, ses tâches, ses équipes, ses rapports
**Chef d'équipe** : ses tâches, ses équipes, soumission de rapports avec photos
**Inspecteur** : ses inspections, projets à inspecter, création d'inspections

## 🔄 Différences vs version PHP

| Aspect             | PHP (avant)                  | React + Node (maintenant)             |
| ------------------ | ---------------------------- | ------------------------------------- |
| Auth               | Sessions PHP                 | JWT (localStorage)                    |
| BDD                | PDO direct, tables séparées par rôle | Prisma ORM, table `utilisateurs` unifiée avec enum `Role` |
| Tables noms        | `chefProjet`, `chefequipe`, `projet/projets`, `inspection/inspections` (incohérent) | Normalisés au pluriel partout (`utilisateurs`, `projets`, `taches`, etc.) |
| UI                 | Pages HTML rendues côté serveur | SPA React, navigation instantanée  |
| API                | Couplée aux pages PHP        | REST découplée — réutilisable mobile  |
| Upload             | `$_FILES` + `move_uploaded_file` | Multer (5 MB max, JPEG/PNG/PDF…)  |
| Validation         | `htmlspecialchars()` manuel  | express-validator                     |
| Styles             | CSS inline dans les `<style>` PHP | Tailwind utilities, mêmes couleurs |

## 📦 Production (déploiement)

### Backend
```bash
cd backend
npm install --omit=dev
npx prisma generate
npx prisma migrate deploy
npm start
```

### Frontend
```bash
cd frontend
npm run build
# Fichiers générés dans dist/ — à servir avec nginx / Apache / Vercel / Netlify
```

Mettre `JWT_SECRET` à une valeur aléatoire (`openssl rand -base64 32`) en production.

## 🛠️ Commandes utiles

```bash
# Backend
npm run dev              # Mode développement avec hot reload
npm run seed             # Réinitialiser les données de test
npx prisma studio        # Interface web pour explorer la BDD (http://localhost:5555)
npx prisma db push       # Synchroniser le schéma sans migration
npx prisma migrate dev   # Créer une vraie migration

# Frontend
npm run dev              # Mode développement
npm run build            # Build de production
npm run preview          # Prévisualiser le build
```

## 🆘 Problèmes courants

**"Can't reach database server"** → MySQL n'est pas démarré, ou `DATABASE_URL` est mauvais dans `.env`.

**Le frontend ne voit pas l'API** → Vérifier que le backend tourne sur `:4000` et que le proxy Vite est correct dans `vite.config.ts`.

**"Token invalide"** → Le token a expiré (7 jours par défaut). Reconnectez-vous.

**Module not found** → `rm -rf node_modules package-lock.json && npm install` dans le dossier concerné.

---

Bonne migration ! Tout le code suit le même pattern, donc pour ajouter de nouvelles fonctionnalités : créer une route dans `backend/src/routes/`, puis une page dans `frontend/src/pages/`, et l'ajouter à `App.tsx`.
"# minee-appSiantoo" 
