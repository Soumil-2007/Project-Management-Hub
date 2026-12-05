import { useNavigate } from "react-router-dom";
import { FolderKanban, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLE_BADGE_STYLES = {
  Admin: "bg-red-100 text-red-700 border-red-200",
  Manager: "bg-amber-100 text-amber-700 border-amber-200",
  Developer: "bg-sky-100 text-sky-700 border-sky-200",
};

export default function Navbar() {
  const { userName, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2 text-slate-900">
          <FolderKanban className="h-6 w-6 text-blue-600" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight">ProjectHub</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {(userName || "?").charAt(0).toUpperCase()}
            </span>
            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
              {userName}
            </span>
            <span
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
                ROLE_BADGE_STYLES[role] || "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {role}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
