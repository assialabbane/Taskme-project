import React from 'react';
import { useNotification, Notification } from '../../context/NotificationContext';
import './Toast.css';

const Toast: React.FC<{ notification: Notification; onRemove: (id: number) => void }> = ({ notification, onRemove }) => {
    return (
        <div className={`toast ${notification.type}`} onClick={() => onRemove(notification.id)}>
            <i className={`fas ${notification.type === 'success' ? 'fa-check-circle' :
                    notification.type === 'error' ? 'fa-exclamation-circle' :
                        notification.type === 'warning' ? 'fa-exclamation-triangle' :
                            'fa-info-circle'
                }`}></i>
            <span>{notification.message}</span>
        </div>
    );
};

export const ToastContainer: React.FC = () => {
    const { notifications, removeNotification } = useNotification();

    return (
        <div className="toast-container">
            {notifications.map(n => (
                <Toast key={n.id} notification={n} onRemove={removeNotification} />
            ))}
        </div>
    );
};
