import type { Task, TaskStatus } from "../types/Task";
import TaskCard from "./TaskCard";
import "./TaskList.css";

interface TaskListProps {
  tasks: Task[];
  onDeleteTask: (id: number) => Promise<void>;
  onStatusChange: (id: number, status: TaskStatus) => Promise<void>
  onEditTask: (id: number, description: string) => Promise<void>;
}

function TaskList({ tasks, onDeleteTask, onStatusChange, onEditTask }: TaskListProps) {
  if (tasks.length === 0) {
    return <p className="task-list-empty">No tasks found.</p>;
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onDeleteTask={onDeleteTask}
          onStatusChange={onStatusChange}
          onEditTask={onEditTask}
        />
      ))}
    </div>
  );
}

export default TaskList;
