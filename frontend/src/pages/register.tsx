import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";

const Register = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("user");
  const [specialite, setSpecialite] = useState("");
  const [grade, setGrade] = useState("");
  const [diplomes, setDiplomes] = useState("");
  const [formations, setFormations] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Les mots de passe ne correspondent pas");
      return;
    }

    try {
      setError(null);
      const res = await fetch("http://localhost:5000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password,
          role,
          specialite,
          grade,
          diplomes: diplomes.split(',').map(s => s.trim()).filter(Boolean),
          formations: formations.split(',').map(s => s.trim()).filter(Boolean)
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Inscription réussie ! Vous pouvez vous connecter.");
        navigate("/login");
      } else {
        setError(data.message || "Erreur lors de l'inscription");
      }
    } catch (err) {
      console.error(err);
      setError("Erreur serveur");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '600px' }}>
        <h2>Créer un compte</h2>
        <p className="auth-subtitle">Rejoignez la plateforme d'audit intelligente Taskme</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="register-grid">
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
              <label>Email professionnel</label>
              <input
                placeholder="ex: user@example.com"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="register-grid">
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
            <div className="auth-input-group">
              <label>Confirmation</label>
              <input
                placeholder="••••••••"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="register-grid">
            <div className="auth-input-group">
              <label>Rôle souhaité</label>
              <select value={role} onChange={e => setRole(e.target.value)}>
                <option value="user">Auditeur</option>
                <option value="coordinateur">Coordinateur</option>
                <option value="superAdmin">Super Admin</option>
              </select>
            </div>
            <div className="auth-input-group">
              <label>Grade professionnel</label>
              <select value={grade} onChange={e => setGrade(e.target.value)} required>
                <option value="">Sélectionner un grade</option>
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
            </div>
          </div>

          <div className="auth-input-group">
            <label>Spécialité d'audit</label>
            <select value={specialite} onChange={e => setSpecialite(e.target.value)} required>
              <option value="">Sélectionner une spécialité</option>
              <option value="pedagogique">Auditeur pédagogique</option>
              <option value="orientation">Auditeur d’orientation</option>
              <option value="planification">Auditeur de planification</option>
              <option value="financier">Auditeur des services financiers</option>
            </select>
          </div>

          <div className="auth-input-group">
            <label>Diplômes (séparés par des virgules)</label>
            <input
              placeholder="Ex: Master Audit, Doctorat..."
              value={diplomes}
              onChange={e => setDiplomes(e.target.value)}
            />
          </div>

          <div className="auth-input-group">
            <label>Formations suivies (séparées par des virgules)</label>
            <input
              placeholder="Ex: Audit Interne, Certificat IA..."
              value={formations}
              onChange={e => setFormations(e.target.value)}
            />
          </div>

          {error && <div style={{ color: "var(--danger-color)", textAlign: 'center', fontSize: '0.9rem', padding: '0.5rem', background: 'rgba(231, 76, 60, 0.1)', borderRadius: '8px' }}>{error}</div>}

          <button type="submit" className="auth-submit-btn">
            S'inscrire sur Taskme
          </button>
        </form>

        <div className="auth-footer">
          <span>Déjà membre ? </span>
          <Link to="/login">Se connecter à l'espace</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
