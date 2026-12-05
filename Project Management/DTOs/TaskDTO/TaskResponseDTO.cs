namespace Project_Management.DTOs.TaskDTO
{
    public class TaskResponseDTO
    {
        public int TaskId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string CreatorUserName { get; set; } = string.Empty;
        public int ProjectId { get; set; }
    }
}