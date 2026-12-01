import React from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../services/AuthContext";
import './Sidebar.css';

const Sidebar: React.FC = () => {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const isLoggedIn = Boolean(token);

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/login");
    };

    // Check if user has access to a specific page
    const canAccessUsers = user?.role === 'coordinateur' || user?.role === 'superAdmin';
    const canAccessVehicles = isLoggedIn; // All logged-in users can see vehicles
    const canAccessTasks = isLoggedIn; // All logged-in users can see tasks
    const canAccessDashboard = isLoggedIn; // All logged-in users can see dashboard

    return (
        <aside id="sidebar" className="sidebar">
            <h2>Taskme</h2>
            <ul className="sidebar-nav">
                <li>
                    <Link to="/">
                        <i className="fas fa-home"></i>
                        <span>Accueil</span>
                    </Link>
                </li>

                {isLoggedIn && (
                    <li>
                        <Link to="/profile">
                            <i className="fas fa-user"></i>
                            <span>Profil</span>
                        </Link>
                    </li>
                )}

                {canAccessDashboard && (
                    <li>
                        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-chart-line"></i>
                            <span>Tableau de Bord</span>
                        </NavLink>
                    </li>
                )}

                {canAccessDashboard && (
                    <li>
                        <NavLink to="/history" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-history"></i>
                            <span>Historique</span>
                        </NavLink>
                    </li>
                )}

                {isLoggedIn && (
                    <li>
                        <NavLink to="/chat" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-comments"></i>
                            <span>Chat</span>
                        </NavLink>
                    </li>
                )}

                {canAccessTasks && (
                    <li>
                        <NavLink to="/tasks" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-tasks"></i>
                            <span>Tâches</span>
                        </NavLink>
                    </li>
                )}

                {canAccessVehicles && (
                    <li>
                        <NavLink to="/vehicles" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-car"></i>
                            <span>Véhicules</span>
                        </NavLink>
                    </li>
                )}

                {canAccessUsers && (
                    <li>
                        <NavLink to="/users" className={({ isActive }) => (isActive ? "active" : "")}>
                            <i className="fas fa-users-cog"></i>
                            <span>Utilisateurs</span>
                        </NavLink>
                    </li>
                )}

                {!isLoggedIn && (
                    <>
                        <li><Link to="/login"><i className="fas fa-sign-in-alt"></i><span>Connexion</span></Link></li>
                        <li><Link to="/register"><i className="fas fa-user-plus"></i><span>Inscription</span></Link></li>
                    </>
                )}
            </ul>

            {isLoggedIn && (
                <div className="sidebar-footer">
                    <button onClick={handleLogout} className="logout-btn">
                        <i className="fas fa-sign-out-alt"></i>
                        <span>Déconnexion</span>
                    </button>
                </div>
            )}
        </aside>
    );
};

export default Sidebar;