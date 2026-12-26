# AFSHCI — Plateforme (frontend + API Django)

Application complète de l’AFSHCI : site public, espace d’administration et API REST.

- **Frontend** : React 18 + Vite + Tailwind CSS (`frontend/`)
- **Backend** : Python Django 6 + Django REST Framework (`backend/`)
- **Base de données locale** : SQLite (`backend/db.sqlite3`), créée automatiquement
- **Base de données de production** : PostgreSQL (Neon, via l’intégration Marketplace Vercel)
- **Hébergement** : Vercel Services (un seul projet : `afshci-plateforme`)

> Le dépôt de préproduction `afshci-maquette` (site 100 % `localStorage`) est conservé tel quel et n’est pas modifié par ce projet.

## Structure

```
.
├── frontend/                 # React / Vite
│   ├── src/context/AuthContext.tsx   # Connexion par jeton (Token DRF)
│   ├── src/context/DataContext.tsx   # Chargement bootstrap + CRUD via l’API
│   ├── src/services/api.ts           # Client HTTP de l’API
│   └── .env.production               # Masque les comptes de démo en production
├── backend/                  # Django / DRF
│   ├── config/settings.py    # SQLite par défaut, PostgreSQL si DATABASE_URL
│   ├── api/models.py         # Modèles miroir des entités AFSHCI
│   ├── api/views.py          # Authentification, bootstrap, CRUD, formulaires publics
│   ├── api/management/commands/seed_demo.py
│   └── requirements.txt
└── vercel.json               # Services frontend (Vite) + backend (Django), rewrites /api
```

## Développement local (SQLite)

Prérequis : Node.js 20+ et Python 3.12+.

```powershell
# 1. API Django (http://127.0.0.1:8000)
cd backend
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py seed_demo
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

# 2. Frontend (http://127.0.0.1:5173, proxy /api vers le port 8000)
cd frontend
npm install
npm run dev
```

Sans variable `DATABASE_URL`, Django utilise `backend/db.sqlite3`.
En local, les comptes de démonstration sont affichés sur `/login` et le mot de passe est `afshci2026`.

## API REST

| Méthode | Route | Accès |
| --- | --- | --- |
| `GET` | `/api/health/` | Public |
| `POST` | `/api/auth/login/` | Public — renvoie `{ token, user }` |
| `GET` | `/api/auth/me/` | Jeton |
| `POST` | `/api/auth/logout/` | Jeton |
| `GET` | `/api/bootstrap/public/` | Public — contenus publiés uniquement |
| `GET` | `/api/bootstrap/admin/` | Jeton — toutes les collections |
| `GET/PATCH` | `/api/settings/` | Lecture publique / écriture avec jeton |
| `POST` | `/api/applications/` | Public — crée une demande au statut `pending` |
| `POST` | `/api/newsletter-subscriptions/` | Public — enregistre une inscription (e-mail ou WhatsApp) |
| CRUD | `/api/members/`, `/api/news/`, `/api/events/`, `/api/partners/`, `/api/albums/`, `/api/media/`, `/api/pages/`, `/api/newsletters/`, `/api/social-posts/`, `/api/banners/`, `/api/roles/`, `/api/activities/`, `/api/faqs/`, `/api/documents/`, `/api/commissions/`, `/api/users/`, `/api/applications/` | Jeton |

- Authentification : `Authorization: Token <jeton>` (DRF Authtoken), mots de passe hachés par Django.
- Les jetons et la session sont conservés dans le `localStorage` du navigateur (`afshci-admin:v2:token` / `:session`).
- Les fiches de démonstration (e-mails `@example.ci`) ne sont jamais exposées dans l’API publique.
- Aucun e-mail ni message WhatsApp réel n’est envoyé : les inscriptions newsletter et les demandes d’adhésion sont enregistrées en base ; les envois de campagnes restent simulés dans l’administration.

## Données de démonstration

`python manage.py seed_demo` est **idempotent et non destructif** : il crée uniquement les enregistrements absents (y compris lors du build Vercel). Les modifications faites dans l’administration ne sont donc jamais écrasées par un déploiement.

Pour repartir de zéro en local uniquement : `python manage.py seed_demo --fresh`.

## Variables d’environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL. Fournie automatiquement par l’intégration Neon sur Vercel. Absente en local → SQLite. |
| `DJANGO_SECRET_KEY` | Clé secrète Django (production). |
| `DJANGO_DEBUG` | `false` en production (`true` par défaut en local). |
| `AFSHCI_DEFAULT_PASSWORD` | Mot de passe initial des comptes de démonstration créés par `seed_demo` (fort en production, jamais versionné). |
| `VITE_SHOW_DEMO_ACCOUNTS` | `false` en production pour masquer les comptes et le mot de passe de démonstration sur `/login`. |
| `DJANGO_ALLOWED_HOSTS` | Optionnel, hôtes séparés par des virgules (`.vercel.app` et `VERCEL_URL` sont déjà acceptés). |

## Déploiement Vercel

Le projet Vercel `afshci-plateforme` utilise **Vercel Services** (beta, disponible sur tous les plans) :

- service `frontend` (Racine `frontend/`, framework Vite, sortie `dist/`) ;
- service `backend` (Racine `backend/`, entrée `config.wsgi:application`) ; son build exécute `python manage.py migrate --noinput && python manage.py seed_demo` sur la base PostgreSQL de l’environnement ;
- rewrites : `/api/(.*)` → service `backend`, tout le reste → service `frontend` (qui gère les routes SPA).

PostgreSQL est fourni par **Neon** (offre Free), ressource `afshci-db`, connectée aux environnements Production, Preview et Development du projet Vercel.
