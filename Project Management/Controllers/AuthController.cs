using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using Project_Management.Helpers;
using ProjectManagement.Models;
using Project_Management.DTOs.AuthDTO;

namespace Project_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly JwtHelper _jwtHelper;

        public AuthController(AppDbContext context, JwtHelper jwtHelper)
        {
            _context = context;
            _jwtHelper = jwtHelper;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDTO request)
        {
            string normalizedUserName = request.UserName.Trim();
            string normalizedEmail = request.Email.Trim().ToLower();

            // 1. Check if UserName or Email already exists (case-insensitive)
            bool userExists = await _context.Users.AnyAsync(u =>
                u.UserName.ToLower() == normalizedUserName.ToLower() ||
                u.Email.ToLower() == normalizedEmail);

            if (userExists)
            {
                return BadRequest(new { message = "Username or Email already exists." });
            }

            // 2. Enforce default Developer role (RoleId = 3) for public registration and verify it exists
            const int defaultDeveloperRoleId = 3;
            bool roleExists = await _context.Roles.AnyAsync(r => r.RoleId == defaultDeveloperRoleId);
            if (!roleExists)
            {
                return BadRequest(new { message = "Default user role is not configured in the database." });
            }

            // 3. Hash the plain-text password using BCrypt
            string hashedPassword = BCrypt.Net.BCrypt.HashPassword(request.Password);

            // 4. Create the new User entity
            var user = new User
            {
                UserName = normalizedUserName,
                Email = normalizedEmail,
                PasswordHash = hashedPassword,
                RoleId = defaultDeveloperRoleId
            };

            // 5. Save to database
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return Ok(new { message = "User registered successfully." });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDTO request)
        {
            string normalizedEmail = request.Email.Trim().ToLower();

            // 1. Look up the user by normalized Email and include Role for JWT claims
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

            if (user == null)
            {
                return Unauthorized(new { message = "Invalid email or password." });
            }

            // 2. Verify password BEFORE generating the JWT
            bool isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            if (!isPasswordValid)
            {
                return Unauthorized(new { message = "Invalid email or password." });
            }

            // 3. Generate and return the JWT token
            string token = _jwtHelper.GenerateToken(user);

            return Ok(new AuthResponseDTO
            {
                Message = "Login successful!",
                Token = token,
                UserName = user.UserName,
                Role = user.Role?.RoleName ?? "Developer"
            });
        }
    }
}