import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import "./Auth.css";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || "/tasks";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || "Erreur d'authentification");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Bienvenue</h2>
        <p className="auth-subtitle">Connectez-vous pour accéder à votre espace Taskme</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-input-group">
            <label>Nom d'utilisateur</label>
            <input
              placeholder="Ex: john_doe"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="auth-input-group">
            <label>Mot de passe</label>
            <input
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <div style={{ color: "var(--danger-color)", textAlign: 'center', fontSize: '0.9rem', padding: '0.5rem', background: 'rgba(231, 76, 60, 0.1)', borderRadius: '8px' }}>{error}</div>}

          <button type="submit" className="auth-submit-btn">
            Se connecter
          </button>
        </form>

        <div className="auth-footer">
          <span>Vous n'avez pas de compte ? </span>
          <Link to="/register">Rejoindre Taskme</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
