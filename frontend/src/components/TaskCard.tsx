import "./TaskCard.css";
import type { Task, TaskStatus } from "../types/Task";

interface TaskCardProps {
  task: Task;
  onDeleteTask: (id: number) => Promise<void>;
  onStatusChange: (id: number, status: TaskStatus) => Promise<void>
}

function TaskCard({ task, onDeleteTask, onStatusChange}: TaskCardProps) {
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

      <label>
        Change Status
        <select value={task.status} onChange={(event) => onStatusChange(task.id, event.target.value as TaskStatus)}>
          <option value= "TODO">To Do</option>
          <option value= "IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
        </select>
      </label>
    </div>
  );
}

export default TaskCard;