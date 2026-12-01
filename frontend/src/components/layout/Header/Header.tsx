
import React from "react";
import { useNavigate } from "react-router-dom";
import NotificationBell from "../../NotificationBell";
import "./Header.css";

interface AppProps {
  theme: "light" | "dark" | null;
  toggleTheme: () => void;
  toggleSidebar: () => void;
}

const Header: React.FC<AppProps> = ({ theme, toggleTheme, toggleSidebar }) => {
  const navigate = useNavigate();
  const isLoggedIn = Boolean(localStorage.getItem("token"));

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className="header">
      <div className="header-left">
        <button id="open-sidebar" className="sidebar-toggle" onClick={toggleSidebar} title="Menu">
          <i className="fas fa-bars"></i>
        </button>
      </div>

      <div className="header-center">
        <div className="header-logo" onClick={() => navigate("/tasks")}>
          <i className="fas fa-tasks"></i>
          <h1>Taskme</h1>
        </div>
      </div>

      <div className="header-right">
        <button id="theme-toggle" className="header-action-btn theme-toggle-btn" onClick={toggleTheme} title={theme === "dark" ? "Mode Clair" : "Mode Sombre"}>
          <i className={`fas ${theme === "dark" ? "fa-sun" : "fa-moon"}`}></i>
        </button>

        {isLoggedIn && (
          <div className="header-user-actions">
            <NotificationBell />
            <button className="header-action-btn logout-btn" onClick={handleLogout} title="Déconnexion">
              <i className="fas fa-sign-out-alt"></i>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;