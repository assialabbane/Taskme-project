import React, { useState, useEffect } from 'react';
import { Task } from '../pages/TaskPage/types';

interface User {
    _id: string;
    username: string;
    specialites: string[];
    grade?: string;
}

interface Props {
    task: Task;
    onClose: () => void;
    onAssign: () => void;
}

const AssignmentModal: React.FC<Props> = ({ task, onClose, onAssign }) => {
    const [candidates, setCandidates] = useState<any[]>([]);
    const [systemJustification, setSystemJustification] = useState('');
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [mode, setMode] = useState<'semi-auto' | 'automatique' | 'manual'>(
        task.mode === 'automatique' ? 'automatique' : (task.mode === 'manuel' ? 'manual' : 'semi-auto')
    );
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [justification, setJustification] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem('token');
            const headers: Record<string, string> = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            try {
                // Fetch based on current modal mode
                let endpoint = '';
                if (mode === 'semi-auto') endpoint = `http://localhost:5000/api/assignments/${task.id}/propose`;
                else if (mode === 'automatique') endpoint = `http://localhost:5000/api/assignments/${task.id}/propose-ai`;

                if (endpoint) {
                    const res = await fetch(endpoint, { headers });
                    const data = await res.json();
                    if (data.success) {
                        setCandidates(data.data);
                        setSystemJustification(data.systemJustification);
                    }
                }
            } catch (error) {
                console.error("Error fetching proposals:", error);
            }

            try {
                const res = await fetch(`http://localhost:5000/api/users`, { headers });
                const data = await res.json();
                if (data.success) {
                    setAllUsers(data.data); // Removed strict 'user' filter to allow assigning to anyone
                }
            } catch (error) {
                console.error("Error fetching all users:", error);
            }
        };

        fetchData();
    }, [task.id, mode]);

    const handleSelectUser = (id: string) => {
        if (selectedUserIds.includes(id)) {
            setSelectedUserIds(selectedUserIds.filter(uid => uid !== id));
        } else {
            if (selectedUserIds.length < (task.places || 1)) {
                setSelectedUserIds([...selectedUserIds, id]);
            } else {
                alert(`Nombre de places limité à ${task.places}`);
            }
        }
    };

    const handleSubmit = async () => {
        if (selectedUserIds.length === 0) return;
        if (!justification) {
            alert("Une justification est obligatoire pour valider l'affectation.");
            return;
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers: Record<string, string> = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const res = await fetch(`http://localhost:5000/api/assignments/${task.id}/assign`, {
                method: 'PUT',
                headers,
                body: JSON.stringify({
                    userIds: selectedUserIds,
                    justification,
                    mode
                })
            });
            const data = await res.json();
            if (res.ok) {
                // Modified: removed alert to support "alert sans ok" (toast handled by parent)
                onAssign();
                onClose();
            } else {
                alert(data.message || 'Erreur lors de l\'affectation.');
            }
        } catch (err) {
            console.error(err);
            alert('Erreur serveur.');
        } finally {
            setLoading(false);
        }
    };

    const filteredUsers = allUsers.filter(u =>
        u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.grade && u.grade.toLowerCase().includes(searchTerm.toLowerCase()))
    );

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
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '700px',
                overflowY: 'auto',
                boxShadow: 'var(--shadow-xl)',
                border: '1px solid var(--border-light)',
                animation: 'authFadeIn 0.3s ease'
            }}>
                <h3 style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginTop: 0, color: 'var(--text-primary)', fontWeight: '800' }}>
                    <i className="fas fa-user-plus" style={{ marginRight: '10px', color: 'var(--primary-color)' }}></i>
                    Affectation : {task.taskName}
                </h3>

                <div style={{ display: 'flex', marginBottom: '1.5rem', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--primary-color)', width: '100%' }}>
                    <button
                        onClick={() => setMode('automatique')}
                        style={{
                            flex: 1, padding: '12px 10px', border: 'none', cursor: 'pointer',
                            backgroundColor: mode === 'automatique' ? 'var(--primary-color)' : 'transparent',
                            color: mode === 'automatique' ? 'white' : 'var(--primary-color)',
                            transition: 'all 0.2s',
                            fontSize: '0.9rem',
                            fontWeight: '700',
                            outline: 'none'
                        }}
                    >
                        <i className="fas fa-robot" style={{ marginRight: '6px' }}></i> AI Proposal
                    </button>
                    <button
                        onClick={() => setMode('semi-auto')}
                        style={{
                            flex: 1, padding: '12px 10px', border: 'none', cursor: 'pointer',
                            backgroundColor: mode === 'semi-auto' ? 'var(--primary-color)' : 'transparent',
                            color: mode === 'semi-auto' ? 'white' : 'var(--primary-color)',
                            transition: 'all 0.2s',
                            borderLeft: '1px solid var(--primary-color)',
                            fontSize: '0.9rem',
                            fontWeight: '700',
                            outline: 'none'
                        }}
                    >
                        <i className="fas fa-project-diagram" style={{ marginRight: '6px' }}></i> Algorithmic
                    </button>
                    <button
                        onClick={() => setMode('manual')}
                        style={{
                            flex: 1, padding: '12px 10px', border: 'none', cursor: 'pointer',
                            backgroundColor: mode === 'manual' ? 'var(--primary-color)' : 'transparent',
                            color: mode === 'manual' ? 'white' : 'var(--primary-color)',
                            transition: 'all 0.2s',
                            borderLeft: '1px solid var(--primary-color)',
                            fontSize: '0.9rem',
                            fontWeight: '700',
                            outline: 'none'
                        }}
                    >
                        <i className="fas fa-mouse-pointer" style={{ marginRight: '6px' }}></i> Manuel
                    </button>
                </div>

                {mode !== 'manual' && systemJustification && (
                    <div style={{ backgroundColor: 'var(--bg-alt)', padding: '1.25rem', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--primary-color)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                        <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.5rem' }}>
                            <i className="fas fa-info-circle"></i> Rapport {mode === 'automatique' ? 'IA' : 'de l\'algorithme'} :
                        </strong>
                        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: '1.6' }}>{systemJustification}</p>
                    </div>
                )}

                {mode === 'manual' && (
                    <div className="auth-input-group" style={{ marginBottom: '1.5rem' }}>
                        <input
                            type="text"
                            placeholder="Rechercher un auditeur (nom, grade...)"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                )}

                <p style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    Sélectionner {task.places} auditeur(s) :
                </p>

                <div style={{ marginBottom: '1.5rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                    {(mode !== 'manual' ? candidates : filteredUsers).length === 0 ? (
                        <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Aucun auditeur trouvé.</p>
                    ) : (
                        (mode !== 'manual' ? candidates : filteredUsers).map(item => {
                            const u = mode !== 'manual' ? item.user : item;
                            const isSelected = selectedUserIds.includes(u._id);
                            return (
                                <div key={u._id} style={{
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-light)',
                                    backgroundColor: isSelected ? 'rgba(43, 138, 237, 0.1)' : 'transparent',
                                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', transition: 'all 0.2s'
                                }} onClick={() => handleSelectUser(u._id)} className="hover-bg">
                                    <div style={{ flex: 1 }}>
                                        <div style={{ color: 'var(--text-primary)', fontWeight: '700' }}>
                                            {u.username} <span style={{ color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.85rem' }}>{u.grade ? `(${u.grade})` : ''}</span>
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                            {mode !== 'manual' ? item.reason : u.specialites?.join(', ')}
                                        </div>
                                    </div>
                                    <div style={{
                                        width: '20px', height: '20px', border: '2px solid var(--primary-color)',
                                        borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        backgroundColor: isSelected ? 'var(--primary-color)' : 'transparent',
                                        transition: 'all 0.2s'
                                    }}>
                                        {isSelected && <i className="fas fa-check" style={{ color: 'white', fontSize: '10px' }}></i>}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: '700', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        Justification de validation (Obligatoire) :
                    </label>
                    <textarea
                        style={{ width: '100%', height: '80px', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', resize: 'none', transition: 'all 0.2s' }}
                        value={justification}
                        onChange={e => setJustification(e.target.value)}
                        placeholder="Ex: Validation de la proposition algorithmique..."
                        onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--border-light)'}
                    />
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
                    <button onClick={onClose} disabled={loading} className="btn-secondary" style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: '600' }}>
                        Annuler
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={selectedUserIds.length === 0 || !justification || loading}
                        className="btn-primary"
                        style={{
                            padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)',
                            opacity: (selectedUserIds.length > 0 && justification) ? 1 : 0.5,
                            fontWeight: '700'
                        }}
                    >
                        {loading ? 'Validation...' : `Valider (${selectedUserIds.length}/${task.places})`}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AssignmentModal;
