
import React, { useState, useEffect } from "react";
import { Task, TaskType, Specialite, Grade, Direction } from "./types";

interface TaskFormProps {
  editingTask: Task | null;
  setEditingTask: (task: Task | null) => void;
  onSubmit: (task: Task) => void;
  onCancel: () => void;
}

const TaskForm: React.FC<TaskFormProps> = ({ editingTask, setEditingTask, onSubmit, onCancel }) => {
  const [taskName, setTaskName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("Formateur");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [remuneration, setRemuneration] = useState(false);
  const [specialites, setSpecialites] = useState<Specialite[]>([]);
  const [commune, setCommune] = useState(false);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [vehicle, setVehicle] = useState(false);
  const [direction, setDirection] = useState<Direction>("Rabat-Casa");
  const [adminFile, setAdminFile] = useState<File | null>(null);
  const [places, setPlaces] = useState(1);
  const [dateError, setDateError] = useState("");

  useEffect(() => {
    if (editingTask) {
      setTaskName(editingTask.taskName);
      setDescription(editingTask.description);
      setType(editingTask.type);
      setStartDate(editingTask.startDate ? new Date(editingTask.startDate).toISOString().split('T')[0] : "");
      setEndDate(editingTask.endDate ? new Date(editingTask.endDate).toISOString().split('T')[0] : "");
      setRemuneration(editingTask.remuneration);
      setSpecialites(editingTask.specialites);
      setCommune(editingTask.commune);
      setGrades(editingTask.grades);
      setVehicle(editingTask.vehicle);
      setDirection(editingTask.direction);
      setPlaces(editingTask.places);
      setAdminFile(null); // On ne recharge pas le fichier existant
    } else {
      setTaskName("");
      setDescription("");
      setType("Formateur");
      setStartDate("");
      setEndDate("");
      setRemuneration(false);
      setSpecialites([]);
      setCommune(false);
      setGrades([]);
      setVehicle(false);
      setDirection("Rabat-Casa");
      setPlaces(1);
      setAdminFile(null);
    }
  }, [editingTask]);

  useEffect(() => {
    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      setDateError("La date de début doit être strictement antérieure à la date de fin.");
    } else {
      setDateError("");
    }
  }, [startDate, endDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (new Date(startDate) >= new Date(endDate)) {
      setDateError("La date de début doit être strictement antérieure à la date de fin.");
      return;
    }

    const task: Task = {
      id: editingTask?.id,
      taskName,
      description,
      type,
      startDate,
      endDate,
      remuneration,
      specialites,
      commune,
      grades,
      vehicle,
      direction,
      adminFile: adminFile ? adminFile.name : undefined,
      places,
      taskStatus: editingTask?.taskStatus || "distribuée",
    };
    // TODO: gérer l'upload du fichier adminFile côté backend
    onSubmit(task);
    setEditingTask(null);
  };

  return (
    <div className="task-form-container">
      <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
        <label style={{ gridColumn: "1 / -1" }}>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Nom de la tâche *</span>
          <input
            value={taskName}
            onChange={e => setTaskName(e.target.value)}
            required
            placeholder="Ex: Audit de performance pédagogique - Rabat"
            style={{ width: '100%' }}
          />
        </label>

        <label style={{ gridColumn: "1 / -1" }}>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Description détaillée *</span>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            required
            placeholder="Décrivez les objectifs et les livrables attendus..."
            style={{ width: '100%', minHeight: '100px', resize: 'vertical' }}
          />
        </label>

        <label>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Type de mission</span>
          <select value={type} onChange={e => setType(e.target.value as TaskType)} required>
            <option value="Formateur">👨‍🏫 Formateur</option>
            <option value="Membre de jury">👨‍⚖️ Membre de jury</option>
            <option value="Bénéficiaire de formation">🎓 Bénéficiaire de formation</option>
            <option value="Observateur">👁️ Observateur</option>
            <option value="Concepteur d’évaluation">📝 Concepteur d’évaluation</option>
          </select>
        </label>

        <label>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Direction / Ligne d'affectation</span>
          <select value={direction} onChange={e => setDirection(e.target.value as Direction)} required>
            <option value="Rabat-Casa">📍 Ligne Rabat - Casa</option>
            <option value="Meknès-Errachidia">📍 Ligne Meknès-Errachidia</option>
            <option value="Marrakech-Agadir">📍 Ligne Marrakech-Agadir</option>
          </select>
        </label>

        <div style={{ gridColumn: "1 / -1", display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <label>
            <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Date de début</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
          </label>
          <label>
            <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Date de fin</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              required
              min={startDate ? new Date(new Date(startDate).getTime() + 86400000).toISOString().split('T')[0] : ""}
            />
          </label>
          {dateError && (
            <div style={{ gridColumn: "1 / -1", color: 'var(--danger-color)', fontSize: '0.85rem', fontWeight: '600', marginTop: '-0.5rem' }}>
              <i className="fas fa-exclamation-circle" style={{ marginRight: '6px' }}></i>
              {dateError}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', gridColumn: "1 / -1", padding: '1rem', background: 'var(--bg-main)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={remuneration} onChange={e => setRemuneration(e.target.checked)} style={{ width: 'auto' }} />
            <span>💰 Rémunérée</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={commune} onChange={e => setCommune(e.target.checked)} style={{ width: 'auto' }} />
            <span>🤝 Mission Commune</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={vehicle} onChange={e => setVehicle(e.target.checked)} style={{ width: 'auto' }} />
            <span>🚙 Véhicule Requis</span>
          </label>
        </div>

        <label>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Spécialités auditrices</span>
          <select multiple value={specialites} onChange={e => setSpecialites(Array.from(e.target.selectedOptions, o => o.value as Specialite))} required style={{ height: '100px' }}>
            <option value="pedagogique">Auditeur pédagogique</option>
            <option value="orientation">Auditeur d’orientation</option>
            <option value="planification">Auditeur de planification</option>
            <option value="financier">Auditeur des services financiers</option>
          </select>
          <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>Maintenez Ctrl pour séléction multiple</small>
        </label>

        <label>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Grades concernés</span>
          <select multiple value={grades} onChange={e => setGrades(Array.from(e.target.selectedOptions, o => o.value as Grade))} required style={{ height: '100px' }}>
            <option value="A">Grade A</option>
            <option value="B">Grade B</option>
            <option value="C">Grade C</option>
          </select>
        </label>

        <label>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Nombre d'intervenants</span>
          <input type="number" min={1} value={places} onChange={e => setPlaces(Number(e.target.value))} required />
        </label>

        <label style={{ gridColumn: "1 / -1" }}>
          <span style={{ fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Dossier administratif (PDF)</span>
          <div style={{ position: 'relative' }}>
            <input type="file" accept="application/pdf" onChange={e => setAdminFile(e.target.files?.[0] || null)} style={{ padding: '0.5rem' }} />
          </div>
        </label>

        <div style={{ gridColumn: "1 / -1", marginTop: '1rem', display: 'flex', gap: '1rem' }}>
          <button type="submit" style={{ flex: 1, backgroundColor: 'var(--primary-color)', color: 'white', fontWeight: '700', padding: '1rem' }}>
            <i className={editingTask ? "fas fa-save" : "fas fa-paper-plane"} style={{ marginRight: '8px' }}></i>
            {editingTask ? "Enregistrer les modifications" : "Publier la mission d'audit"}
          </button>

          <button type="button" onClick={onCancel} style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', padding: '1rem' }}>
            Annuler
          </button>

        </div>
      </form>
    </div>
  );
};

export default TaskForm;
