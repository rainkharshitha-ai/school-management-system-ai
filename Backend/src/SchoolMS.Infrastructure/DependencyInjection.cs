using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SchoolMS.Application;
using SchoolMS.Application.Auth;
using SchoolMS.Infrastructure.Auth;

namespace SchoolMS.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddSingleton<MongoDbContext>();

        services.AddScoped(
            typeof(IRepository<>),
            typeof(MongoRepository<>));

        services.AddSingleton<
            IDateTimeProvider,
            SystemDateTimeProvider>();

        services.AddSingleton(JwtSettings.FromConfiguration(configuration));
        services.AddSingleton<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IAuthService, AuthService>();

        return services;
    }
}