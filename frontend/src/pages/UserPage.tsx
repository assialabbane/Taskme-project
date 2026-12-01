import React, { useEffect, useState } from "react";
import { useAuth } from "../services/AuthContext";
import { useNotification } from "../context/NotificationContext";

interface User {
    _id: string;
    username: string;
    email?: string;
    role: string;
    grade: string;
    specialites: string[];
    diplomes: string[];
    formations: string[];
}

const UserPage: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const { user: currentUser } = useAuth();
    const { notify } = useNotification();
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [creatingUser, setCreatingUser] = useState(false);

    // Form state
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("user");
    const [grade, setGrade] = useState("C");
    const [specialites, setSpecialites] = useState<string[]>([]);
    const [diplomes, setDiplomes] = useState("");
    const [formations, setFormations] = useState("");
    const [active, setActive] = useState(true);

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch("http://localhost:5000/api/users", {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.success) {
                setUsers(data.data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleEditClick = (u: User) => {
        setCreatingUser(false);
        setEditingUser(u);
        setUsername(u.username);
        setEmail(u.email || "");
        setPassword("");
        setRole(u.role);
        setGrade(u.grade || 'C');
        setSpecialites(u.specialites || []);
        setDiplomes((u.diplomes || []).join(", "));
        setFormations((u.formations || []).join(", "));
        setActive((u as any).active !== undefined ? (u as any).active : true);
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        try {
            const token = localStorage.getItem("token");
            const updatedData: any = {
                username, // Typically username shouldn't change, but allowing it for now
                email,
                role,
                grade,
                specialites,
                diplomes: diplomes.split(",").map(s => s.trim()).filter(Boolean),
                formations: formations.split(",").map(s => s.trim()).filter(Boolean),
                active
            };

            // Only include password if it's been changed
            if (password) {
                updatedData.password = password;
            }

            const res = await fetch(`http://localhost:5000/api/users/${editingUser._id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify(updatedData)
            });

            if (res.ok) {
                notify.success("Utilisateur mis à jour !");
                setEditingUser(null);
                fetchUsers();
            } else {
                const data = await res.json();
                notify.error(data.message || "Erreur lors de la mise à jour");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Supprimer cet utilisateur ?")) return;
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`http://localhost:5000/api/users/${id}`, {
                method: "DELETE",
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (res.ok) {
                setUsers(users.filter(u => u._id !== id));
                notify.success("Utilisateur supprimé !");
            } else {
                notify.error("Erreur lors de la suppression");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateClick = () => {
        setEditingUser(null);
        setCreatingUser(true);
        setUsername("");
        setEmail("");
        setPassword("");
        setRole("user");
        setGrade("C");
        setSpecialites([]);
        setDiplomes("");
        setFormations("");
        setActive(true);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!username || !password) {
            notify.error("Nom d'utilisateur et mot de passe requis !");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const newUserData = {
                username,
                email,
                password,
                role,
                grade,
                specialites,
                diplomes: diplomes.split(",").map(s => s.trim()).filter(Boolean),
                formations: formations.split(",").map(s => s.trim()).filter(Boolean),
                active
            };

            const res = await fetch(`http://localhost:5000/api/users`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify(newUserData)
            });

            if (res.ok) {
                notify.success("Utilisateur créé avec succès !");
                setCreatingUser(false);
                fetchUsers();
            } else {
                const data = await res.json();
                notify.error(data.message || "Erreur lors de la création");
            }
        } catch (err) {
            console.error(err);
            notify.error("Erreur serveur");
        }
    };

    const handleSpecialityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSpecialites(Array.from(e.target.selectedOptions, o => o.value));
    };

    // Helper function to determine if current user can manage target user
    const canManageUser = (targetUser: User): boolean => {
        if (!currentUser) return false;
        // SuperAdmin can manage everyone
        if (currentUser.role === 'superAdmin') return true;
        // Coordinateur can manage everyone except superAdmin
        if (currentUser.role === 'coordinateur' && targetUser.role !== 'superAdmin') return true;
        // Regular users cannot manage anyone
        return false;
    };

    return (
        <div className="section-container" style={{ padding: '2rem 5%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                <div>
                    <h2 className="dashboard-title">Gestion des Utilisateurs</h2>
                    <p className="dashboard-subtitle">Gérez les comptes, rôles et spécialités de votre équipe</p>
                </div>
                {(currentUser?.role === 'coordinateur' || currentUser?.role === 'superAdmin') && (
                    <button
                        onClick={handleCreateClick}
                        className="btn-primary"
                        style={{
                            background: 'var(--primary-color)',
                            color: 'white',
                            padding: '0.75rem 1.5rem',
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            cursor: 'pointer',
                            fontWeight: '700',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            boxShadow: 'var(--shadow-md)'
                        }}
                    >
                        <i className="fas fa-user-plus"></i> Créer un utilisateur
                    </button>
                )}
            </div>

            {creatingUser && (
                <div style={{
                    marginBottom: "2.5rem",
                    padding: "2rem",
                    borderRadius: "var(--radius-lg)",
                    backgroundColor: "var(--bg-alt)",
                    border: "1px solid var(--border-light)",
                    boxShadow: "var(--shadow-sm)",
                    animation: "fadeIn 0.3s ease-out"
                }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
                        <i className="fas fa-plus-circle"></i> Créer un nouvel utilisateur
                    </h3>
                    <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
                        <label>Nom d'utilisateur *:
                            <input required value={username} onChange={e => setUsername(e.target.value)} />
                        </label>
                        <label>Mot de passe *:
                            <input required type="password" value={password} onChange={e => setPassword(e.target.value)} />
                        </label>
                        <label>Email:
                            <input value={email} onChange={e => setEmail(e.target.value)} type="email" />
                        </label>
                        <label>Rôle:
                            <select value={role} onChange={e => setRole(e.target.value)}>
                                <option value="user">Auditeur (User)</option>
                                <option value="coordinateur">Coordinateur (Admin)</option>
                                {currentUser?.role === 'superAdmin' && <option value="superAdmin">Super Admin</option>}
                            </select>
                        </label>
                        <label>Grade:
                            <select value={grade} onChange={e => setGrade(e.target.value)}>
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                            </select>
                        </label>
                        <label>Statut du compte:
                            <select value={active ? 'active' : 'inactive'} onChange={e => setActive(e.target.value === 'active')}>
                                <option value="active">✅ Actif</option>
                                <option value="inactive">❌ Inactif</option>
                            </select>
                        </label>
                        <label style={{ gridColumn: "1 / -1" }}>Spécialités:
                            <div className="tag-container" style={{ display: 'flex', gap: '10px', marginTop: '5px', flexWrap: 'wrap' }}>
                                {['pedagogique', 'orientation', 'planification', 'financier'].map(s => (
                                    <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'var(--bg-main)', padding: '5px 12px', borderRadius: '20px', border: '1px solid var(--border-light)', cursor: 'pointer', fontSize: '0.9rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={specialites.includes(s)}
                                            onChange={(e) => {
                                                if (e.target.checked) setSpecialites([...specialites, s]);
                                                else setSpecialites(specialites.filter(sp => sp !== s));
                                            }}
                                            style={{ width: 'auto' }}
                                        />
                                        {s.charAt(0).toUpperCase() + s.slice(1)}
                                    </label>
                                ))}
                            </div>
                        </label>
                        <label>Diplômes:
                            <input value={diplomes} onChange={e => setDiplomes(e.target.value)} placeholder="Doctorat, Master..." />
                        </label>
                        <label>Formations:
                            <input value={formations} onChange={e => setFormations(e.target.value)} placeholder="Audit interne, Gestion de projet..." />
                        </label>

                        <div style={{ display: 'flex', gap: '1rem', gridColumn: "1 / -1", marginTop: '1rem' }}>
                            <button type="submit" style={{ backgroundColor: 'var(--primary-color)', color: 'white', padding: '0.75rem 2rem' }}>Créer l'utilisateur</button>
                            <button type="button" onClick={() => setCreatingUser(false)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', padding: '0.75rem 2rem' }}>Annuler</button>
                        </div>
                    </form>
                </div>
            )}

            {editingUser && (
                <div style={{
                    marginBottom: "2.5rem",
                    padding: "2rem",
                    borderRadius: "var(--radius-lg)",
                    backgroundColor: "var(--bg-alt)",
                    border: "1px solid var(--border-light)",
                    boxShadow: "var(--shadow-sm)",
                    animation: "fadeIn 0.3s ease-out"
                }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
                        <i className="fas fa-edit"></i> Modifier {editingUser.username}
                    </h3>
                    <form onSubmit={handleUpdate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
                        <label>Nom d'utilisateur:
                            <input value={username} onChange={e => setUsername(e.target.value)} />
                        </label>
                        <label>Nouveau mot de passe:
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Laisser vide pour ne pas changer" />
                        </label>
                        <label>Email:
                            <input value={email} onChange={e => setEmail(e.target.value)} type="email" />
                        </label>
                        <label>Rôle:
                            <select value={role} onChange={e => setRole(e.target.value)}>
                                <option value="user">Auditeur (User)</option>
                                <option value="coordinateur">Coordinateur (Admin)</option>
                                <option value="superAdmin">Super Admin</option>
                            </select>
                        </label>
                        <label>Grade:
                            <select value={grade} onChange={e => setGrade(e.target.value)}>
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                            </select>
                        </label>
                        <label>Statut:
                            <select value={active ? 'active' : 'inactive'} onChange={e => setActive(e.target.value === 'active')}>
                                <option value="active">✅ Actif</option>
                                <option value="inactive">❌ Inactif</option>
                            </select>
                        </label>
                        <label style={{ gridColumn: "1 / -1" }}>Spécialités:
                            <div className="tag-container" style={{ display: 'flex', gap: '10px', marginTop: '5px', flexWrap: 'wrap' }}>
                                {['pedagogique', 'orientation', 'planification', 'financier'].map(s => (
                                    <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'var(--bg-main)', padding: '5px 12px', borderRadius: '20px', border: '1px solid var(--border-light)', cursor: 'pointer', fontSize: '0.9rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={specialites.includes(s)}
                                            onChange={(e) => {
                                                if (e.target.checked) setSpecialites([...specialites, s]);
                                                else setSpecialites(specialites.filter(sp => sp !== s));
                                            }}
                                            style={{ width: 'auto' }}
                                        />
                                        {s.charAt(0).toUpperCase() + s.slice(1)}
                                    </label>
                                ))}
                            </div>
                        </label>
                        <label>Diplômes:
                            <input value={diplomes} onChange={e => setDiplomes(e.target.value)} />
                        </label>
                        <label>Formations:
                            <input value={formations} onChange={e => setFormations(e.target.value)} />
                        </label>

                        <div style={{ display: 'flex', gap: '1rem', gridColumn: "1 / -1", marginTop: '1rem' }}>
                            <button type="submit" style={{ backgroundColor: 'var(--primary-color)', color: 'white', padding: '0.75rem 2rem' }}>Enregistrer les modifications</button>
                            <button type="button" onClick={() => setEditingUser(null)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', padding: '0.75rem 2rem' }}>Annuler</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Utilsateur</th>
                            <th>Contact</th>
                            <th>Rôle & Grade</th>
                            <th>Profil Technique</th>
                            <th style={{ textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u._id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                            {u.username.substring(0, 2).toUpperCase()}
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontWeight: '700' }}>{u.username}</span>
                                            <span style={{ fontSize: '0.75rem', color: (u as any).active === false ? 'var(--danger-color)' : 'var(--success-color)' }}>
                                                {(u as any).active === false ? '• Inactif' : '• Actif'}
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
                                        <span>{u.email || '-'}</span>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span className={`status-badge status-${u.role === 'superAdmin' ? 'refusée' : u.role === 'coordinateur' ? 'distribuée' : 'terminée'}`} style={{ fontSize: '0.65rem' }}>
                                            {u.role}
                                        </span>
                                        <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>Grade {u.grade}</span>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                            {u.specialites?.map(s => (
                                                <span key={s} style={{ fontSize: '0.7rem', background: 'var(--bg-secondary)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border-light)' }}>{s}</span>
                                            ))}
                                        </div>
                                        {u.diplomes && u.diplomes.length > 0 && (
                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>🎓 {u.diplomes.join(", ")}</span>
                                        )}
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                                        {canManageUser(u) ? (
                                            <>
                                                <button onClick={() => handleEditClick(u)} title="Modifier" className="action-btn btn-edit">
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                                <button onClick={() => handleDelete(u._id)} title="Supprimer" className="action-btn btn-delete">
                                                    <i className="fas fa-trash"></i>
                                                </button>
                                            </>
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)', opacity: 0.5 }} title="Accès restreint">
                                                <i className="fas fa-lock"></i>
                                            </span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UserPage;
