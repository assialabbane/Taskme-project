import React, { useEffect, useState } from "react";
import { useAuth } from "../services/AuthContext";
import { useNotification } from "../context/NotificationContext";

interface Vehicle {
    _id?: string;
    brand: string;
    model: string;
    licensePlate: string;
    capacity: number;
    status: string; // 'disponible' | 'maintenance'
    direction: string;
}

const VehiclePage: React.FC = () => {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const { user } = useAuth();
    const { notify } = useNotification();
    const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
        brand: "",
        model: "",
        licensePlate: "",
        capacity: 4,
        status: "disponible",
        direction: "Rabat-Casa"
    });
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);

    const fetchVehicles = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch("http://localhost:5000/api/vehicles", {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.success) {
                setVehicles(data.data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setNewVehicle(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem("token");
            if (editingId) {
                // Update
                const res = await fetch(`http://localhost:5000/api/vehicles/${editingId}`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(newVehicle)
                });
                const data = await res.json();
                if (res.ok) {
                    setIsFormOpen(false);
                    setVehicles(vehicles.map(v => (v._id === editingId ? data.data : v)));
                    notify.success("Véhicule mis à jour !");
                    setEditingId(null);
                    setNewVehicle({ brand: "", model: "", licensePlate: "", capacity: 4, status: "disponible", direction: "Rabat-Casa" });
                } else {
                    notify.error(data.message || "Erreur lors de la mise à jour");
                }
            } else {
                // Create
                const res = await fetch("http://localhost:5000/api/vehicles", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(newVehicle)
                });
                const data = await res.json();
                if (res.ok) {
                    setIsFormOpen(false);
                    setVehicles([...vehicles, data.data]);
                    setNewVehicle({
                        brand: "",
                        model: "",
                        licensePlate: "",
                        capacity: 4,
                        status: "disponible",
                        direction: "Rabat-Casa"
                    });
                    notify.success("Véhicule ajouté !");
                } else {
                    notify.error(data.message || "Erreur lors de l'ajout");
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Supprimer ce véhicule ?")) return;
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`http://localhost:5000/api/vehicles/${id}`, {
                method: "DELETE",
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (res.ok) {
                setVehicles(vehicles.filter(v => v._id !== id));
                notify.success("Véhicule supprimé avec succès !");
            } else {
                notify.error("Erreur lors de la suppression");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const isAdmin = user?.role === 'coordinateur' || user?.role === 'superAdmin';

    return (
        <div className="section-container" style={{ padding: '2rem 5%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                <div>
                    <h2 className="dashboard-title">Gestion du Parc Automobile</h2>
                    <p className="dashboard-subtitle">Gérez la flotte de véhicules pour les déplacements des auditeurs</p>
                </div>
                {isAdmin && (
                    <button
                        onClick={() => {
                            setIsFormOpen(true);
                            setEditingId(null);
                            setNewVehicle({ brand: "", model: "", licensePlate: "", capacity: 4, status: "disponible", direction: "Rabat-Casa" });
                        }}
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
                        <i className="fas fa-car"></i> Ajouter un véhicule
                    </button>
                )}
            </div>

            {isAdmin && isFormOpen && (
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
                        <i className={editingId ? "fas fa-edit" : "fas fa-plus-circle"}></i>
                        {editingId ? "Modifier le Véhicule" : "Ajouter un Véhicule au parc"}
                    </h3>
                    <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
                        <label>Marque:
                            <input name="brand" placeholder="Ex: Dacia, Toyota..." value={newVehicle.brand} onChange={handleChange} required />
                        </label>
                        <label>Modèle:
                            <input name="model" placeholder="Ex: Duster, Corolla..." value={newVehicle.model} onChange={handleChange} required />
                        </label>
                        <label>Matricule:
                            <input name="licensePlate" placeholder="12345-A-1..." value={newVehicle.licensePlate} onChange={handleChange} required />
                        </label>
                        <label>Nombre de places:
                            <input type="number" name="capacity" value={newVehicle.capacity} onChange={handleChange} required />
                        </label>
                        <label>Direction assignée:
                            <select name="direction" value={newVehicle.direction} onChange={handleChange}>
                                <option value="Rabat-Casa">Rabat-Casa</option>
                                <option value="Meknès-Errachidia">Meknès-Errachidia</option>
                                <option value="Marrakech-Agadir">Marrakech-Agadir</option>
                            </select>
                        </label>
                        <label>État du véhicule:
                            <select name="status" value={newVehicle.status} onChange={handleChange}>
                                <option value="disponible">✅ Disponible</option>
                                <option value="maintenance">🔧 En maintenance</option>
                            </select>
                        </label>

                        <div style={{ display: 'flex', gap: '1rem', gridColumn: "1 / -1", marginTop: '1rem' }}>
                            <button type="submit" style={{ backgroundColor: 'var(--primary-color)', color: 'white', padding: '0.75rem 2rem' }}>
                                {editingId ? "Mettre à jour" : "Ajouter le véhicule"}
                            </button>
                            <button type="button" onClick={() => {
                                setIsFormOpen(false);
                                setEditingId(null);
                                setNewVehicle({ brand: "", model: "", licensePlate: "", capacity: 4, status: "disponible", direction: "Rabat-Casa" });
                            }} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', padding: '0.75rem 2rem' }}>
                                Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Véhicule</th>
                            <th>Matricule</th>
                            <th style={{ textAlign: 'center' }}>Places</th>
                            <th>Direction</th>
                            <th>Statut</th>
                            {isAdmin && <th style={{ textAlign: 'center' }}>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {vehicles.map(v => (
                            <tr key={v._id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <i className="fas fa-car" style={{ color: 'var(--primary-color)' }}></i>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontWeight: '700' }}>{v.brand}</span>
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{v.model}</span>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <span style={{ fontFamily: 'monospace', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}>
                                        {v.licensePlate}
                                    </span>
                                </td>
                                <td style={{ textAlign: 'center', fontWeight: '600' }}>{v.capacity}</td>
                                <td>
                                    <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                                        <i className="fas fa-route" style={{ marginRight: '5px', opacity: 0.5 }}></i>
                                        {v.direction}
                                    </span>
                                </td>
                                <td>
                                    <span className={`status-badge status-${v.status === 'disponible' ? 'acceptée' : 'refusée'}`} style={{ fontSize: '0.65rem' }}>
                                        {v.status === 'disponible' ? 'DISPONIBLE' : 'MAINTENANCE'}
                                    </span>
                                </td>
                                {isAdmin && (
                                    <td>
                                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                                            <button
                                                onClick={() => {
                                                    setIsFormOpen(true);
                                                    setEditingId(v._id!);
                                                    setNewVehicle({ ...v });
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }}
                                                title="Modifier"
                                                className="action-btn btn-edit"
                                            >
                                                <i className="fas fa-edit"></i>
                                            </button>
                                            <button
                                                onClick={() => handleDelete(v._id!)}
                                                title="Supprimer"
                                                className="action-btn btn-delete"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default VehiclePage;
