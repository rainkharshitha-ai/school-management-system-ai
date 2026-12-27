using SchoolMS.Domain;

namespace SchoolMS.Application.Auth;

public record RegisterRequest(string FullName, string Email, string Password, Role Role, string SchoolId);
public record LoginRequest(string Email, string Password);
public record RefreshRequest(string RefreshToken);
public record LogoutRequest(string RefreshToken);

public record UserDto(string Id, string FullName, string Email, string Role);

public record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UserDto User);