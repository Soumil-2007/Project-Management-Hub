using ProjectManagement.Models;

namespace ProjectManagement.Models
{
    public class Role
    {
        public int RoleId { get; set; }
        public string RoleName { get; set; } = string.Empty;

        // Navigation property (One Role -> Many Users)
        public ICollection<User>? Users { get; set; }
    }
}
