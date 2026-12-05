using ProjectManagement.Models;

namespace ProjectManagement.Models
{
    public class ProjectMember
    {
        public int Id { get; set; }

        // Link to Project
        public int ProjectId { get; set; }
        public Project? Project { get; set; }

        // Link to User
        public string UserName { get; set; } = string.Empty;
        public User? User { get; set; }

        // Role within this specific project (e.g., "Admin", "Member")
        public string ProjectRole { get; set; } = "Member";
    }
}
