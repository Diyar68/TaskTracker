export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export interface Task {
    id: number;
    description: string;
    status: TaskStatus;
    createdAt: string;
    updatedAt: string;
}