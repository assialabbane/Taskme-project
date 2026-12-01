import React, { useEffect, useState } from "react";
import { useAuth } from "../services/AuthContext";
import { useNotification } from "../context/NotificationContext";
import "./ProfilePage.css";

interface UserProfile {
  _id: string;
  username: string;
  email?: string;
  role: string;
  grade?: string;
  specialites?: string[];
  diplomes?: string[];
  formations?: string[];
  active?: boolean;
}

const ProfilePage: React.FC = () => {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { notify } = useNotification();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user || !token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`http://localhost:5000/api/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success) {
          const currentUser = data.data.find((u: UserProfile) => u.username === user.username);
          if (currentUser) {
            setProfile(currentUser);
            setNewEmail(currentUser.email || "");
          }
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, token]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      notify.error("Les mots de passe ne correspondent pas.");
      return;
    }

    setIsSubmitting(true);
    setIsSubmitting(true);

    try {
      const res = await fetch(`http://localhost:5000/api/users/profile/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: newEmail,
          password: newPassword || undefined
        })
      });

      const data = await res.json();
      if (data.success) {
        notify.success("Profil mis à jour avec succès !");
        setProfile({ ...profile!, email: newEmail });
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setIsEditing(false), 2000);
      } else {
        notify.error(data.message || "Erreur lors de la mise à jour");
      }
    } catch (err) {
      notify.error("Erreur serveur");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case 'superAdmin': return 'Super Administrateur';
      case 'coordinateur': return 'Coordinateur';
      case 'user': return 'Auditeur';
      default: return role;
    }
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2rem', color: 'var(--primary-color)' }}></i>
          <p style={{ marginTop: '1rem' }}>Chargement de votre profil...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-container">
        <div className="profile-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <i className="fas fa-exclamation-circle" style={{ fontSize: '2rem', color: 'var(--danger-color)' }}></i>
          <p style={{ marginTop: '1rem' }}>Veuillez vous connecter pour accéder à votre profil.</p>
        </div>
      </div>
    );
  }

  const displayProfile = profile || user;

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-main-layout">
          {/* Sidebar / Left Column */}
          <div className="profile-sidebar">
            <div className="profile-header-horizontal">
              <div className="profile-avatar-wrapper">
                <i className="fas fa-user-circle"></i>
              </div>
              <button
                className="edit-profile-btn-overlay"
                onClick={() => setIsEditing(!isEditing)}
                title={isEditing ? "Annuler" : "Modifier le profil"}
              >
                <i className={`fas ${isEditing ? 'fa-times' : 'fa-edit'}`}></i>
              </button>
            </div>

            <div className="profile-sidebar-info">
              <h1 className="profile-name">{displayProfile.username}</h1>
              <span className="profile-role-badge">{getRoleName(displayProfile.role)}</span>
              <div className="profile-sidebar-meta">
                <div className="meta-item">
                  <i className="fas fa-envelope"></i>
                  <span>{displayProfile.email || 'Email non renseigné'}</span>
                </div>
                <div className="meta-item">
                  <i className={`fas fa-circle ${profile?.active !== false ? 'text-success' : 'text-danger'}`}></i>
                  <span>{profile?.active !== false ? 'Compte Actif' : 'Compte Inactif'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Content / Right Column */}
          <div className="profile-content-area">
            {isEditing ? (
              <div className="profile-edit-form">
                <h3><i className="fas fa-user-edit"></i> Modifier mes informations</h3>
                <form onSubmit={handleUpdate} className="edit-form">
                  <div className="profile-field">
                    <label className="profile-label">Nouvel Email</label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="profile-input"
                      placeholder="votre@email.com"
                      required
                    />
                  </div>
                  <div className="profile-field">
                    <label className="profile-label">Nouveau Mot de passe</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="profile-input"
                      placeholder="Laissez vide pour ne pas changer"
                    />
                  </div>
                  <div className="profile-field">
                    <label className="profile-label">Confirmer le Mot de passe</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="profile-input"
                      placeholder="Confirmez le nouveau mot de passe"
                    />
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="save-btn btn-success"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? <><i className="fas fa-spinner fa-spin"></i> Enregistrement...</> : "Enregistrer les modifications"}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setIsEditing(false)}
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="profile-details-sections">
                <div className="details-header">
                  <h2><i className="fas fa-address-card"></i> Détails du Profil</h2>
                </div>

                <div className="profile-grid-horizontal">
                  {/* Section: Informations Complémentaires */}
                  <div className="profile-section-card">
                    <h3><i className="fas fa-info-circle"></i> Grade & Statut</h3>
                    <div className="field-group">
                      <div className="profile-field-item">
                        <span className="field-label">Grade</span>
                        <span className="field-value">{profile?.grade || 'Non spécifié'}</span>
                      </div>
                      <div className="profile-field-item">
                        <span className="field-label">Disponibilité</span>
                        <span className="field-value status-active">Disponible pour mission</span>
                      </div>
                    </div>
                  </div>

                  {/* Section: Spécialités & Compétences */}
                  <div className="profile-section-card">
                    <h3><i className="fas fa-star"></i> Spécialités</h3>
                    {profile?.specialites && profile.specialites.length > 0 ? (
                      <div className="tag-container">
                        {profile?.specialites?.map((spec, i) => (
                          <span key={i} className="profile-tag-pill">{spec}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-msg">Aucune spécialité renseignée.</p>
                    )}
                  </div>

                  {/* Section: Diplômes */}
                  <div className="profile-section-card">
                    <h3><i className="fas fa-graduation-cap"></i> Diplômes</h3>
                    {profile?.diplomes && profile.diplomes.length > 0 ? (
                      <div className="tag-container">
                        {profile?.diplomes?.map((dip, i) => (
                          <span key={i} className="profile-tag-pill">{dip}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-msg">Aucun diplôme renseigné.</p>
                    )}
                  </div>

                  {/* Section: Formations */}
                  <div className="profile-section-card">
                    <h3><i className="fas fa-book-open"></i> Formations</h3>
                    {profile?.formations && profile.formations.length > 0 ? (
                      <div className="tag-container">
                        {profile?.formations?.map((form, i) => (
                          <span key={i} className="profile-tag-pill">{form}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-msg">Aucune formation renseignée.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
