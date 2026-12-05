# Project Management Hub

A full-stack, real-time project management and team collaboration platform built with **ASP.NET Core Web API**, **SignalR**, and **React**. Teams can manage projects, assign members with role-based permissions, track tasks, and collaborate in live project chat rooms with instant cross-device synchronization.

---

## Screenshots

| Desktop View | Mobile View |
| :---: | :---: |
| <img src="./screenshots/desktop-preview.jpeg" alt="Desktop Workspace Preview" width="600" /> | <img src="./screenshots/mobile-preview.jpeg" alt="Mobile Workspace Preview" width="240" /> |

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC):** JWT-based authentication supporting `Admin`, `Manager`, and `Developer` roles with route guards and server-side permission enforcement.
- **Project & Member Management:** Create and manage projects, invite team members by username, assign project roles, and enforce creator/admin ownership controls.
- **Real-Time SignalR Collaboration:** Live project rooms powered by ASP.NET Core SignalR that broadcast task creations, edits, deletions, room presence notices, and live session chat messages instantaneously across connected devices.
- **Responsive Multi-Device UI:** Built with React, Vite, and Tailwind CSS for seamless use across desktop browsers and mobile devices on the same network.

---

## Tech Stack

- **Backend:** ASP.NET Core Web API (.NET), Entity Framework Core, SQL Server, ASP.NET Core SignalR, JWT Bearer Authentication
- **Frontend:** React, Vite, React Router, Axios, `@microsoft/signalr`, Tailwind CSS, Lucide React

---

## Project Structure

```text
Project Management Hub/
├── Project Management/    # ASP.NET Core Web API & SignalR Hub
│   ├── Controllers/       # Auth, Projects, Tasks, and Members endpoints
│   ├── Data/              # EF Core AppDbContext & migrations
│   ├── DTOs/              # Request and response data transfer objects
│   ├── Hubs/              # ProjectHub for real-time SignalR rooms
│   └── Models/            # Database entities
├── project/               # React + Vite frontend application
│   └── src/
│       ├── api/           # Axios client & API service wrappers
│       ├── components/    # Navbar, ProtectedRoute, ProjectChatPanel
│       ├── context/       # AuthContext for JWT & role state
│       ├── hooks/         # useProjectHub SignalR lifecycle hook
│       └── pages/         # HomePage, Login, Register, Dashboard, Workspace
├── screenshots/           # Application preview images
└── README.md
```

---

## Getting Started

### Prerequisites
- [.NET SDK](https://dotnet.microsoft.com/download)
- [SQL Server](https://www.microsoft.com/sql-server) (LocalDB or SQL Server Express)
- [Node.js](https://nodejs.org/) (v18+ recommended)

### 1. Backend Setup (`Project Management`)
1. Navigate to the backend directory:
   ```bash
   cd "Project Management"
   ```
2. Update the database connection string and JWT settings in `appsettings.json` (or `appsettings.Development.json`).
3. Apply Entity Framework Core migrations to create the database:
   ```bash
   dotnet ef database update
   ```
4. Start the API server:
   ```bash
   dotnet run
   ```
   The backend runs by default at `http://localhost:5013`.

### 2. Frontend Setup (`project`)
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd project
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in `project/` (or copy `.env.example`) and set the API base URL:
   ```env
   VITE_API_BASE_URL=http://localhost:5013
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## License

This project is open source and available under the [MIT License](LICENSE).
