import "./TaskCard.css";
import type { Task, TaskStatus } from "../types/Task";
import { useState } from "react";

interface TaskCardProps {
  task: Task;
  onDeleteTask: (id: number) => Promise<void>;
  onStatusChange: (id: number, status: TaskStatus) => Promise<void>;
  onEditTask: (id: number, description: string) => Promise<void>;
}

function TaskCard({
  task,
  onDeleteTask,
  onStatusChange,
  onEditTask,
}: TaskCardProps) {
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState(task.description);
  const [validationError, setValidationError] = useState("");

  return (
    <div className="task-card">
      {editing ? (
        <>
          <input
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />

          {validationError && (
            <p className="validation-error">{validationError}</p>
          )}
        </>
      ) : (
        <h3>{task.description}</h3>
      )}

      <p className="task-status">
        Status: {task.status}
      </p>

      <p className="task-date">
        Created: {task.createdAt}
      </p>

      <button
        className="task-delete"
        onClick={() => onDeleteTask(task.id)}
      >
        Delete
      </button>

      <select
        className="task-status-select"
        value={task.status}
        onChange={(event) =>
          onStatusChange(
            task.id,
            event.target.value as TaskStatus
          )
        }
      >
        <option value="TODO">To Do</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="DONE">Done</option>
      </select>

      {editing ? (
        <>
          <button
            className="task-save"
            onClick={async () => {
              const trimmedDescription = description.trim();

              if (trimmedDescription === "") {
                setValidationError("Description cannot be empty.");
                return;
              }

              setValidationError("");

              await onEditTask(task.id, trimmedDescription);
              setEditing(false);
            }}
          >
            Save
          </button>

          <button
            className="task-cancel"
            onClick={() => {
              setDescription(task.description);
              setValidationError("");
              setEditing(false);
            }}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          className="task-edit"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
      )}
    </div>
  );
}

export default TaskCard;