using Microsoft.Extensions.Configuration;

namespace SchoolMS.Infrastructure.Auth;

public class JwtSettings
{
    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 30;
    public int RefreshTokenDays { get; set; } = 7;

    public static JwtSettings FromConfiguration(IConfiguration c)
    {
        var settings = new JwtSettings
        {
            Secret = c["Jwt:Secret"] ?? string.Empty,
            Issuer = c["Jwt:Issuer"] ?? string.Empty,
            Audience = c["Jwt:Audience"] ?? string.Empty,
            AccessTokenMinutes = int.TryParse(c["Jwt:AccessTokenMinutes"], out var a) ? a : 30,
            RefreshTokenDays = int.TryParse(c["Jwt:RefreshTokenDays"], out var d) ? d : 7
        };

        if (settings.Secret.Length < 32)
            throw new InvalidOperationException("Jwt:Secret must be at least 32 characters.");

        return settings;
    }
}