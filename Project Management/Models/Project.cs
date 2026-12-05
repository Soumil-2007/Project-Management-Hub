using ProjectManagement.Models;

namespace ProjectManagement.Models
{
    public class Project
    {
        public int ProjectId { get; set; }
        public string ProjectName { get; set; } = string.Empty;
        public string? Description { get; set; }

        // Foreign Key & Navigation Property for the Manager who created the project
        public string CreatorUserName { get; set; } = string.Empty;
        public User? Creator { get; set; }

        // Navigation Properties
        public ICollection<TaskItem>? TaskItems { get; set; }
        public ICollection<ProjectMember>? Members { get; set; }
    }
}
