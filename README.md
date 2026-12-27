
# AI-Powered School Management System (SchoolMS**)

An enterprise-grade, full-stack School Management System engineered with ASP.NET Core 8 (Clean Architecture), React + TypeScript + Material UI, MongoDB, SignalR, and Google Gemini AI.

## 1. Architecture Overview

This project follows Clean Architecture (Onion Architecture) with strict inward dependency rules across four layers:

`SchoolMS.Domain` — Core business entities (`Student`, `Teacher`, `Parent`, `ClassRoom`, `Attendance`, `Invoice`, `Exam`, `Homework`), value objects, and enums (`Role`, `AttendanceStatus`, `FeeStatus`) with zero external dependencies.

`SchoolMS.Application` — Use cases, DTOs, repository interfaces, and service contracts.

`SchoolMS.Infrastructure` — MongoDB repositories (`MongoDbContext`, `MongoRepository<T>`), ASP.NET Core Identity password hashing, JWT token generation/rotation, and AI/RAG integrations.

`SchoolMS.Api` — RESTful controllers, policy-based authorization, SignalR hubs (`/hubs/attendance`), Serilog structured logging, health checks (`/health`), and Swagger/OpenAPI documentation.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core 8 Web API (C#) |
| Frontend | React + TypeScript + Vite + Material UI (MUI) |
| Database | MongoDB 7 (`MongoDB.Driver` + Generic Repository Pattern) |
| Cache & Messaging | Redis 7 + ASP.NET Core SignalR (Real-Time Attendance) |
| Authentication | ASP.NET Core Identity + JWT Bearer + Refresh Token Rotation |
| AI & RAG Engine | Google Gemini API (`gemini-2.5-flash`) + MongoDB Document Chunk Retrieval |
| Logging & Docs | Serilog + Swashbuckle (Swagger / OpenAPI) |
| Containerization | Docker + Docker Compose + Nginx |

## 3. Core Modules & API Surface

### Implemented Modules

**Authentication & Authorization (`/api/Auth`, `/api/Users`):** Registration, login, refresh token rotation, logout, and role-based access control across 6 active roles (`Admin`, `Principal`, `Teacher`, `Accountant`, `Student`, `Parent`).

**People Management (`/api/Students`, `/api/Teachers`, `/api/Parents`):** Complete CRUD operations, enrollment, and parent-to-child linkage.

**Academics & Attendance (`/api/Classes`, `/api/Subjects`, `/api/Attendance`):** Class/section management, subject assignments, daily attendance marking, summaries, and live updates via SignalR (`/hubs/attendance`).

**Assessments & Finance (`/api/Exams`, `/api/Homework`, `/api/Fees`):** Exam scheduling, homework assignments, fee invoice generation, partial/full payment recording, and financial summaries.

**AI Teaching Assistant (`/api/Ai`):** One-click generation of grade-level homework assignments, multiple-choice quizzes, and student report card comments.

**School Policy RAG Chatbot (`/api/Rag`):** Admin/Principal policy document indexing into MongoDB and grounded Q&A assistant for school rules, attendance, exams, and fee policies.

## 4. Folder Structure

```text
SchoolManagement system/
│
├── Backend/
│   ├── src/
│   │   ├── SchoolMS.Domain/          # Entities, Enums, Base Classes
│   │   ├── SchoolMS.Application/     # DTOs, Interfaces, Auth Contracts
│   │   ├── SchoolMS.Infrastructure/  # MongoDB Persistence, JWT & Auth Services
│   │   └── SchoolMS.Api/             # Controllers, SignalR Hubs, Program.cs
│   │
│   ├── tests/                        # Unit & Architecture Tests
│   ├── Dockerfile
│   └── docker-compose.yml            # MongoDB & Redis containers
│
├── Frontend/
│   └── schoolms-client/              # React + TypeScript + Material UI
│       ├── src/
│       │   ├── components/           # Layout, Sidebar, Role Guards
│       │   └── pages/                # Dashboard, Students, Teachers, Attendance, AI, PolicyChat
│       │
│       └── Dockerfile                # Multi-stage Node + Nginx build
│
└── README.md
```

## 5. Getting Started (Local Development)

### Prerequisites

- [.NET 8 SDK](https://microsoft.com/)
- [Node.js 20+](https://nodejs.org/)
- [Docker Desktop](https://docker.com/)

### Step 1: Start Infrastructure (MongoDB & Redis)

```bash
cd Backend
docker-compose up -d
```

### Step 2: Configure AI Key & Run Backend API

1. Open `Backend/src/SchoolMS.Api/appsettings.json` and add your Google AI Studio (Gemini) API key:

```json
{
  "Gemini": {
    "ApiKey": "YOUR_GEMINI_API_KEY",
    "Model": "gemini-2.5-flash"
  }
}
```

2. Start the ASP.NET Core API:

```bash
cd Backend
dotnet run --project src/SchoolMS.Api --launch-profile https
```

**Swagger UI:** `https://localhost:7137/swagger`

**Health Check:** `https://localhost:7137/health`

### Step 3: Run Frontend Web Application

```bash
cd Frontend/schoolms-client
npm install
npm run dev
```

**Web App URL:** `http://localhost:5173`

## 6. First-Time Login & User Setup

### 1. Bootstrap Admin Account

On a fresh database, the very first user registered via `POST /api/Auth/register` is automatically assigned the `Admin` role.

### 2. Create Staff & Student Accounts

Once logged in as Admin (via Swagger `Authorize` or the web UI), use `POST /api/Auth/register` to create accounts for `Principal`, `Teacher`, `Accountant`, `Student`, and `Parent`.

### 3. Access the App

Log in at `http://localhost:5173` using any registered email and password to view role-specific navigation and dashboards.

## 7. Future Roadmap (Phase 2 Extensions)

- Additional operational modules: Library, Transport (GPS), Hostel, Staff/HR, Inventory, and Events.
- Advanced AI capabilities: Multi-language translation, voice-to-text, and OCR document scanning.
- Full CI/CD automation via GitHub Actions.
