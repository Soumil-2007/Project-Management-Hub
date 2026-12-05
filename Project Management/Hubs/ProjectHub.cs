using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using ProjectManagement.Models;

namespace Project_Management.Hubs
{
    [Authorize]
    public class ProjectHub : Hub
    {
        private readonly AppDbContext _context;
        private const int MaxMessageLength = 1000;

        public ProjectHub(AppDbContext context)
        {
            _context = context;
        }

        private string GetCurrentUserName()
        {
            var userName = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userName))
            {
                throw new HubException("User identity not found in token.");
            }
            return userName;
        }

        private async Task EnsureProjectAccessAsync(int projectId, string userName)
        {
            var project = await _context.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProjectId == projectId);

            if (project == null)
            {
                throw new HubException($"Project with ID {projectId} not found.");
            }

            bool isAdmin = Context.User?.IsInRole("Admin") == true;
            if (isAdmin || project.CreatorUserName == userName)
            {
                return;
            }

            bool isMember = await _context.ProjectMembers
                .AnyAsync(pm => pm.ProjectId == projectId && pm.UserName == userName);

            if (!isMember)
            {
                throw new HubException("You are not authorized to access this project room.");
            }
        }

        // 1. Join a specific project's real-time room
        public async Task JoinProjectRoom(int projectId)
        {
            var userName = GetCurrentUserName();
            await EnsureProjectAccessAsync(projectId, userName);

            await Groups.AddToGroupAsync(Context.ConnectionId, $"project-{projectId}");
            await Clients.Group($"project-{projectId}").SendAsync("UserJoined", $"{userName} joined the project chat.");
        }

        // 2. Leave a project room
        public async Task LeaveProjectRoom(int projectId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"project-{projectId}");
        }

        // 3. Send a real-time chat message to all members in the project room & save to DB
        public async Task SendMessageToProject(int projectId, string message)
        {
            var userName = GetCurrentUserName();

            if (string.IsNullOrWhiteSpace(message))
            {
                throw new HubException("Message cannot be empty.");
            }

            string trimmedMessage = message.Trim();
            if (trimmedMessage.Length > MaxMessageLength)
            {
                throw new HubException($"Message cannot exceed {MaxMessageLength} characters.");
            }

            await EnsureProjectAccessAsync(projectId, userName);

            var chatMessage = new ChatMessage
            {
                ProjectId = projectId,
                SenderUserName = userName,
                Message = trimmedMessage,
                SentAt = DateTime.UtcNow
            };

            _context.ChatMessages.Add(chatMessage);
            await _context.SaveChangesAsync();

            // Broadcast message to everyone connected to this project group
            await Clients.Group($"project-{projectId}").SendAsync("ReceiveMessage", new
            {
                id = chatMessage.Id,
                projectId = chatMessage.ProjectId,
                senderUserName = chatMessage.SenderUserName,
                message = chatMessage.Message,
                sentAt = chatMessage.SentAt
            });
        }
    }
}