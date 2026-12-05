using ProjectManagement.Models;


namespace ProjectManagement.Models
{
    public class User
    {
        public string UserName { get; set; } = string.Empty; // Primary Key
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;

        // Foreign Key & Nullable Navigation Property
        public int RoleId { get; set; }
        public Role? Role { get; set; }

        // Navigation property (One User -> Many Created Tasks)
        public ICollection<TaskItem>? CreatedTasks { get; set; }
        public ICollection<ProjectMember>? ProjectMemberships { get; set; }
    }
}
