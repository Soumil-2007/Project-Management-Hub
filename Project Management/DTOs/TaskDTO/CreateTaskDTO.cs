using System.ComponentModel.DataAnnotations;

namespace Project_Management.DTOs.TaskDTO
{
    public class CreateTaskDTO
    {
        [Required(ErrorMessage = "Task title is required.")]
        [StringLength(150, MinimumLength = 3, ErrorMessage = "Task title must be between 3 and 150 characters.")]
        public string Title { get; set; } = string.Empty;

        [StringLength(1000, ErrorMessage = "Description cannot exceed 1000 characters.")]
        public string? Description { get; set; }
    }
}