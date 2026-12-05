using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using Project_Management.DTOs.ProjectMemberDTO;
using ProjectManagement.Models;

namespace Project_Management.Controllers
{
    [ApiController]
    [Route("api/Projects/{projectId}/members")]
    [Authorize]
    public class ProjectMembersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProjectMembersController(AppDbContext context)
        {
            _context = context;
        }

        private string? GetCurrentUserName() =>
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        private bool IsAdmin() =>
            User.IsInRole("Admin");

        private bool CanManageProject(Project project, string? currentUserName) =>
            !string.IsNullOrEmpty(currentUserName) &&
            (IsAdmin() || project.CreatorUserName == currentUserName);

        // View all members of a project (Accessible to Admin, Project Creator, or existing Project Members)
        [HttpGet]
        public async Task<IActionResult> GetProjectMembers(int projectId)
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

            bool canView = CanManageProject(project, currentUserName) ||
                await _context.ProjectMembers.AnyAsync(pm =>
                    pm.ProjectId == projectId && pm.UserName == currentUserName);

            if (!canView)
            {
                return Forbid();
            }

            var members = await _context.ProjectMembers
                .AsNoTracking()
                .Include(pm => pm.User)
                .Where(pm => pm.ProjectId == projectId)
                .Select(pm => new ProjectMemberResponseDTO
                {
                    Id = pm.Id,
                    ProjectId = pm.ProjectId,
                    UserName = pm.UserName,
                    Email = pm.User != null ? pm.User.Email : string.Empty,
                    ProjectRole = pm.ProjectRole
                })
                .ToListAsync();

            return Ok(members);
        }

        // Add a member to a project (Only Project Creator or Admin)
        [HttpPost]
        public async Task<IActionResult> AddMember(int projectId, [FromBody] AddProjectMemberDTO request)
        {
            var project = await _context.Projects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (!CanManageProject(project, currentUserName))
            {
                return Forbid();
            }

            string normalizedUserName = request.UserName.Trim();
            string normalizedRole = request.ProjectRole.Trim();

            // Look up target user (case-insensitive)
            var targetUser = await _context.Users
                .FirstOrDefaultAsync(u => u.UserName.ToLower() == normalizedUserName.ToLower());

            if (targetUser == null)
            {
                return NotFound(new { message = $"User '{normalizedUserName}' does not exist." });
            }

            // Prevent adding the project creator as a duplicate member
            if (targetUser.UserName == project.CreatorUserName)
            {
                return BadRequest(new { message = "The project creator is already the owner of this project." });
            }

            // Prevent duplicate membership
            bool alreadyMember = await _context.ProjectMembers
                .AnyAsync(pm => pm.ProjectId == projectId && pm.UserName == targetUser.UserName);

            if (alreadyMember)
            {
                return BadRequest(new { message = $"User '{targetUser.UserName}' is already a member of this project." });
            }

            var newMember = new ProjectMember
            {
                ProjectId = projectId,
                UserName = targetUser.UserName,
                ProjectRole = normalizedRole
            };

            _context.ProjectMembers.Add(newMember);
            await _context.SaveChangesAsync();

            var response = new ProjectMemberResponseDTO
            {
                Id = newMember.Id,
                ProjectId = newMember.ProjectId,
                UserName = targetUser.UserName,
                Email = targetUser.Email,
                ProjectRole = newMember.ProjectRole
            };

            return CreatedAtAction(nameof(GetProjectMembers), new { projectId }, response);
        }

        // Update a member's project role (Only Project Creator or Admin)
        [HttpPut("{memberId}")]
        public async Task<IActionResult> UpdateMemberRole(int projectId, int memberId, [FromBody] UpdateProjectMemberDTO request)
        {
            var project = await _context.Projects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (!CanManageProject(project, currentUserName))
            {
                return Forbid();
            }

            var member = await _context.ProjectMembers
                .Include(pm => pm.User)
                .FirstOrDefaultAsync(pm => pm.Id == memberId && pm.ProjectId == projectId);

            if (member == null)
            {
                return NotFound(new { message = "Project member not found." });
            }
            if (member.UserName == project.CreatorUserName)
            {
                return BadRequest(new { message = "The project creator's role cannot be modified." });
            }

            member.ProjectRole = request.ProjectRole.Trim();
            await _context.SaveChangesAsync();

            return Ok(new ProjectMemberResponseDTO
            {
                Id = member.Id,
                ProjectId = member.ProjectId,
                UserName = member.UserName,
                Email = member.User?.Email ?? string.Empty,
                ProjectRole = member.ProjectRole
            });
        }

        // Remove a member from a project (Only Project Creator or Admin)
        [HttpDelete("{memberId}")]
        public async Task<IActionResult> RemoveMember(int projectId, int memberId)
        {
            var project = await _context.Projects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound(new { message = $"Project with ID {projectId} not found." });
            }

            var currentUserName = GetCurrentUserName();
            if (!CanManageProject(project, currentUserName))
            {
                return Forbid();
            }

            var member = await _context.ProjectMembers
                .FirstOrDefaultAsync(pm => pm.Id == memberId && pm.ProjectId == projectId);

            if (member == null)
            {
                return NotFound(new { message = "Project member not found." });
            }
            if (member.UserName == project.CreatorUserName)
            {
                return BadRequest(new { message = "The project creator cannot be removed from the project." });
            }

            _context.ProjectMembers.Remove(member);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Member removed from project successfully." });
        }
    }
}