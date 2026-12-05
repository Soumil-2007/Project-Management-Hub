using Microsoft.EntityFrameworkCore;
using Project_Management.Data.Data;
using ProjectManagement.Models;

namespace Project_Management.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(AppDbContext context)
        {
            // Ensure database is created and migrations are applied
            await context.Database.MigrateAsync();

            // 1. Seed Roles if none exist
            if (!await context.Roles.AnyAsync())
            {
                var roles = new List<Role>
                {
                    new Role { RoleName = "Admin" },
                    new Role { RoleName = "Manager" },
                    new Role { RoleName = "Developer" }
                };

                await context.Roles.AddRangeAsync(roles);
                await context.SaveChangesAsync();
            }

            // 2. Seed Dummy Users with valid BCrypt password hashes
            var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.RoleName == "Admin");
            var managerRole = await context.Roles.FirstOrDefaultAsync(r => r.RoleName == "Manager");
            var devRole = await context.Roles.FirstOrDefaultAsync(r => r.RoleName == "Developer");

            if (adminRole == null || managerRole == null || devRole == null)
            {
                return;
            }

            var seedUsers = new List<(string UserName, string Email, string PlainPassword, int RoleId)>
            {
                ("admin_user", "admin@example.com", "Admin@123", adminRole.RoleId),
                ("manager_user", "manager@example.com", "Manager@123", managerRole.RoleId),
                ("dev_user", "dev@example.com", "Dev@123", devRole.RoleId)
            };

            bool hasChanges = false;

            foreach (var (userName, email, plainPassword, roleId) in seedUsers)
            {
                var existingUser = await context.Users
                    .FirstOrDefaultAsync(u => u.UserName == userName || u.Email.ToLower() == email);

                if (existingUser == null)
                {
                    await context.Users.AddAsync(new User
                    {
                        UserName = userName,
                        Email = email,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(plainPassword),
                        RoleId = roleId
                    });
                    hasChanges = true;
                }
                else if (string.IsNullOrWhiteSpace(existingUser.PasswordHash))
                {
                    // Backfill password hash if the user was seeded previously without one
                    existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(plainPassword);
                    hasChanges = true;
                }
            }

            if (hasChanges)
            {
                await context.SaveChangesAsync();
            }
        }
    }
}