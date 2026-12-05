using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using Project_Management.DTOs.TaskDTO;
using Project_Management.Hubs;
using ProjectManagement.Models;

namespace Project_Management.Controllers
{
    [ApiController]
    [Route("api/Projects/{projectId}/tasks")]
    [Authorize]
    public class TasksController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<ProjectHub> _hubContext;

        public TasksController(AppDbContext context, IHubContext<ProjectHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        private string? GetCurrentUserName() =>
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        private bool IsAdmin() =>
            User.IsInRole("Admin");

        // Verify caller is a system Admin, the project creator, or a member of the project
        private async Task<bool> CanAccessProjectAsync(Project project, string userName)
        {
            if (IsAdmin() || project.CreatorUserName == userName)
                return true;

            return await _context.ProjectMembers
                .AnyAsync(pm => pm.ProjectId == project.ProjectId && pm.UserName == userName);
        }

        // Get all tasks for a specific project
        [HttpGet]
        public async Task<IActionResult> GetProjectTasks(int projectId)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || !await CanAccessProjectAsync(project, currentUserName))
            {
                return Forbid();
            }

            var tasks = await _context.TaskItems
                .AsNoTracking()
                .Where(t => t.ProjectId == projectId)
                .Select(t => new TaskResponseDTO
                {
                    TaskId = t.TaskId,
                    Title = t.Title,
                    Description = t.Description,
                    CreatorUserName = t.CreatorUserName,
                    ProjectId = t.ProjectId
                })
                .ToListAsync();

            return Ok(tasks);
        }

        // Get a single task by ID
        [HttpGet("{taskId}")]
        public async Task<IActionResult> GetTaskById(int projectId, int taskId)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || !await CanAccessProjectAsync(project, currentUserName))
            {
                return Forbid();
            }

            var task = await _context.TaskItems
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.TaskId == taskId && t.ProjectId == projectId);

            if (task == null)
            {
                return NotFound(new { message = $"Task with ID {taskId} not found in project {projectId}." });
            }

            return Ok(new TaskResponseDTO
            {
                TaskId = task.TaskId,
                Title = task.Title,
                Description = task.Description,
                CreatorUserName = task.CreatorUserName,
                ProjectId = task.ProjectId
            });
        }

        // Create a task inside a project
        [HttpPost]
        public async Task<IActionResult> CreateTask(int projectId, [FromBody] CreateTaskDTO request)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || !await CanAccessProjectAsync(project, currentUserName))
            {
                return Forbid();
            }

            var task = new TaskItem
            {
                Title = request.Title.Trim(),
                Description = request.Description?.Trim(),
                CreatorUserName = currentUserName,
                ProjectId = projectId
            };

            _context.TaskItems.Add(task);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"project-{projectId}").SendAsync("TaskCreated", new
            {
                message = $"{currentUserName} created a new task: {task.Title}",
                taskId = task.TaskId,
                title = task.Title
            });

            var response = new TaskResponseDTO
            {
                TaskId = task.TaskId,
                Title = task.Title,
                Description = task.Description,
                CreatorUserName = task.CreatorUserName,
                ProjectId = task.ProjectId
            };

            return CreatedAtAction(nameof(GetTaskById), new { projectId, taskId = task.TaskId }, response);
        }

        // Update an existing task (Accessible to project members, project creator, or system Admin)
        [HttpPut("{taskId}")]
        public async Task<IActionResult> UpdateTask(int projectId, int taskId, [FromBody] CreateTaskDTO request)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || !await CanAccessProjectAsync(project, currentUserName))
            {
                return Forbid();
            }

            var task = await _context.TaskItems
                .FirstOrDefaultAsync(t => t.TaskId == taskId && t.ProjectId == projectId);

            if (task == null)
            {
                return NotFound(new { message = $"Task with ID {taskId} not found in project {projectId}." });
            }

            task.Title = request.Title.Trim();
            task.Description = request.Description?.Trim();

            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"project-{projectId}").SendAsync("TaskUpdated", new
            {
                message = $"{currentUserName} updated task: {task.Title}",
                taskId = task.TaskId,
                title = task.Title
            });

            return Ok(new TaskResponseDTO
            {
                TaskId = task.TaskId,
                Title = task.Title,
                Description = task.Description,
                CreatorUserName = task.CreatorUserName,
                ProjectId = task.ProjectId
            });
        }

        // Delete a task (Restricted to Task Creator, Project Creator, or system Admin)
        [HttpDelete("{taskId}")]
        public async Task<IActionResult> DeleteTask(int projectId, int taskId)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName))
            {
                return Forbid();
            }

            var task = await _context.TaskItems
                .FirstOrDefaultAsync(t => t.TaskId == taskId && t.ProjectId == projectId);

            if (task == null)
            {
                return NotFound(new { message = $"Task with ID {taskId} not found in project {projectId}." });
            }

            bool canDelete = IsAdmin() ||
                project.CreatorUserName == currentUserName ||
                task.CreatorUserName == currentUserName;

            if (!canDelete)
            {
                return Forbid();
            }

            _context.TaskItems.Remove(task);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"project-{projectId}").SendAsync("TaskDeleted", new
            {
                message = $"{currentUserName} deleted task: {task.Title}",
                taskId = task.TaskId
            });

            return Ok(new { message = "Task deleted successfully." });
        }
    }
}