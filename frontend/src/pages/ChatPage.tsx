import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../services/AuthContext';

interface Message {
    _id: string;
    sender: {
        _id: string;
        username: string;
        role: string;
    };
    content: string;
    createdAt: string;
}

const ChatPage: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const { user, token } = useAuth();
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        fetchMessages();
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchMessages = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/messages', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setMessages(data.data);
            }
        } catch (err) {
            console.error('Erreur lors du chargement des messages:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!newMessage.trim()) return;

        try {
            const res = await fetch('http://localhost:5000/api/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ content: newMessage })
            });

            const data = await res.json();
            if (data.success) {
                setMessages([...messages, data.data]);
                setNewMessage('');
            }
        } catch (err) {
            console.error('Erreur lors de l\'envoi du message:', err);
        }
    };

    const handleDeleteMessage = async (messageId: string) => {
        if (!window.confirm('Voulez-vous vraiment supprimer ce message ?')) return;

        try {
            const res = await fetch(`http://localhost:5000/api/messages/${messageId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await res.json();
            if (data.success) {
                setMessages(messages.filter(m => m._id !== messageId));
            }
        } catch (err) {
            console.error('Erreur lors de la suppression:', err);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const today = new Date();
        const isToday = date.toDateString() === today.toDateString();

        if (isToday) {
            return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-primary)' }}>
            <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--primary-color)' }}></i>
            <p style={{ fontWeight: '600' }}>Chargement du chat...</p>
        </div>;
    }

    return (
        <div style={{
            padding: '1rem 2%',
            display: 'flex',
            flexDirection: 'column',
            flex: 1, // Fill available space in main
            gap: '1rem',
            maxWidth: '100%',
            width: '100%',
            margin: '0',
            position: 'relative',
            maxHeight: 'calc(100vh - 160px)', // Precise constraint to avoid pushing footer
            minHeight: '400px'
        }}>
            <div style={{ animation: 'authFadeIn 0.4s ease', paddingLeft: '1rem' }}>
                <h2 className="dashboard-title" style={{ margin: 0, fontSize: '1.8rem', fontWeight: '800' }}>
                    <i className="fas fa-comments-alt" style={{ marginRight: '12px', color: 'var(--primary-color)' }}></i>
                    Chat Interne
                </h2>
                <p className="dashboard-subtitle" style={{ margin: '0.25rem 0 0 0', fontSize: '0.95rem' }}>Espace de discussion sécurisé pour l'équipe Taskme</p>
            </div>

            {/* Zone des messages */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-lg)',
                padding: '2rem 5%',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
                boxShadow: 'var(--shadow-md)',
                animation: 'authFadeIn 0.5s ease',
                position: 'relative',
                minHeight: '200px'
            }}>
                {messages.length === 0 ? (
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        textAlign: 'center',
                        color: 'var(--text-muted)'
                    }}>
                        <i className="fas fa-paper-plane" style={{ fontSize: '4rem', marginBottom: '1.5rem', opacity: 0.1, color: 'var(--primary-color)' }}></i>
                        <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>Commencez la conversation !</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isOwnMessage = msg.sender?._id === user?.userId;
                        return (
                            <div
                                key={msg._id}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
                                    animation: 'authFadeIn 0.3s ease'
                                }}
                            >
                                <div style={{
                                    maxWidth: '75%',
                                    background: isOwnMessage ? 'var(--primary-color)' : 'var(--bg-alt)',
                                    color: isOwnMessage ? 'white' : 'var(--text-primary)',
                                    padding: '1rem 1.5rem',
                                    borderRadius: isOwnMessage ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                                    border: isOwnMessage ? 'none' : '1px solid var(--border-light)',
                                    boxShadow: isOwnMessage ? 'rgba(43, 138, 237, 0.25) 0px 8px 24px' : 'var(--shadow-sm)',
                                    position: 'relative',
                                    transition: 'transform 0.2s ease'
                                }}
                                    className="chat-bubble"
                                >
                                    {!isOwnMessage && (
                                        <div style={{
                                            fontWeight: '800',
                                            fontSize: '0.75rem',
                                            marginBottom: '0.5rem',
                                            color: 'var(--accent-color)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px'
                                        }}>
                                            <i className="fas fa-user-circle"></i>
                                            {msg.sender?.username || 'Utilisateur'}
                                            {msg.sender?.role && (
                                                <span style={{
                                                    background: 'rgba(43, 138, 237, 0.1)',
                                                    padding: '2px 8px',
                                                    borderRadius: '10px',
                                                    fontSize: '0.65rem',
                                                    color: 'var(--primary-color)'
                                                }}>
                                                    {msg.sender?.role}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    <div style={{
                                        marginBottom: '0.75rem',
                                        lineHeight: '1.6',
                                        fontSize: '0.95rem',
                                        wordBreak: 'break-word',
                                        fontWeight: '500'
                                    }}>
                                        {msg.content}
                                    </div>
                                    <div style={{
                                        fontSize: '0.7rem',
                                        opacity: isOwnMessage ? 0.85 : 0.6,
                                        display: 'flex',
                                        justifyContent: 'flex-end',
                                        alignItems: 'center',
                                        gap: '12px',
                                        fontWeight: '600'
                                    }}>
                                        <span>
                                            <i className="far fa-clock" style={{ marginRight: '4px' }}></i>
                                            {formatDate(msg.createdAt)}
                                        </span>
                                        {isOwnMessage && (
                                            <button
                                                onClick={() => handleDeleteMessage(msg._id)}
                                                style={{
                                                    padding: '4px',
                                                    background: 'rgba(255,255,255,0.2)',
                                                    border: 'none',
                                                    borderRadius: '4px',
                                                    color: 'white',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease',
                                                    display: 'flex',
                                                    alignItems: 'center'
                                                }}
                                                title="Supprimer"
                                                className="msg-delete-btn"
                                            >
                                                <i className="fas fa-trash" style={{ fontSize: '0.75rem' }}></i>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Formulaire d'envoi modernisé */}
            <form
                onSubmit={handleSendMessage}
                style={{
                    display: 'flex',
                    gap: '1.25rem',
                    padding: '1rem 1.5rem',
                    background: 'var(--bg-main)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-light)',
                    boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)',
                    animation: 'authFadeIn 0.6s ease',
                    alignItems: 'center',
                    marginBottom: '0.5rem',
                    width: '100%'
                }}
            >
                <div style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    background: 'var(--bg-secondary)',
                    borderRadius: '14px',
                    padding: '0.5rem 1.25rem',
                    border: '2px solid transparent',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }} className="chat-input-wrapper">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Tapez votre message ici..."
                        style={{
                            flex: 1,
                            border: 'none',
                            background: 'transparent',
                            padding: '0.6rem 0',
                            fontSize: '1rem',
                            color: 'var(--text-primary)',
                            outline: 'none',
                            fontWeight: '500'
                        }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="btn-primary"
                    style={{
                        height: '50px',
                        width: '50px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                        boxShadow: 'rgba(43, 138, 237, 0.4) 0px 8px 20px',
                        opacity: !newMessage.trim() ? 0.6 : 1,
                        transition: 'all 0.3s ease',
                        padding: 0
                    }}
                    title="Envoyer"
                >
                    <i className="fas fa-paper-plane" style={{ transform: 'translateX(-1px)' }}></i>
                </button>
            </form>

            <style>{`
                .chat-bubble:hover {
                    transform: translateY(-2px);
                }
                .msg-delete-btn:hover {
                    background: var(--danger-color) !important;
                    transform: scale(1.1);
                }
                .chat-input-wrapper:focus-within {
                    border-color: var(--primary-color) !important;
                    background: var(--bg-main) !important;
                    box-shadow: 0 0 0 4px rgba(43, 138, 237, 0.1);
                }
                ::-webkit-scrollbar {
                    width: 6px;
                }
                ::-webkit-scrollbar-track {
                    background: transparent;
                }
                ::-webkit-scrollbar-thumb {
                    background: var(--border-light);
                    border-radius: 10px;
                }
            `}</style>
        </div>
    );
};

export default ChatPage;
