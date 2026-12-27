namespace SchoolMS.Application.Students;

public record StudentRequest(
    string AdmissionNumber,
    string FirstName,
    string LastName,
    DateTime DateOfBirth,
    string Gender,
    string ClassName,
    string Section,
    List<string>? ParentIds);

public record StudentDto(
    string Id,
    string AdmissionNumber,
    string FirstName,
    string LastName,
    DateTime DateOfBirth,
    string Gender,
    string ClassName,
    string Section,
    List<string> ParentIds,
    bool IsActive);