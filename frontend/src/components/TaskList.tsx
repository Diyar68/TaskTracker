import type { Task, TaskStatus } from "../types/Task";
import TaskCard from "./TaskCard";

interface TaskListProps {
  tasks: Task[];
  onDeleteTask: (id: number) => Promise<void>;
  onStatusChange: (id: number, status: TaskStatus) => Promise<void>
}

function TaskList({ tasks, onDeleteTask, onStatusChange}: TaskListProps) {
  if (tasks.length === 0) {
    return <p>No tasks found.</p>;
  }

  return (
    <div>
      {tasks.map((task) => (
        <TaskCard 
          key={task.id} 
          task={task} 
          onDeleteTask={onDeleteTask} 
          onStatusChange={onStatusChange}
        />
      ))}
    </div>
  );
}

export default TaskList;