import "./TaskCard.css";
import type { Task } from "../types/Task";

interface TaskCardProps {
  task: Task;
  onDeleteTask: (id: number) => Promise<void>;
}

function TaskCard({ task, onDeleteTask}: TaskCardProps) {
  return (
    <div className="task-card">
      <h3>{task.description}</h3>

      <p className="task-status">
        Status: {task.status}
      </p>

      <p className="task-date">
        Created: {task.createdAt}
      </p>

      <button className="task-delete" onClick={() => onDeleteTask(task.id)}>Delete</button>
    </div>
  );
}

export default TaskCard;