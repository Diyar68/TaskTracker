import { useEffect, useState } from "react";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";
import { changeStatus, createTask, deleteTask, getTasks, updateTask } from "./services/taskService";
import type { Task, TaskStatus } from "./types/Task";

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTasks() {
      try {
        const data = await getTasks();
        setTasks(data);
        setError("");
      } catch (error) {
        console.error(error);
        setError("Could not load tasks.");
      } finally {
        setLoading(false);
      }
    }

    void loadTasks();
  }, []);

  async function handleCreateTask(description: string) {
    try {
      const createdTask = await createTask(description);
      setTasks((currentTasks) => [...currentTasks, createdTask]);
      setError("");

    } catch (error) {
      console.error(error);
      setError("Could not create task");
    }
  }

  async function handleDeleteTask(id: number) {
    try {
      await deleteTask(id);

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id));
      setError("");

    } catch (error) {
      console.error(error);
      setError("Could not delete task");
    }
  }

  async function handleChangeStatus(id: number, status: TaskStatus) {
    try {
      const updatedTask = await changeStatus(id, status);

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      );
      setError("");

    } catch (error) {
      console.error(error);
      setError("Could not change status");
    }
  }

  async function handleEditTask(id: number, description: string) {

    try {
      const editedTask = await updateTask(id, description);

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? editedTask : task
        )
      );
      setError("");
    } catch (error) {
      console.error(error);
      setError("Could not edit task");
    }
  }


  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Task Tracker</h1>
      </header>

      <TaskForm onCreateTask={handleCreateTask} />

      {error && (
        <p className="app-message app-error">{error}</p>
      )}

      {loading ? (
        <p className="app-message">Loading tasks...</p>
      ) : (
        <TaskList
          tasks={tasks}
          onDeleteTask={handleDeleteTask}
          onStatusChange={handleChangeStatus}
          onEditTask={handleEditTask}
        />
      )}
    </main>
  );
}

export default App;
