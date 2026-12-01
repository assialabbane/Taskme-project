import { useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import './HomePage.css';

const HomePage = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'superAdmin': return 'Super Administrateur';
      case 'coordinateur': return 'Coordinateur';
      default: return 'Auditeur';
    }
  };

  return (
    <div className="home-container">
      <section className="hero-section">
        <div className="hero-content">
          <h1>Taskme</h1>
          <p className="hero-subtitle">
            Gérez, affectez et collaborez sur vos tâches avec une intelligence artificielle de pointe.
            Optimisez vos processus et gagnez en productivité dès aujourd'hui.
          </p>

          {!token ? (
            <div className="auth-cta">
              <button className="btn-primary-glow" onClick={() => navigate("/login")}>
                Commencer maintenant <i className="fas fa-arrow-right"></i>
              </button>
              <button className="btn-outline-glass" onClick={() => navigate("/register")}>
                Créer un compte
              </button>
            </div>
          ) : (
            <div className="welcome-banner">
              <h2>Ravi de vous revoir, <span className="highlight-text">{user?.username}</span> !</h2>
              <p>Vous êtes connecté en tant que <span className="role-badge">{getRoleLabel(user?.role)}</span>.</p>
            </div>
          )}
        </div>
      </section>

      {token ? (
        <section className="dashboard-preview">
          <h3>Accès Rapide</h3>
          <div className="quick-actions-grid">
            <div className="action-card glass-card" onClick={() => navigate("/profile")}>
              <div className="icon-wrapper gradient-1">
                <i className="fas fa-user-circle"></i>
              </div>
              <div className="card-content">
                <h4>Mon Profil</h4>
                <p>Gérez vos informations personnelles</p>
              </div>
            </div>

            <div className="action-card glass-card" onClick={() => navigate("/tasks")}>
              <div className="icon-wrapper gradient-2">
                <i className="fas fa-tasks"></i>
              </div>
              <div className="card-content">
                <h4>Mes Tâches</h4>
                <p>Suivez vos missions en cours</p>
              </div>
            </div>

            <div className="action-card glass-card" onClick={() => navigate("/chat")}>
              <div className="icon-wrapper gradient-3">
                <i className="fas fa-comments"></i>
              </div>
              <div className="card-content">
                <h4>Messagerie</h4>
                <p>Échangez avec vos collaborateurs</p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="features-section">
          <div className="feature-card">
            <i className="fas fa-robot feature-icon"></i>
            <h3>IA Intelligente</h3>
            <p>Affectation automatique des tâches basée sur les compétences et la disponibilité.</p>
          </div>
          <div className="feature-card">
            <i className="fas fa-chart-line feature-icon"></i>
            <h3>Analyses Précises</h3>
            <p>Suivez la performance et l'équité de la distribution des tâches en temps réel.</p>
          </div>
          <div className="feature-card">
            <i className="fas fa-users feature-icon"></i>
            <h3>Collaboration Fluide</h3>
            <p>Une plateforme unifiée pour coordinateurs et auditeurs.</p>
          </div>
        </section>
      )}
    </div>
  );
};

export default HomePage;