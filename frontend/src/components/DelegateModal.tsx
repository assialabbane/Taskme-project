import React, { useState, useEffect } from 'react';
import { Task } from '../pages/TaskPage/types';

interface User {
    _id: string;
    username: string;
    specialites: string[];
}

interface Props {
    task: Task;
    onClose: () => void;
    onDelegate: () => void;
}

const DelegateModal: React.FC<Props> = ({ task, onClose, onDelegate }) => {
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState('');

    useEffect(() => {
        const fetchUsers = async () => {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/users', {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.success) {
                // Filter by specialty and exclude current assignee
                // "une tâche d’une spécialité particulière ne peut être affectée qu’à un auditeur de même spécialité"
                const candidates = data.data.filter((u: User) => {
                    const isAlreadyAssigned = Array.isArray(task.assignedTo) && task.assignedTo.some((a: any) =>
                        (typeof a === 'string' ? a === u._id : a?._id === u._id)
                    );
                    if (isAlreadyAssigned) return false;

                    // Task can have multiple specialties? Let's check if there's an overlap
                    if (task.specialites && task.specialites.length > 0) {
                        return task.specialites.some(s => u.specialites?.includes(s));
                    }
                    return true;
                });
                setUsers(candidates);
            }
        };
        fetchUsers();
    }, [task.assignedTo]);

    const handleSubmit = async () => {
        if (!selectedUser) return;
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:5000/api/assignments/${task.id}/delegate`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ targetUserId: selectedUser })
            });
            const data = await res.json();
            if (res.ok) {
                alert('Demande de délégation envoyée.');
                onDelegate();
                onClose();
            } else {
                alert(data.message);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 1200, backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)'
        }}>
            <div style={{
                backgroundColor: 'var(--bg-main)',
                padding: '2rem',
                borderRadius: 'var(--radius-lg)',
                minWidth: '350px',
                maxWidth: '450px',
                boxShadow: 'var(--shadow-xl)',
                border: '1px solid var(--border-light)',
                animation: 'authFadeIn 0.3s ease'
            }}>
                <h3 style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginTop: 0, color: 'var(--text-primary)', fontWeight: '800' }}>
                    <i className="fas fa-exchange-alt" style={{ marginRight: '10px', color: 'var(--info-color)' }}></i>
                    Déléguer : {task.taskName}
                </h3>

                <p style={{ margin: '1.5rem 0 0.5rem 0', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '0.9rem' }}>Choisissez un auditeur :</p>
                <div className="auth-input-group" style={{ marginBottom: '1.5rem' }}>
                    <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                        <option value="">-- Sélectionner un collègue --</option>
                        {users.map(u => (
                            <option key={u._id} value={u._id}>
                                {u.username} ({u.specialites?.join(', ')})
                            </option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
                    <button onClick={onClose} className="btn-secondary" style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)' }}>Annuler</button>
                    <button onClick={handleSubmit} disabled={!selectedUser} className="btn-primary" style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', opacity: selectedUser ? 1 : 0.5 }}>Envoyer</button>
                </div>
            </div>
        </div>
    );
};

export default DelegateModal;
