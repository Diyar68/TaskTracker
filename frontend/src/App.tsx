import { useEffect, useState } from "react";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";
import { changeStatus, createTask, deleteTask, getTasks } from "./services/taskService";
import type { Task, TaskStatus } from "./types/Task";

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    async function loadTasks() {
      try {
        const data = await getTasks();
        setTasks(data);
      } catch (error) {
        console.error(error);
      }
    }

    void loadTasks();
  }, []);

  async function handleCreateTask(description: string) {
    const createdTask = await createTask(description);

    setTasks((currentTasks) => [...currentTasks, createdTask]);
  }

  async function handleDeleteTask(id: number) {
    await deleteTask(id);

    setTasks((currentTasks) => 
      currentTasks.filter((task) => task.id !== id));
  }

  async function handleChangeStatus(id: number, status: TaskStatus) {
    const updatedTask = await changeStatus(id, status);

    setTasks((currentTasks) => 
      currentTasks.map((task) => 
        task.id === id ? updatedTask : task
      )
    );
  }


  return (
    <>
      <h1>Task Tracker</h1>

      <TaskForm onCreateTask={handleCreateTask} />

      <TaskList 
        tasks={tasks} 
        onDeleteTask={handleDeleteTask}
        onStatusChange={handleChangeStatus}
      />
    </>
  );
}

export default App;