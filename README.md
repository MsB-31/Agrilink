# 🌱 AgriLink

### Digital Agriculture Marketplace & Logistics Platform

**AgriLink** is a web-based agricultural marketplace designed to connect farmers, buyers, and transporters across Cameroon through a unified digital platform.

The platform facilitates agricultural product trading, order management, transportation coordination, and secure transactions through an escrow-based payment mechanism (simulated in the MVP).

Developed by **La Strategy**, a team of three engineering students based in Douala, Cameroon.

---

<div align="center">

[![Project Status](https://img.shields.io/badge/Status-MVP%20Development-orange?style=for-the-badge)](#project-status)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=black)](#technology-stack)
[![Backend](https://img.shields.io/badge/Backend-Django-092E20?style=for-the-badge&logo=django)](#technology-stack)
[![Database](https://img.shields.io/badge/Database-PostgreSQL%20%2F%20SQLite-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](#technology-stack)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=for-the-badge)](#license)

</div>

---

##  Table of Contents

- [Project Overview](#-project-overview)
- [Core Features](#-core-features)
- [User Roles & Permissions](#-user-roles--permissions)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Repository Structure](#-repository-structure)
- [Installation & Setup](#-installation--setup)
- [Demo Accounts](#-demo-accounts)
- [API Documentation](#-api-documentation)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Security](#-security)
- [Green Software Engineering](#-green-software-engineering)
- [Project Status](#-project-status)
- [Development Workflow](#-development-workflow)
- [Development Team](#-development-team)
- [License](#-license)

---

##  Project Overview

Agricultural supply chains in Cameroon face several challenges, including limited market visibility, difficulties connecting producers with buyers, transportation constraints, and transaction security concerns.

AgriLink aims to address these challenges by providing a centralized digital marketplace where agricultural stakeholders can interact efficiently.

### Main Objectives

- Digitize agricultural product distribution.
- Connect farmers directly with potential buyers.
- Facilitate agricultural transportation services.
- Improve transaction transparency through an escrow mechanism.
- Provide a structured environment for managing orders and deliveries.

### Target Users

| User | Description |
|---|---|
| Farmers | Agricultural producers who want to sell their products. |
| Buyers | Individuals or businesses looking to purchase agricultural products. |
| Transporters | Logistics providers offering transportation services. |
| Administrators | Platform managers responsible for validation, moderation and dispute resolution. |

---

##  Core Features

### 1. Agricultural Marketplace

- Agricultural product publication.
- Product images and descriptions.
- Product catalog with pagination.
- Search and filtering capabilities.
- Detailed product information.
- Product management by farmers.

### 2. Order Management

- Shopping cart.
- Order creation and management.
- Order status tracking.
- Purchase confirmation.
- Delivery confirmation.

### 3. Escrow Payment System

AgriLink integrates a simulated escrow mechanism designed to protect transactions between buyers and farmers.

**Transaction lifecycle:**

1. The buyer places an order.
2. The buyer initiates payment.
3. The payment is recorded by the platform.
4. Funds remain locked in the simulated escrow system.
5. The buyer confirms successful delivery.
6. The transaction is marked as completed.

If no dispute is reported, the system applies an automatic release condition after 72 hours.

> **Important:** The escrow mechanism is simulated in the current MVP. No real financial transactions or banking operations are performed.

### 4. Transportation Management

- Transporter registration.
- Vehicle publication with photographs.
- Transportation service management.
- Delivery coordination.
- Order tracking.

### 5. Internal Messaging

- Communication between platform participants.
- Message management.
- Conversation history.

### 6. Administration & Moderation

- Account validation.
- User management.
- Content moderation.
- Dispute management.
- Administrative supervision.

---

## User Roles & Permissions

AgriLink implements role-based access control (RBAC).

| Role | Permissions | Restrictions |
|---|---|---|
| Farmer | Publish products, upload images, manage orders. | Cannot purchase products. |
| Buyer | Browse products, place orders, make payments, confirm deliveries. | Cannot publish products. |
| Transporter | Publish vehicles, manage transportation services, deliver orders. | Cannot publish agricultural products. |
| Administrator | Validate accounts, moderate content, manage users and resolve disputes. | Administrative actions are subject to server-side authorization. |

Permissions are enforced at the backend level through Django REST Framework.

---

## 🏗 System Architecture

AgriLink follows a client-server architecture with a clear separation between the frontend and backend.

### Architecture Overview

```text
                    AGRILINK PLATFORM
                           |
              +------------+------------+
              |                         |
         FRONTEND                    BACKEND
              |                         |
      React + TypeScript         Django REST API
              |                         |
        React Router          Django REST Framework
              |                         |
       Tailwind CSS                 JWT Auth
              |                         |
       API Services              Business Logic
              |                         |
              +------------+------------+
                           |
                       DATABASE
                           |
                 PostgreSQL / SQLite
```

### Frontend Architecture

The frontend is organized into modular components and application layers:

- **Components:** Reusable UI components and application layouts.
- **Pages:** Application screens and business interfaces.
- **Hooks:** Reusable state and application logic.
- **Services:** API communication, authentication and data formatting.
- **Types:** TypeScript models and API contracts.

### Backend Architecture

The backend is developed using Django and Django REST Framework.

Its responsibilities include:

- User authentication and authorization.
- Business logic and validation.
- Product and order management.
- Transaction and escrow management.
- Image processing and storage.
- Messaging and dispute management.
- REST API exposure.

---

##  Technology Stack

| Layer | Technologies |
|---|---|
| Frontend Framework | React 18 |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Routing | React Router |
| Icons | Lucide |
| Backend Language | Python |
| Backend Framework | Django 5 |
| REST API | Django REST Framework |
| Authentication | JWT |
| API Documentation | drf-spectacular / OpenAPI |
| Database | PostgreSQL |
| Development Database | SQLite |
| Version Control | Git |
| Repository Hosting | GitHub |
| Frontend Testing | Vitest (planned) |
| Backend Testing | Django Test Framework |
| End-to-End Testing | Browser-based smoke tests |

---

## 📁 Repository Structure

```text
Agrilink/
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── Layout/
│       │   ├── UI/
│       │   ├── ProductCard/
│       │   ├── ImageUploader/
│       │   └── RequireRole/
│       │
│       ├── pages/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       └── App.tsx
│
├── backend/
│   ├── config/
│   ├── apps/
│   ├── core/
│   ├── tests/
│   ├── manage.py
│   └── README.md
│
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── maquettes/
│   └── cahier-des-charges/
│
├── e2e/
│   └── smoke_test.py
│
├── .gitignore
└── README.md
```

---

##  Installation & Setup

### Prerequisites

Make sure the following tools are installed:

- Python 3.10+
- Node.js and npm
- Git
- PostgreSQL (optional for local development, SQLite is supported)

### 1. Clone the repository

```bash
git clone https://github.com/MsB-31/Agrilink.git

cd Agrilink
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a Python virtual environment:

```bash
python -m venv .venv

source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure environment variables:

```bash
cp .env.example .env
```

Apply database migrations:

```bash
python manage.py migrate
```

Load demonstration data:

```bash
python manage.py seed_demo
```

Start the development server:

```bash
python manage.py runserver
```

Backend URL:

```text
http://localhost:8000
```

### 3. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
```

Configure environment variables:

```bash
cp .env.example .env.local
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

##  Demo Accounts

The following accounts are available for testing the platform.

**Default password:** `Agrilink123!`

| Role | Email |
|---|---|
| Farmer | marie@agrilink.test |
| Farmer | paul@agrilink.test |
| Buyer | alain@agrilink.test |
| Buyer | fatou@agrilink.test |
| Transporter | jean@agrilink.test |
| Transporter | ibrahim@agrilink.test |
| Administrator | admin@agrilink.test |

### Payment Simulation

To simulate a declined payment, use a Mobile Money number ending with:

```text
0000
```

These accounts and payment scenarios are intended exclusively for development and demonstration purposes.

---

## 📡 API Documentation

The backend exposes a REST API powered by Django REST Framework.

Interactive API documentation is available through:

```text
http://localhost:8000/api/docs/
```

OpenAPI specification and endpoint documentation are maintained in:

```text
docs/api/
├── ENDPOINTS.md
└── openapi.yaml
```

The API handles authentication, user management, product publication, orders, payments, deliveries, messaging and administrative operations.

---

##  Testing & Quality Assurance

Quality assurance is integrated into the development process.

### Backend Tests

The backend currently includes 38 Django tests covering:

- Role-based permissions.
- Product catalog.
- Image management.
- Escrow transactions.
- Dispute management.
- Internal messaging.

Run the tests:

```bash
cd backend

python manage.py test tests
```

### Frontend Build Validation

```bash
cd frontend

npm run build
```

This command validates TypeScript and generates the production build.

### End-to-End Testing

A browser-based smoke test validates the main application workflows.

The current test suite includes 20 verification points covering:

- Product purchasing.
- Escrow transactions.
- Delivery confirmation.
- Internal messaging.
- Image handling.
- Role-based access control.

Run:

```bash
python e2e/smoke_test.py
```

See the script header for execution requirements.

---

##  Security

Security is considered at both frontend and backend levels.

Current implementation:

- JWT-based authentication.
- Role-based access control.
- Server-side permission validation.
- Environment-based configuration.
- Sensitive configuration excluded from Git.
- Simulated payments without real banking information.

### Production Security Considerations

Before production deployment, the following improvements are required:

- Move JWT storage from localStorage to secure HttpOnly cookies.
- Enforce HTTPS.
- Configure production-grade database access.
- Implement persistent and secure media storage.
- Integrate a real payment provider.
- Strengthen API rate limiting and monitoring.
- Review CORS, CSRF and authentication configurations.

---

##  Green Software Engineering

AgriLink incorporates lightweight development practices to reduce unnecessary resource consumption.

Implemented optimizations:

- No decorative videos or unnecessary animations.
- Paginated product catalog (8 products per page).
- WebP image conversion and compression.
- Client-side image optimization before upload.
- Server-side image processing.
- Lazy loading for images.
- SVG fallback illustrations.
- Lightweight frontend bundle (approximately 80 KB of compressed JavaScript).

These optimizations aim to improve performance, reduce bandwidth consumption and provide a better experience on devices with limited resources.

---

##  Project Status

| Component | Status |
|---|---|
| Requirements & Specifications | ✅ Completed |
| UML & Database Design | ✅ Completed |
| Figma UI/UX Design (18 screens) | ✅ Completed |
| Backend REST API | ✅ Completed |
| JWT Authentication | ✅ Completed |
| Role-Based Access Control | ✅ Completed |
| Simulated Escrow System | ✅ Completed |
| Frontend Integration | ✅ Completed |
| Image Upload & Management | ✅ Completed |
| Backend Tests (38 tests) | ✅ Completed |
| End-to-End Smoke Tests (20 checks) | ✅ Completed |
| Frontend Unit Tests (Vitest) | ⏳ Planned |
| GitHub Actions / CI | ⏳ Planned |
| Production Deployment | ⏳ Planned |
| Persistent Media Storage | ⏳ Planned |
| Real Payment Integration | ⏳ Planned |

---

##  Development Workflow

The project follows a collaborative Git workflow based on feature branches and Pull Requests.

### Branch Strategy

| Branch | Purpose |
|---|---|
| `main` | Stable and reviewed code. |
| `feature/*` | New features and enhancements. |
| `fix/*` | Bug fixes and corrections. |

### Contribution Workflow

Update the local main branch:

```bash
git checkout main

git pull origin main
```

Create a feature branch:

```bash
git checkout -b feature/feature-name
```

Commit changes:

```bash
git add .

git commit -m "Add: feature description"
```

Push the branch:

```bash
git push -u origin feature/feature-name
```

Finally, open a Pull Request targeting `main`.

**Direct pushes to `main` are not permitted.** All contributions must go through a reviewed Pull Request.

---

##  Development Team

**La Strategy — Douala, Cameroon**

AgriLink is developed by a team of three engineering students with the objective of applying software engineering principles to real-world agricultural and logistics challenges.

---

##  License

This project is proprietary.

All rights reserved to the project authors.

Unauthorized reproduction, distribution or commercial exploitation of the source code is prohibited without prior authorization.

---

## 🔗 Project & Developer Links

### Project

- **GitHub Repository:** [AgriLink](https://github.com/MsB-31/Agrilink)
- **Project Organization:** La Strategy

### Developer

- **GitHub:** [MsB-31](https://github.com/MsB-31)
- **LinkedIn:** [Professional Profile](https://www.linkedin.com/in/mba%C3%AFammadji-sylvestre-banyo/)
- **Portfolio:** [Personal Portfolio](https://mbaiammadji-sylvestre-banyo.netlify.app/)

---

<div align="center">

**AgriLink — Connecting Agriculture, Markets & Logistics.**

Developed with dedication by The Strategy.



</div>
