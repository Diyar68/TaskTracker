import type { Task } from "../types/Task";
import TaskCard from "./TaskCard";

interface TaskListProps {
  tasks: Task[];
  onDeleteTask: (id: number) => Promise<void>;
}

function TaskList({ tasks, onDeleteTask}: TaskListProps) {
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
        />
      ))}
    </div>
  );
}

export default TaskList;