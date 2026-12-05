using System.ComponentModel.DataAnnotations;

namespace Project_Management.DTOs.ProjectMemberDTO
{
    public class UpdateProjectMemberDTO
    {
        [Required(ErrorMessage = "Project role is required.")]
        [StringLength(30, MinimumLength = 2, ErrorMessage = "Project role must be between 2 and 30 characters.")]
        public string ProjectRole { get; set; } = "Member";
    }
}