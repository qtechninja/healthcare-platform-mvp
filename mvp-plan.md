# MVP Plan: Healthcare Platform MVP

## Description
A demo healthcare platform with patient management, appointment scheduling, and role-based access control to showcase secure, HIPAA-aware architecture.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Patient Registry — add, search, and view patient profiles with basic demographic and medical history fields
2. Appointment Scheduler — book, view, and cancel appointments with calendar-style day/week view
3. Role-Based Access — admin vs. provider login with protected routes and session tokens
4. Secure Data Handling — all sensitive fields encrypted at rest, audit log for record access
5. Dashboard Overview — live stats tiles (total patients, today's appointments, upcoming slots)

## Pages
- Dashboard
- Patients
- Appointments
- Schedule
- Login

## API Endpoints
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/patients
- POST /api/patients
- GET /api/patients/:id
- PUT /api/patients/:id
- GET /api/appointments
- POST /api/appointments
- PUT /api/appointments/:id
- DELETE /api/appointments/:id
- GET /api/dashboard/stats

## Data Models
### User
Fields: id, name, email, passwordHash, role, createdAt

### Patient
Fields: id, firstName, lastName, dob, phone, email, medicalHistory, createdAt

### Appointment
Fields: id, patientId, providerId, date, time, status, notes, createdAt

### AuditLog
Fields: id, userId, action, resourceType, resourceId, timestamp
