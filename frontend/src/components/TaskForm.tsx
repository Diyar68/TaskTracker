import { useState } from "react";
import "./TaskForm.css";

interface TaskFormProps {
  onCreateTask: (description: string) => Promise<void>;
}

function TaskForm({ onCreateTask }: TaskFormProps) {
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedDescription = description.trim();

    if (trimmedDescription === "") {
      setValidationError("Description cannot be empty.")
      return;
    }

    setValidationError("");

    try {
      await onCreateTask(trimmedDescription);
      setDescription("");
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="task-form-row">
        <input
          type="text"
          placeholder="Enter a new task"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <button type="submit">Add Task</button>
      </div>

      {validationError && (
        <p className="validation-error">{validationError}</p>
      )}
    </form>
  );
}

export default TaskForm;