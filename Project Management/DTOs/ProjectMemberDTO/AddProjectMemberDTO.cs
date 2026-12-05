using System.ComponentModel.DataAnnotations;

namespace Project_Management.DTOs.ProjectMemberDTO
{
    public class AddProjectMemberDTO
    {
        [Required(ErrorMessage = "Username is required.")]
        [StringLength(50, MinimumLength = 3, ErrorMessage = "Username must be between 3 and 50 characters.")]
        public string UserName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Project role is required.")]
        [StringLength(30, MinimumLength = 2, ErrorMessage = "Project role must be between 2 and 30 characters.")]
        public string ProjectRole { get; set; } = "Member";
    }
}