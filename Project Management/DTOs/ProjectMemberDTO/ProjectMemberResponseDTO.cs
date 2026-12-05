namespace Project_Management.DTOs.ProjectMemberDTO
{
    public class ProjectMemberResponseDTO
    {
        public int Id { get; set; }
        public int ProjectId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string ProjectRole { get; set; } = string.Empty;
    }
}