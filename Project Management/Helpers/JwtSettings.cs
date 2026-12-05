using System.ComponentModel.DataAnnotations;

namespace Project_Management.Helpers
{
    public class JwtSettings
    {
        [Required]
        [MinLength(32, ErrorMessage = "Jwt:Key must be at least 32 characters (256 bits) for HMAC-SHA256.")]
        public string Key { get; set; } = string.Empty;

        [Required]
        public string Issuer { get; set; } = string.Empty;

        [Required]
        public string Audience { get; set; } = string.Empty;

        [Range(1, 10080, ErrorMessage = "Jwt:ExpireMinutes must be between 1 and 10080 minutes.")]
        public double ExpireMinutes { get; set; } = 60;
    }
}