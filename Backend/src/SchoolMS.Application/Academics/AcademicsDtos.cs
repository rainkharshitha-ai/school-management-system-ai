namespace SchoolMS.Application.Academics;

public record ClassRequest(
    string Name,
    string Section,
    string AcademicYear,
    string? ClassTeacherId);

public record SubjectRequest(string Name, string Code);

public record AssignSubjectRequest(string SubjectId, string TeacherId);