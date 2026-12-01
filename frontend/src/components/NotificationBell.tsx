import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/AuthContext';
import { useNavigate } from 'react-router-dom';
import { notificationService, Notification } from '../services/NotificationService';

const NotificationBell: React.FC = () => {
    const { user, token } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    useEffect(() => {
        if (!user || !token) return;

        // Connect Socket
        notificationService.connect(user.userId);

        // Load initial
        notificationService.getNotifications(token)
            .then((data: any) => {
                if (data.success) {
                    setNotifications(data.data);
                    setUnreadCount(data.data.filter((n: Notification) => !n.read).length);
                }
            })
            .catch(err => {
                console.error("Erreur lors du chargement des notifications:", err);
            });

        // Listen for new
        const removeListener = notificationService.onNotification((notif: Notification) => {
            setNotifications(prev => [notif, ...prev]);
            setUnreadCount(prev => prev + 1);
            // Show toast notification
            displayToast(notif.message);
            // Optional: Play sound (uncomment if you have a sound file)
            // const audio = new Audio('/notification.mp3');
            // audio.play().catch(e => console.log('Could not play sound'));
        });

        return () => {
            notificationService.disconnect();
            removeListener();
        };
    }, [user, token]);

    const displayToast = (message: string) => {
        setToastMessage(message);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 4000);
    };

    const handleToggle = () => {
        setIsOpen(!isOpen);
    };

    const handleMarkRead = async (id: string) => {
        if (!token) return;
        await notificationService.markRead(id, token);
        setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    const handleMarkAllRead = async () => {
        if (!token) return;
        await notificationService.markAllRead(token);
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
    };

    const handleNotificationClick = (notification: Notification) => {
        // Mark as read when clicked
        if (!notification.read) {
            handleMarkRead(notification._id);
        }
        // Navigate to link if available
        if (notification.link) {
            setIsOpen(false);
            navigate(notification.link);
        }
    };

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'assignment': return <i className="fas fa-clipboard-list" style={{ color: 'var(--primary-color)' }}></i>;
            case 'delegation': return <i className="fas fa-exchange-alt" style={{ color: 'var(--info-color)' }}></i>;
            case 'modification': return <i className="fas fa-edit" style={{ color: 'var(--warning-color)' }}></i>;
            case 'response': return <i className="fas fa-check-circle" style={{ color: 'var(--success-color)' }}></i>;
            case 'alert': return <i className="fas fa-exclamation-triangle" style={{ color: 'var(--danger-color)' }}></i>;
            default: return <i className="fas fa-info-circle" style={{ color: 'var(--text-muted)' }}></i>;
        }
    };

    return (
        <>
            <div style={{ position: 'relative', display: 'inline-block' }}>
                <button
                    onClick={handleToggle}
                    className="header-action-btn"
                    title="Notifications"
                >
                    <i className="fas fa-bell"></i>
                    {unreadCount > 0 && (
                        <span style={{
                            position: 'absolute',
                            top: '-5px',
                            right: '-5px',
                            backgroundColor: 'var(--danger-color)',
                            color: 'white',
                            borderRadius: '50%',
                            width: '18px',
                            height: '18px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '10px',
                            fontWeight: '800',
                            border: '2px solid var(--header-bg)',
                            boxShadow: 'var(--shadow-sm)'
                        }}>
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </button>

                {isOpen && (
                    <div style={{
                        position: 'absolute',
                        right: 0,
                        top: '50px',
                        width: '380px',
                        backgroundColor: 'var(--bg-main)',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow-xl)',
                        zIndex: 1100,
                        maxHeight: '500px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        animation: 'authFadeIn 0.3s ease'
                    }}>
                        <div style={{
                            padding: '1.25rem',
                            borderBottom: '1px solid var(--border-light)',
                            backgroundColor: 'var(--bg-alt)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <span style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '1rem' }}>
                                Notifications {unreadCount > 0 && <span style={{ color: 'var(--primary-color)', marginLeft: '5px' }}>({unreadCount})</span>}
                            </span>
                            {notifications.length > 0 && unreadCount > 0 && (
                                <button
                                    onClick={handleMarkAllRead}
                                    className="btn-primary"
                                    style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                                >
                                    Tout marquer lu
                                </button>
                            )}
                        </div>
                        <div style={{ overflowY: 'auto', maxHeight: '440px' }}>
                            {notifications.length === 0 ? (
                                <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    <i className="fas fa-bell-slash" style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.2 }}></i>
                                    <p>Aucune notification pour le moment.</p>
                                </div>
                            ) : (
                                notifications.map(n => (
                                    <div
                                        key={n._id}
                                        onClick={() => handleNotificationClick(n)}
                                        style={{
                                            padding: '1rem 1.25rem',
                                            borderBottom: '1px solid var(--border-light)',
                                            backgroundColor: n.read ? 'transparent' : 'rgba(43, 138, 237, 0.05)',
                                            cursor: n.link ? 'pointer' : 'default',
                                            transition: 'all 0.2s ease',
                                        }}
                                        className="notification-item"
                                    >
                                        <div style={{ display: 'flex', alignItems: 'start', gap: '1rem' }}>
                                            <div style={{
                                                fontSize: '1.25rem',
                                                paddingTop: '0.2rem',
                                                minWidth: '24px'
                                            }}>
                                                {getNotificationIcon(n.type)}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <p style={{
                                                    margin: '0 0 0.5rem 0',
                                                    color: 'var(--text-primary)',
                                                    fontWeight: n.read ? '500' : '700',
                                                    lineHeight: '1.5',
                                                    fontSize: '0.9rem'
                                                }}>
                                                    {n.message}
                                                </p>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                                                        <i className="far fa-clock" style={{ marginRight: '4px' }}></i>
                                                        {new Date(n.createdAt).toLocaleString('fr-FR', {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </span>
                                                    {!n.read && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleMarkRead(n._id);
                                                            }}
                                                            style={{
                                                                fontSize: '0.7rem',
                                                                cursor: 'pointer',
                                                                color: 'var(--primary-color)',
                                                                border: '1px solid rgba(43, 138, 237, 0.2)',
                                                                background: 'rgba(43, 138, 237, 0.1)',
                                                                padding: '0.2rem 0.6rem',
                                                                borderRadius: '4px',
                                                                fontWeight: '700'
                                                            }}
                                                        >
                                                            Marquer lu
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Toast Notification */}
            {showToast && (
                <div style={{
                    position: 'fixed',
                    top: '85px',
                    right: '25px',
                    backgroundColor: 'var(--bg-main)',
                    color: 'var(--text-primary)',
                    padding: '1rem 1.5rem',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-xl)',
                    zIndex: 2000,
                    maxWidth: '380px',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    animation: 'slideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                    fontSize: '0.9rem',
                    fontWeight: '600'
                }}>
                    <i className="fas fa-bell" style={{ color: 'var(--accent-color)', fontSize: '1.1rem' }}></i>
                    <span>{toastMessage}</span>
                </div>
            )}

            <style>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .notification-item:hover {
                    background-color: var(--bg-secondary) !important;
                }
            `}</style>
        </>
    );
};

export default NotificationBell;
