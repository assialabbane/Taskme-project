import React, { useEffect, useState } from "react";
import TaskTable from "./TaskPage/TaskTable";
import TaskForm from "./TaskPage/TaskForm";
import { Task } from "./TaskPage/types";
import { useAuth } from "../services/AuthContext";
import { useNotification } from "../context/NotificationContext";
import VehicleAssignmentModal from "../components/VehicleAssignmentModal";
import DelegateModal from "../components/DelegateModal";
import RefusalModal from "../components/RefusalModal";
import AssignmentModal from "../components/AssignmentModal";
import TaskComments from "../components/TaskComments";
import { useParams } from "react-router-dom";
const TaskPage: React.FC = () => {
  const { taskId } = useParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [assigningVehicleTask, setAssigningVehicleTask] = useState<Task | null>(null);
  const [delegatingTask, setDelegatingTask] = useState<Task | null>(null);
  const [refusingTask, setRefusingTask] = useState<Task | null>(null);
  const [assigningTask, setAssigningTask] = useState<Task | null>(null);
  const [commentingTask, setCommentingTask] = useState<Task | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { user } = useAuth(); // Récupérer le user du context
  const { notify } = useNotification();
  const token = localStorage.getItem("token");

  const fetchTasks = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/tasks", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const responseData = await res.json();
      const taskList = responseData.data || responseData || [];
      const mappedTasks: Task[] = Array.isArray(taskList) ? taskList.map((t: any) => ({
        ...t,
        id: t._id || t.id,
        proposals: t.proposals || [],
        assignedTo: t.assignedTo || [],
        taskStatus: t.taskStatus as any,
        systemJustification: t.systemJustification
      })) : [];
      setTasks(mappedTasks);
    } catch (err) {
      console.error(err);
      setTasks([]);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [token]);

  useEffect(() => {
    fetchTasks();
  }, [token]);

  // Removed auto-open edit form logic to just show the list with highlight
  // The highlighting is handled by passing search params or props if needed, but here we use the URL param directly in the render.

  // Soumission formulaire (ajout ou édition)
  const handleSubmit = async (task: Task) => {
    try {
      let res;
      const token = localStorage.getItem("token");
      if (editingTask) {
        // Édition → PUT
        res = await fetch(`http://localhost:5000/api/tasks/${task.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify(task),
        });
        if (res.ok) {
          const responseData = await res.json();
          const updatedTask = responseData.data || responseData;
          // Ensure ID formatting
          const formattedUpdatedTask = { ...updatedTask, id: updatedTask._id || updatedTask.id };
          setTasks(tasks.map(t => (t.id === formattedUpdatedTask.id ? formattedUpdatedTask : t)));
          setEditingTask(null);
          setIsFormOpen(false);
          notify.success("Tâche mise à jour avec succès !");
        } else {
          const data = await res.json();
          notify.error(data.message || "Erreur lors de la mise à jour");
        }
      } else {
        // Ajout → POST
        res = await fetch("http://localhost:5000/api/tasks", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify(task),
        });
        if (res.ok) {
          const responseData = await res.json();
          // Le backend renvoie { success: true, data: newTask }
          const newTask = responseData.data || responseData;
          // S'assurer que l'id est bien défini
          const formattedTask = { ...newTask, id: newTask._id || newTask.id };
          setTasks([...tasks, formattedTask]);
          setIsFormOpen(false);
          notify.success("Tâche ajoutée avec succès !");
        } else {
          const data = await res.json();
          notify.error(data.message || "Erreur lors de l'ajout");
        }
      }
    } catch (err) {
      console.error(err);
      notify.error("Erreur serveur");
    }
  };

  // Édition d'une tâche
  const handleEditClick = (task: Task) => {
    setIsFormOpen(true);
    setEditingTask(task);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Suppression d'une tâche
  const deleteTask = async (task: Task) => {
    if (!task.id) return;
    if (!window.confirm(`Supprimer la tâche "${task.taskName}" ?`)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/api/tasks/${task.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        setTasks(tasks.filter(t => t.id !== task.id));
        notify.success("Tâche supprimée avec succès !");
      } else {
        const data = await res.json();
        notify.error(data.message || "Erreur lors de la suppression");
      }
    } catch (err) {
      console.error(err);
      notify.error("Erreur serveur");
    }
  };

  const [isResponseLoading, setIsResponseLoading] = useState(false);

  // Répondre à une tâche (Accepter/Refuser)
  const handleResponse = async (task: Task, status: string, justification?: string) => {
    // If refusal and no justification (and not already in modal flow), trigger modal
    if (status === 'refusée' && !justification) {
      setRefusingTask(task);
      return;
    }

    setIsResponseLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/api/assignments/${task.id}/response`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status, justification })
      });
      if (res.ok) {
        // Update local state
        setTasks(tasks.map(t => (t.id === task.id ? { ...t, taskStatus: status as any } : t)));
        notify.success(`Tâche ${status} !`);
        if (status === 'refusée') setRefusingTask(null);
      } else {
        const data = await res.json();
        notify.error(data.message || "Erreur lors de la mise à jour");
      }
    } catch (err) {
      console.error(err);
      notify.error("Erreur serveur");
    } finally {
      setIsResponseLoading(false);
    }
  };

  return (
    <div className="section-container" style={{ padding: '2rem 5%' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h2 className="dashboard-title">Gestion des tâches</h2>
        <p className="dashboard-subtitle">Créez, assignez et suivez l'avancement des audits en temps réel</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
        {user?.role !== 'user' && (
          <div style={{ marginBottom: "2rem" }}>
            {/* Create Button */}
            {!isFormOpen && (
              <button
                onClick={() => {
                  setIsFormOpen(true);
                  setEditingTask(null);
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
                <i className="fas fa-plus-circle"></i> Créer une nouvelle mission d'audit
              </button>
            )}

            {/* Form Container */}
            {isFormOpen && (
              <div style={{
                padding: "2rem",
                borderRadius: "var(--radius-lg)",
                backgroundColor: "var(--bg-alt)",
                border: "1px solid var(--border-light)",
                boxShadow: "var(--shadow-sm)",
                animation: "fadeIn 0.3s ease-out"
              }}>
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
                  <i className={editingTask ? "fas fa-edit" : "fas fa-plus-circle"}></i>
                  {editingTask ? "Modifier la tâche" : "Créer une nouvelle mission d'audit"}
                </h3>
                <TaskForm
                  editingTask={editingTask}
                  setEditingTask={setEditingTask as (task: Task | null) => void}
                  onSubmit={handleSubmit as (task: Task) => void}
                  onCancel={() => {
                    setIsFormOpen(false);
                    setEditingTask(null);
                  }}
                />
              </div>
            )}
          </div>
        )}

        <TaskTable
          tasks={tasks}
          highlightedTaskId={taskId}
          onEdit={handleEditClick as (task: Task) => void}
          onDelete={deleteTask as (task: Task) => void}
          userRole={user?.role || 'user'}
          currentUserId={user?.userId}
          onRespond={(task, status) => handleResponse(task, status)}
          onAssignVehicle={(task: Task) => setAssigningVehicleTask(task)}
          onAssign={(task: Task) => setAssigningTask(task)}
          onDelegate={(task: Task) => setDelegatingTask(task)}
          onComment={(task: Task) => setCommentingTask(task)}
          onDelegateResponse={async (task: Task, status: string) => {
            // Handle delegate response
            try {
              const token = localStorage.getItem("token");
              const res = await fetch(`http://localhost:5000/api/assignments/${task.id}/delegate-response`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ status })
              });
              if (res.ok) {
                notify.success("Réponse envoyée");
                fetchTasks();
              }
              else notify.error("Erreur");
            } catch (e) { console.error(e); }
          }}
          onDownloadPDF={async (taskId: string, taskName: string) => {
            try {
              const token = localStorage.getItem("token");
              const res = await fetch(`http://localhost:5000/api/tasks/${taskId}/pdf`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (res.ok) {
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `dossier_${taskName}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
              } else {
                notify.error("Erreur lors de la génération du PDF");
              }
            } catch (err) {
              console.error(err);
            }
          }}
        />
      </div>

      {assigningVehicleTask && (
        <VehicleAssignmentModal
          task={assigningVehicleTask}
          onClose={() => setAssigningVehicleTask(null)}
          onAssign={() => {
            setAssigningVehicleTask(null);
            notify.success("Véhicule assigné avec succès !");
            fetchTasks(); // Refresh to see the checkmark
          }}
        />
      )}
      {delegatingTask && (
        <DelegateModal
          task={delegatingTask}
          onClose={() => setDelegatingTask(null)}
          onDelegate={() => {
            setDelegatingTask(null);
            // fetchTasks();
          }}
        />
      )}
      {assigningTask && (
        <AssignmentModal
          task={assigningTask}
          onClose={() => setAssigningTask(null)}
          onAssign={() => {
            setAssigningTask(null);
            notify.success("Tâche affectée avec succès !");
            fetchTasks();
          }}
        />
      )}
      <RefusalModal
        isOpen={!!refusingTask}
        isLoading={isResponseLoading}
        onClose={() => setRefusingTask(null)}
        onSubmit={(reason) => refusingTask && handleResponse(refusingTask, 'refusée', reason)}
      />

      {commentingTask && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{ background: 'var(--bg-main)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '600px', maxWidth: '95%', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xl)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontWeight: '800', fontSize: '1.25rem' }}>Discussion : {commentingTask.taskName}</h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Échangez avec vos collaborateurs sur cette tâche</p>
              </div>
              <button onClick={() => setCommentingTask(null)} style={{ background: 'var(--bg-secondary)', border: 'none', width: '32px', height: '32px', borderRadius: '50%', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>&times;</button>
            </div>
            <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <TaskComments taskId={commentingTask.id!} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskPage;
