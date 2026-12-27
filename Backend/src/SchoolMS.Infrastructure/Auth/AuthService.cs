using Microsoft.AspNetCore.Identity;
using SchoolMS.Application;
using SchoolMS.Application.Auth;
using SchoolMS.Domain;

namespace SchoolMS.Infrastructure.Auth;

public class AuthService : IAuthService
{
    private readonly IRepository<User> _users;
    private readonly IJwtTokenService _jwt;
    private readonly PasswordHasher<User> _hasher = new();

    public AuthService(IRepository<User> users, IJwtTokenService jwt)
    {
        _users = users;
        _jwt = jwt;
    }

    public async Task<UserDto> RegisterAsync(RegisterRequest request, bool callerIsAdmin)
    {
        if (string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.FullName))
            throw new ArgumentException("Name and email are required.");

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
            throw new ArgumentException("Password must be at least 8 characters.");

        var email = request.Email.Trim().ToLowerInvariant();

        // The very first user becomes Admin. After that, only an Admin can create users.
        var firstUser = await _users.FindOneAsync(_ => true);
        if (firstUser != null && !callerIsAdmin)
            throw new UnauthorizedAccessException("Only an Admin can create users.");

        if (await _users.FindOneAsync(u => u.Email == email) != null)
            throw new InvalidOperationException("This email is already registered.");

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Role = firstUser == null ? Role.Admin : request.Role,
            SchoolId = request.SchoolId ?? string.Empty
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        await _users.AddAsync(user);
        return ToDto(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var user = await _users.FindOneAsync(u => u.Email == email);

        if (user == null || !user.IsActive ||
            _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password ?? string.Empty)
                == PasswordVerificationResult.Failed)
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        return await IssueTokensAsync(user);
    }

    public async Task<AuthResponse> RefreshAsync(RefreshRequest request)
    {
        var token = request.RefreshToken ?? string.Empty;
        var user = await _users.FindOneAsync(u => u.RefreshTokens.Any(t => t.Token == token));
        var existing = user?.RefreshTokens.FirstOrDefault(t => t.Token == token);

        if (user == null || existing == null || !user.IsActive ||
            existing.IsRevoked || existing.ExpiresAt < DateTime.UtcNow)
        {
            throw new UnauthorizedAccessException("Invalid refresh token.");
        }

        existing.IsRevoked = true; // each refresh token can be used only once
        return await IssueTokensAsync(user);
    }

    public async Task LogoutAsync(string userId, string refreshToken)
    {
        var user = await _users.GetByIdAsync(userId);
        var token = user?.RefreshTokens.FirstOrDefault(t => t.Token == refreshToken);

        if (user != null && token != null)
        {
            token.IsRevoked = true;
            await _users.UpdateAsync(user.Id, user);
        }
    }

    private async Task<AuthResponse> IssueTokensAsync(User user)
    {
        user.RefreshTokens.RemoveAll(t => t.IsRevoked && t.ExpiresAt < DateTime.UtcNow);
        user.RefreshTokens.RemoveAll(t => t.ExpiresAt < DateTime.UtcNow);

        var refresh = _jwt.CreateRefreshToken();
        user.RefreshTokens.Add(refresh);
        user.UpdatedAt = DateTime.UtcNow;
        await _users.UpdateAsync(user.Id, user);

        var (accessToken, expiresAt) = _jwt.CreateAccessToken(user);
        return new AuthResponse(accessToken, refresh.Token, expiresAt, ToDto(user));
    }

    private static UserDto ToDto(User u) =>
        new(u.Id, u.FullName, u.Email, u.Role.ToString());
}