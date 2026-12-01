import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import './HistoryPage.css';

interface HistoryEvent {
    _id: string;
    action: string;
    details: string;
    timestamp: string;
    task?: {
        _id: string;
        taskName: string;
    };
    user?: {
        username: string;
        role: string;
    };
}

const HistoryPage: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [history, setHistory] = useState<HistoryEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'global' | 'personal'>('personal');

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [filterAction, setFilterAction] = useState('all');
    const [dateStart, setDateStart] = useState('');
    const [dateEnd, setDateEnd] = useState('');

    useEffect(() => {
        if (user && user.role === 'user') {
            setViewMode('personal');
        }
    }, [user]);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                const endpoint = viewMode === 'global' ? 'http://localhost:5000/api/history' : 'http://localhost:5000/api/history/me';

                const res = await fetch(endpoint, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                const data = await res.json();
                if (data.success) {
                    setHistory(data.data);
                }
            } catch (err) {
                console.error("Error fetching history:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [viewMode, user]);

    // Filtering Logic
    const filteredHistory = history.filter(event => {
        const matchesSearch =
            (event.task?.taskName?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
            (event.details?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
            (event.user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) || false);

        const matchesAction = filterAction === 'all' || event.action === filterAction;

        const eventDate = new Date(event.timestamp);
        const start = dateStart ? new Date(dateStart) : null;
        const end = dateEnd ? new Date(dateEnd) : null;
        if (end) end.setHours(23, 59, 59); // Include entire end day

        const matchesDate =
            (!start || eventDate >= start) &&
            (!end || eventDate <= end);

        return matchesSearch && matchesAction && matchesDate;
    });

    const getActionColor = (action: string) => {
        switch (action) {
            case 'assignment_manual': return '#3b82f6'; // Blue
            case 'assignment_auto': return '#8b5cf6'; // Violet
            case 'response_accepted':
            case 'delegation_accepted': return '#22c55e'; // Green
            case 'response_refused':
            case 'delegation_refused': return '#ef4444'; // Red
            case 'delegation_request': return '#f59e0b'; // Amber
            default: return '#94a3b8'; // Grey
        }
    };

    const getActionIcon = (action: string) => {
        switch (action) {
            case 'assignment_manual': return 'fa-clipboard-list';
            case 'response_accepted': return 'fa-check-circle';
            case 'response_refused': return 'fa-times-circle';
            case 'delegation_request': return 'fa-exchange-alt';
            case 'delegation_accepted': return 'fa-handshake';
            default: return 'fa-history';
        }
    };

    const formatActionLabel = (action: string) => {
        switch (action) {
            case 'assignment_manual': return 'Affectation Manuelle';
            case 'response_accepted': return 'Tâche Acceptée';
            case 'response_refused': return 'Tâche Refusée';
            case 'delegation_request': return 'Demande de Délégation';
            case 'delegation_accepted': return 'Délégation Acceptée';
            case 'delegation_refused': return 'Délégation Refusée';
            default: return action;
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h2 style={{ marginBottom: '0.5rem' }}>Historique des Activités</h2>
                    <p style={{ color: '#64748b' }}>Suivez toutes les actions et événements du système</p>
                </div>
                {user && (user.role === 'coordinateur' || user.role === 'superAdmin') && (
                    <div className="view-toggle">
                        <button
                            className={viewMode === 'personal' ? 'active' : ''}
                            onClick={() => setViewMode('personal')}
                        >
                            Personnel
                        </button>
                        <button
                            className={viewMode === 'global' ? 'active' : ''}
                            onClick={() => setViewMode('global')}
                        >
                            Global
                        </button>
                    </div>
                )}
            </div>

            {/* Filters */}
            <div className="filters-section">
                <div className="search-box">
                    <i className="fas fa-search"></i>
                    <input
                        type="text"
                        placeholder="Rechercher une tâche, un utilisateur..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="filter-group">
                    <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)}>
                        <option value="all">Toutes les actions</option>
                        <option value="assignment_manual">Affectations</option>
                        <option value="response_accepted">Acceptations</option>
                        <option value="response_refused">Refus</option>
                        <option value="delegation_request">Délégations</option>
                    </select>
                </div>
                <div className="filter-group">
                    <input
                        type="date"
                        value={dateStart}
                        onChange={(e) => setDateStart(e.target.value)}
                        placeholder="Du"
                    />
                    <span style={{ color: '#94a3b8' }}>à</span>
                    <input
                        type="date"
                        value={dateEnd}
                        onChange={(e) => setDateEnd(e.target.value)}
                    />
                </div>
            </div>

            {/* Timeline */}
            <div className="timeline-container">
                {loading ? (
                    <p style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Chargement de l'historique...</p>
                ) : filteredHistory.length > 0 ? (
                    filteredHistory.map(event => (
                        <div key={event._id} className="timeline-item">
                            <div className="timeline-dot" style={{ background: getActionColor(event.action) }}></div>
                            <div className="timeline-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <span style={{
                                        color: getActionColor(event.action),
                                        fontWeight: '700',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.4rem'
                                    }}>
                                        <i className={`fas ${getActionIcon(event.action)}`}></i>
                                        {formatActionLabel(event.action)}
                                    </span>
                                    {event.task && (
                                        <span
                                            onClick={() => navigate(`/tasks/${event.task?._id}`)}
                                            style={{
                                                background: '#f8fafc', padding: '2px 8px', borderRadius: '4px',
                                                border: '1px solid #e2e8f0', fontSize: '0.85rem', cursor: 'pointer',
                                                color: '#3b82f6', transition: 'all 0.2s', marginLeft: '0.5rem'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = '#f8fafc'}
                                        >
                                            <i className="fas fa-tasks" style={{ marginRight: 4, color: '#3b82f6' }}></i>
                                            {event.task.taskName}
                                        </span>
                                    )}
                                </div>
                                <span className="timeline-meta">
                                    <i className="far fa-clock"></i>
                                    {new Date(event.timestamp).toLocaleString('fr-FR', {
                                        day: '2-digit', month: 'short', year: 'numeric',
                                        hour: '2-digit', minute: '2-digit'
                                    })}
                                </span>
                            </div>

                            <div className="timeline-content">
                                <p style={{ fontSize: '0.95rem', margin: 0, lineHeight: 1.5 }}>
                                    {event.details}
                                </p>
                                {viewMode === 'global' && event.user && (
                                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span className="user-tag">
                                            <i className="fas fa-user-circle" style={{ marginRight: 4 }}></i>
                                            {event.user.username}
                                        </span>
                                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>({event.user.role})</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div style={{ textAlign: 'center', padding: '3rem', background: '#f8fafc', borderRadius: '8px' }}>
                        <i className="fas fa-search" style={{ fontSize: '2rem', color: '#cbd5e1', marginBottom: '1rem' }}></i>
                        <p style={{ color: '#64748b' }}>Aucun événement trouvé pour ces critères.</p>
                        <button
                            onClick={() => { setSearchTerm(''); setFilterAction('all'); setDateStart(''); setDateEnd('') }}
                            style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', marginTop: '0.5rem', textDecoration: 'underline' }}
                        >
                            Réinitialiser les filtres
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HistoryPage;
