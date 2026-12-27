namespace SchoolMS.Application;

public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
}