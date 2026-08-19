package dev.diyar68.tasktracker.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.diyar68.tasktracker.dto.CreateTaskRequest;
import dev.diyar68.tasktracker.dto.TaskResponse;
import dev.diyar68.tasktracker.dto.UpdateTaskRequest;
import dev.diyar68.tasktracker.dto.UpdateTaskStatusRequest;
import dev.diyar68.tasktracker.entity.Task;
import dev.diyar68.tasktracker.mapper.TaskMapper;
import dev.diyar68.tasktracker.service.TaskService;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import jakarta.validation.Valid;




@RestController
@RequestMapping("/tasks")
public class TaskController {
    
    private final TaskService taskService;
    private final TaskMapper taskMapper;
    
    public TaskController(TaskService taskService, TaskMapper taskMapper) {
        this.taskService = taskService;
        this.taskMapper = taskMapper;
    }

    @GetMapping
    public List<TaskResponse> getAllTasks() {
        return taskMapper.toResponseList(taskService.getAllTasks());
    }

    @PostMapping
    public TaskResponse createTask(@Valid @RequestBody CreateTaskRequest createTaskRequest) {
        Task task = taskService.createTask(createTaskRequest.getDescription());
        return taskMapper.toResponse(task);
    }

    @PutMapping("/{id}")
    public TaskResponse updateTask(@PathVariable Long id,@Valid @RequestBody UpdateTaskRequest updateTaskRequest) {
        Task task = taskService.updateTask(id, updateTaskRequest.getDescription());
        return taskMapper.toResponse(task);
    }

    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
    }

    @PatchMapping("/{id}/status")
    public TaskResponse changeStatus(@PathVariable Long id, @Valid @RequestBody UpdateTaskStatusRequest request) {

        Task task = taskService.changeStatus(id, request.getStatus());

        return taskMapper.toResponse(task);
    }
}
