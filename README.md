# SprintFlow — Multi-Tenant Issue Tracker & Sprint Board

A full-stack, multi-tenant project management and Kanban issue tracker built with the **MERN stack + TypeScript**. Designed around strict workspace data isolation, Role-Based Access Control (RBAC), optimistic drag-and-drop reordering, and automated audit logging.

**Live Demo:** [https://sprintflow-six.vercel.app/login](https://sprintflow-six.vercel.app/login)  
**One-Click Demo Login:** `aayush@sprintflow.dev` / `password123` (Admin in *Acme Engineering*, Member in *Nova Labs*)

---

## Key Engineering Highlights

- **Multi-Tenant Architecture:** Every workspace, project, issue, and audit entry is scoped by `organizationId` with middleware-enforced membership checks (`requireOrgRole`) preventing cross-tenant access.
- **Role-Based Access Control (RBAC):** Three workspace roles (`ADMIN`, `MANAGER`, `MEMBER`) enforced both on Express REST endpoints and reflected dynamically in the React UI.
- **Secure JWT Auth + Silent Refresh:** Short-lived access tokens (`15m`) kept in memory (never `localStorage`) paired with `HttpOnly` refresh cookies (`7d`) and an Axios interceptor that transparently retries `401` responses.
- **Optimistic Drag-and-Drop Kanban:** Powered by `@dnd-kit` with atomic MongoDB `bulkWrite` column re-indexing and automatic UI rollback on network failure.
- **Atomic Ticket Numbering & Audit Trail:** Uses MongoDB `$inc` counters for collision-free keys (`ENG-1`, `ENG-2`) and automatically records status, priority, assignee, and comment events in `ActivityLog`.
- **Schema & Runtime Validation:** End-to-end TypeScript with Zod validation for request payloads, query params, and startup environment variables.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, `@dnd-kit`, Axios, Lucide Icons |
| **Backend** | Node.js, Express 5, TypeScript, Zod, JWT, bcryptjs, Helmet, Express Rate Limit |
| **Database** | MongoDB Atlas, Mongoose (compound & text indexes) |
| **Deployment** | Vercel (Frontend), Render (Backend API), MongoDB Atlas (Database) |

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/aayushaevin/sprintflow.git
   cd sprintflow