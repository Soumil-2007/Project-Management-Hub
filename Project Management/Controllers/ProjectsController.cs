using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using Project_Management.DTOs.ProjectDTO;
using ProjectManagement.Models;

namespace Project_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProjectsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProjectsController(AppDbContext context)
        {
            _context = context;
        }

        private string? GetCurrentUserName() =>
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        private bool IsAdmin() =>
            User.IsInRole("Admin");

        // Create Project (Restricted to "Admin" or "Manager" roles)
        [HttpPost]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> CreateProject([FromBody] CreateProjectDTO request)
        {
            var creatorUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(creatorUserName))
            {
                return Unauthorized(new { message = "User identity not found in token." });
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();

            var project = new Project
            {
                ProjectName = request.ProjectName.Trim(),
                Description = request.Description?.Trim(),
                CreatorUserName = creatorUserName
            };

            _context.Projects.Add(project);
            await _context.SaveChangesAsync();

            // Automatically add the creator as the Project Admin in ProjectMembers
            var creatorMember = new ProjectMember
            {
                ProjectId = project.ProjectId,
                UserName = creatorUserName,
                ProjectRole = "Admin"
            };

            _context.ProjectMembers.Add(creatorMember);
            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            var response = new ProjectResponseDTO
            {
                ProjectId = project.ProjectId,
                ProjectName = project.ProjectName,
                Description = project.Description,
                CreatorName = project.CreatorUserName
            };

            return CreatedAtAction(nameof(GetProjectById), new { id = project.ProjectId }, response);
        }

        // Get All Projects (Admins see all; others see projects they created or belong to)
        [HttpGet]
        public async Task<IActionResult> GetAllProjects()
        {
            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName))
            {
                return Unauthorized(new { message = "User identity not found in token." });
            }

            IQueryable<Project> query = _context.Projects.AsNoTracking();

            if (!IsAdmin())
            {
                query = query.Where(p =>
                    p.CreatorUserName == currentUserName ||
                    _context.ProjectMembers.Any(pm => pm.ProjectId == p.ProjectId && pm.UserName == currentUserName));
            }

            var projects = await query
                .Select(p => new ProjectResponseDTO
                {
                    ProjectId = p.ProjectId,
                    ProjectName = p.ProjectName,
                    Description = p.Description,
                    CreatorName = p.CreatorUserName
                })
                .ToListAsync();

            return Ok(projects);
        }

        // Get Project by ID (/api/Projects/{id})
        [HttpGet("{id}")]
        public async Task<IActionResult> GetProjectById(int id)
        {
            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName))
            {
                return Unauthorized(new { message = "User identity not found in token." });
            }

            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == id);

            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {id} not found." });
            }

            if (!IsAdmin() && project.CreatorUserName != currentUserName)
            {
                bool isMember = await _context.ProjectMembers
                    .AnyAsync(pm => pm.ProjectId == id && pm.UserName == currentUserName);

                if (!isMember)
                {
                    return Forbid();
                }
            }

            var response = new ProjectResponseDTO
            {
                ProjectId = project.ProjectId,
                ProjectName = project.ProjectName,
                Description = project.Description,
                CreatorName = project.CreatorUserName
            };

            return Ok(response);
        }

        // Update Project (Only Creator or System Admin)
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateProject(int id, [FromBody] CreateProjectDTO request)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {id} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || (project.CreatorUserName != currentUserName && !IsAdmin()))
            {
                return Forbid();
            }

            project.ProjectName = request.ProjectName.Trim();
            project.Description = request.Description?.Trim();

            await _context.SaveChangesAsync();

            var response = new ProjectResponseDTO
            {
                ProjectId = project.ProjectId,
                ProjectName = project.ProjectName,
                Description = project.Description,
                CreatorName = project.CreatorUserName
            };

            return Ok(response);
        }

        // Delete Project (Only Creator or System Admin)
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProject(int id)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {id} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (string.IsNullOrEmpty(currentUserName) || (project.CreatorUserName != currentUserName && !IsAdmin()))
            {
                return Forbid();
            }

            // Clean up child records explicitly to prevent FK constraint errors
            var tasks = await _context.TaskItems.Where(t => t.ProjectId == id).ToListAsync();
            var members = await _context.ProjectMembers.Where(pm => pm.ProjectId == id).ToListAsync();

            _context.TaskItems.RemoveRange(tasks);
            _context.ProjectMembers.RemoveRange(members);
            _context.Projects.Remove(project);

            await _context.SaveChangesAsync();

            return Ok(new { message = "Project deleted successfully." });
        }
    }
}