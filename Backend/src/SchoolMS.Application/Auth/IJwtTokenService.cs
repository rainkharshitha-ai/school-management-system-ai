using SchoolMS.Domain;

namespace SchoolMS.Application.Auth;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAt) CreateAccessToken(User user);
    RefreshToken CreateRefreshToken();
}