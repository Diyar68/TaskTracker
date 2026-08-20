import { useEffect, useState } from "react";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";
import { changeStatus, createTask, deleteTask, getTasks, updateTask } from "./services/taskService";
import type { Task, TaskStatus } from "./types/Task";

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTasks() {
      try {
        const data = await getTasks();
        setTasks(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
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

  async function handleEditTask(id: number, description: string) {
    const editedTask = await updateTask(id, description);

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id ? editedTask : task
      )
    );
  }


  return (
    <>
      <h1>Task Tracker</h1>

      <TaskForm onCreateTask={handleCreateTask} />
      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <TaskList
          tasks={tasks}
          onDeleteTask={handleDeleteTask}
          onStatusChange={handleChangeStatus}
          onEditTask={handleEditTask}
        />
      )}
    </>
  );
}

export default App;