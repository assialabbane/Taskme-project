import React from "react";
import { Task } from "./types"; // ./types.ts dans le même dossier

interface TaskTableProps {
  tasks: Task[];
  onDelete: (task: Task) => void;
  onEdit: (task: Task) => void;
  userRole: string;
  currentUserId?: string;
  onRespond?: (task: Task, status: string) => void;
  onAssignVehicle?: (task: Task) => void;
  onDelegate?: (task: Task) => void;
  onAssign?: (task: Task) => void;
  onComment?: (task: Task) => void;
  onDelegateResponse?: (task: Task, status: string) => void;
  onDownloadPDF?: (taskId: string, taskName: string) => void;
  highlightedTaskId?: string;
}

const TaskTable: React.FC<TaskTableProps> = ({ tasks, onDelete, onEdit, userRole, currentUserId, onRespond, onAssignVehicle, onDelegate, onDelegateResponse, onAssign, onComment, onDownloadPDF, highlightedTaskId }) => {
  // Suppression déléguée au parent (TaskPage) qui gère déjà la confirmation et l'API

  React.useEffect(() => {
    if (highlightedTaskId) {
      const element = document.getElementById(`task-${highlightedTaskId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('highlight-task');
        setTimeout(() => element.classList.remove('highlight-task'), 3000);
      }
    }
  }, [highlightedTaskId, tasks]);


  return (
    <section className="table-container" aria-labelledby="tasks-list">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '0 1rem' }}>
        <h3 id="tasks-list" style={{ margin: 0, color: 'var(--text-primary)', fontWeight: '800', fontSize: '1.5rem' }}>Liste des Missions</h3>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <i className="fas fa-tasks" style={{ marginRight: '8px' }}></i>
          {tasks.length} missions enregistrées
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Mission</th>
            <th>Type</th>
            <th>Période & Lieu</th>
            <th>Ciblage</th>
            <th style={{ textAlign: 'center' }}>Auto.</th>
            <th style={{ textAlign: 'center' }}>Places</th>
            <th>Intervenants</th>
            <th>Statut</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody id="taskTableBody">
          {tasks.map((task, index) => (
            <tr
              key={task.id || index}
              id={`task-${task.id}`}
              style={highlightedTaskId === task.id ? { backgroundColor: 'rgba(255, 235, 59, 0.2)', transition: 'background-color 0.5s' } : {}}
            >
              <td>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{task.taskName}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.description}</span>
                </div>
              </td>
              <td>
                <span style={{ fontSize: '0.8rem', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-light)' }}>
                  {task.type}
                </span>
              </td>
              <td>
                <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <i className="far fa-calendar-alt" style={{ fontSize: '0.75rem', opacity: 0.6 }}></i>
                    {new Date(task.startDate).toLocaleDateString()} - {new Date(task.endDate).toLocaleDateString()}
                  </div>
                  <div style={{ color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: '600', marginTop: '4px' }}>
                    <i className="fas fa-map-marker-alt" style={{ marginRight: '4px' }}></i>
                    {task.direction}
                  </div>
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {task.specialites?.map(s => (
                      <span key={s} style={{ fontSize: '0.65rem', padding: '1px 6px', background: 'var(--bg-main)', borderRadius: '10px', border: '1px solid var(--border-light)' }}>{s}</span>
                    ))}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    Grades: {task.grades?.join(', ')}
                  </div>
                </div>
              </td>
              <td style={{ textAlign: 'center' }}>
                {task.vehicle ? (
                  <i className="fas fa-car" style={{ color: task.assignedVehicle ? 'var(--success-color)' : 'var(--warning-color)' }} title={task.assignedVehicle ? "Véhicule assigné" : "Véhicule requis"}></i>
                ) : (
                  <span style={{ opacity: 0.2 }}>-</span>
                )}
              </td>
              <td style={{ textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '2px 8px', background: 'var(--bg-secondary)', borderRadius: '12px', fontSize: '0.8rem' }}>
                  <i className="fas fa-users" style={{ fontSize: '0.7rem' }}></i>
                  <span style={{ fontWeight: '700' }}>{task.assignedTo?.length || 0}</span>
                  <span style={{ opacity: 0.5 }}>/</span>
                  <span>{task.places || 1}</span>
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {task.assignedTo && task.assignedTo.length > 0 ? (
                    task.assignedTo.map((u: any, i: number) => (
                      <span key={i} style={{
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        color: 'var(--text-primary)',
                        background: 'rgba(43, 138, 237, 0.1)',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        border: '1px solid rgba(43, 138, 237, 0.2)'
                      }}>
                        {typeof u === 'string' ? u : u.username}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Non assignée</span>
                  )}
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span className={`status-badge status-${task.taskStatus.replace(' ', '-')}`} style={{ fontSize: '0.65rem' }}>
                    {task.taskStatus.toUpperCase()}
                  </span>
                  {task.mode && (
                    <span style={{
                      fontSize: '0.6rem',
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      fontWeight: 'bold',
                      opacity: 0.7
                    }}>
                      {task.mode}
                    </span>
                  )}
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  {userRole !== 'user' && (
                    <>
                      <button onClick={() => onEdit(task)} className="action-btn btn-edit" title="Éditer">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button onClick={() => onDelete(task)} className="action-btn btn-delete" title="Supprimer">
                        <i className="fas fa-trash"></i>
                      </button>
                      {(!task.assignedTo || (Array.isArray(task.assignedTo) && task.assignedTo.length < (task.places || 1))) && (
                        <button onClick={() => onAssign && onAssign(task)} className="action-btn btn-assign" title="Affecter">
                          <i className="fas fa-user-plus"></i>
                        </button>
                      )}
                      {task.vehicle && (
                        <button
                          onClick={() => onAssignVehicle && onAssignVehicle(task)}
                          className={`action-btn ${task.assignedVehicle ? 'btn-success' : 'btn-warning'}`}
                          title={task.assignedVehicle ? 'Modifier Véhicule' : 'Assigner Véhicule'}
                        >
                          <i className="fas fa-car-side"></i>
                        </button>
                      )}
                      {task.assignedTo && Array.isArray(task.assignedTo) && task.assignedTo.length > 0 && onDownloadPDF && (
                        <button onClick={() => onDownloadPDF(task.id!, task.taskName)} className="action-btn" style={{ background: '#f43f5e', color: 'white' }} title="Dossier PDF">
                          <i className="fas fa-file-pdf"></i>
                        </button>
                      )}
                    </>
                  )}

                  {currentUserId && task.taskStatus === 'distribuée' && Array.isArray(task.assignedTo) && task.assignedTo.some((u: any) => (typeof u === 'string' ? u === currentUserId : (u._id === currentUserId || u.id === currentUserId))) && (
                    <>
                      <button onClick={() => onRespond && onRespond(task, 'acceptée')} className="action-btn btn-success" title="Accepter">
                        <i className="fas fa-check"></i>
                      </button>
                      <button onClick={() => onRespond && onRespond(task, 'refusée')} className="action-btn btn-danger" title="Refuser">
                        <i className="fas fa-times"></i>
                      </button>
                      {onDelegate && (
                        <button onClick={() => onDelegate(task)} className="action-btn btn-primary" title="Déléguer">
                          <i className="fas fa-share"></i>
                        </button>
                      )}
                    </>
                  )}

                  {currentUserId && task.delegation?.status === 'pending' && (typeof task.delegation?.targetUser === 'string' ? task.delegation.targetUser === currentUserId : (task.delegation?.targetUser as any)?._id === currentUserId) && (
                    <>
                      <button onClick={() => onDelegateResponse && onDelegateResponse(task, 'accepted')} className="action-btn btn-success" title="Accepter Délégation">
                        <i className="fas fa-check-double"></i>
                      </button>
                      <button onClick={() => onDelegateResponse && onDelegateResponse(task, 'refused')} className="action-btn btn-danger" title="Refuser Délégation">
                        <i className="fas fa-user-times"></i>
                      </button>
                    </>
                  )}

                  <button onClick={() => onComment && onComment(task)} className="action-btn btn-chat" title="Commentaires">
                    <i className="fas fa-comments"></i>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default TaskTable;
