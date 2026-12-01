import React, { useState } from 'react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (reason: string) => void;
    isLoading?: boolean;
}

const RefusalModal: React.FC<Props> = ({ isOpen, onClose, onSubmit, isLoading = false }) => {
    const [reason, setReason] = useState('');

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (!reason.trim()) {
            alert("Le motif est obligatoire.");
            return;
        }
        onSubmit(reason);
        // Do not clear reason here immediately in case of failure? 
        // Or clear it? Let's keep it.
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
                    <i className="fas fa-times-circle" style={{ marginRight: '10px', color: 'var(--danger-color)' }}></i>
                    Motif du refus
                </h3>
                <p style={{ margin: '1.5rem 0 1rem 0', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '0.9rem' }}>Veuillez indiquer la raison du refus :</p>
                <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', resize: 'none', marginBottom: '1.5rem' }}
                    placeholder="Ex: Indisponibilité, Conflit d'horaire..."
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
                    <button onClick={onClose} className="btn-secondary" style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)' }} disabled={isLoading}>Annuler</button>
                    <button
                        onClick={handleSubmit}
                        className="btn-danger"
                        disabled={isLoading}
                        style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: '700', opacity: isLoading ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        {isLoading && <i className="fas fa-spinner fa-spin"></i>}
                        {isLoading ? 'Envoi...' : 'Confirmer le refus'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RefusalModal;
