namespace ProjectManagement.Models
{
    public class TaskItem
    {
        public int TaskId { get; set; } // Primary Key
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }

        // Foreign Keys & Nullable Navigation Properties
        public string CreatorUserName { get; set; } = string.Empty;
        public User? Creator { get; set; }

        public int ProjectId { get; set; }
        public Project? Project { get; set; }
    }
}
