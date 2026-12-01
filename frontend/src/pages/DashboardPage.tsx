import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/AuthContext';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import './DashboardPage.css';

interface Stats {
    totalTasks: number;
    paidTasks: number;
    unpaidTasks: number;
    totalHours: number;
    statusStats: { _id: string; count: number }[];
    userStats: { username: string; count: number; paidCount?: number }[];
    equity: { variance: string; stdDev: string; message: string };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];
const PAID_COLORS = ['#10b981', '#ef4444']; // Green for paid, Red for unpaid

const DashboardPage: React.FC = () => {
    const [stats, setStats] = useState<Stats | null>(null);
    const [userTasks, setUserTasks] = useState<any[]>([]);
    const { user } = useAuth();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');

                if (user?.role === 'coordinateur' || user?.role === 'superAdmin') {
                    const res = await fetch('http://localhost:5000/api/stats', {
                        headers: token ? { Authorization: `Bearer ${token}` } : {}
                    });
                    const data = await res.json();
                    if (data.success) {
                        setStats(data.data);
                    }
                }

                if (user?.role === 'user') {
                    const tasksRes = await fetch('http://localhost:5000/api/tasks', {
                        headers: token ? { Authorization: `Bearer ${token}` } : {}
                    });
                    const tasksData = await tasksRes.json();
                    if (tasksData.success) {
                        const myTasks = tasksData.data.filter((t: any) =>
                            Array.isArray(t.assignedTo) && t.assignedTo.some((a: any) =>
                                typeof a === 'string' ? a === user.userId : a?._id === user.userId
                            )
                        );
                        setUserTasks(myTasks);
                    }
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [user]);

    if (user?.role === 'user') {
        const totalTasks = userTasks.length;
        const acceptedTasks = userTasks.filter(t => t.taskStatus === 'acceptée').length;
        const refusedTasks = userTasks.filter(t => t.taskStatus === 'refusée').length;
        const pendingTasks = userTasks.filter(t => t.taskStatus === 'distribuée').length;
        const completedTasks = userTasks.filter(t => t.taskStatus === 'terminée').length;
        const paidTasks = userTasks.filter(t => t.remuneration === true).length;

        let totalHours = 0;
        userTasks.forEach(t => {
            if (t.startDate && t.endDate) {
                const start = new Date(t.startDate);
                const end = new Date(t.endDate);
                start.setHours(0, 0, 0, 0);
                end.setHours(0, 0, 0, 0);
                const diffTime = Math.abs(end.getTime() - start.getTime());
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
                totalHours += diffDays * 8;
            }
        });

        // Prepare chart data for User
        const statusData = [
            { name: 'Acceptées', value: acceptedTasks },
            { name: 'Refusées', value: refusedTasks },
            { name: 'En attente', value: pendingTasks },
            { name: 'Terminées', value: completedTasks },
        ].filter(d => d.value > 0);

        return (
            <div className="dashboard-container">
                <div>
                    <h2 className="dashboard-title">Mon Tableau de Bord</h2>
                    <p className="dashboard-subtitle">Vue personnelle de vos tâches</p>
                </div>

                <div className="stats-grid">
                    <div className="stat-card">
                        <span className="stat-label">Total Tâches</span>
                        <p className="stat-value primary">{totalTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">Acceptées</span>
                        <p className="stat-value success">{acceptedTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">En Attente</span>
                        <p className="stat-value warning">{pendingTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">Refusées</span>
                        <p className="stat-value danger">{refusedTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">Terminées</span>
                        <p className="stat-value">{completedTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">Rémunérées</span>
                        <p className="stat-value success">{paidTasks}</p>
                    </div>
                    <div className="stat-card">
                        <span className="stat-label">Volume Horaire</span>
                        <p className="stat-value primary">{Math.round(totalHours)}h</p>
                    </div>
                </div>

                <div className="charts-section">
                    <h3>Répartition de mes Tâches</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }: { name?: string; percent?: number }) => `${name || ''} ${((percent || 0) * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        );
    }

    if (!stats) return <div style={{ padding: '20px' }}>Chargement des statistiques...</div>;

    // Prepare chart data for Admin
    const statusData = stats.statusStats.map(s => ({ name: s._id || 'Inconnu', value: s.count }));
    const auditorData = stats.userStats.map(u => ({ name: u.username, tâches: u.count, rémunérées: u.paidCount || 0 }));
    const remunerationData = [
        { name: 'Rémunérées', value: stats.paidTasks },
        { name: 'Non rémunérées', value: stats.unpaidTasks }
    ];

    return (
        <div className="dashboard-container">
            <div>
                <h2 className="dashboard-title">Tableau de Bord Global</h2>
                <p className="dashboard-subtitle">Vue d'ensemble de toutes les tâches</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <span className="stat-label">Total Tâches</span>
                    <p className="stat-value primary">{stats.totalTasks}</p>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Volume Horaire</span>
                    <p className="stat-value primary">{stats.totalHours}h</p>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Tâches Rémunérées</span>
                    <p className="stat-value success">{stats.paidTasks}</p>
                    <small>Non rémunérées: {stats.unpaidTasks}</small>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Équité</span>
                    <p className="stat-value" style={{ fontSize: '1.2rem', color: stats.equity?.message?.includes('Équitable') ? 'var(--success-color)' : 'var(--danger-color)' }}>
                        {stats.equity?.message || "N/A"}
                    </p>
                    <small>Écart-type: {stats.equity?.stdDev || 0}</small>
                </div>
            </div>

            <div className="charts-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
                <div className="card" style={{ padding: '1rem', background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginBottom: '1rem', textAlign: 'center' }}>Répartition par Statut</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }: { name?: string; percent?: number }) => `${name || ''} ${((percent || 0) * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card" style={{ padding: '1rem', background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginBottom: '1rem', textAlign: 'center' }}>Tâches par Auditeur</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <BarChart data={auditorData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="tâches" fill="#8884d8" name="Total Tâches" />
                                <Bar dataKey="rémunérées" fill="#82ca9d" name="Rémunérées" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card" style={{ padding: '1rem', background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginBottom: '1rem', textAlign: 'center' }}>Rémunération</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={remunerationData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {remunerationData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PAID_COLORS[index % PAID_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="details-grid" style={{ marginTop: '2rem' }}>
                <div className="details-section">
                    <h3>Détails par Auditeur</h3>
                    <table>
                        <thead>
                            <tr>
                                <th>Auditeur</th>
                                <th>Total Tâches</th>
                                <th>Rémunérées</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.userStats.map((u, i) => (
                                <tr key={i}>
                                    <td>{u.username}</td>
                                    <td>{u.count}</td>
                                    <td>{u.paidCount || 0}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
