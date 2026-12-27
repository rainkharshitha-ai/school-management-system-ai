namespace SchoolMS.Application.People;

public record TeacherRequest(
    string EmployeeNumber,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    List<string>? Subjects,
    string? UserId);

public record ParentRequest(
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string? UserId);