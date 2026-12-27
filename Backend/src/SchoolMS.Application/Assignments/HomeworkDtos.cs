namespace SchoolMS.Application.Assignments;

public record HomeworkRequest(
    string ClassId,
    string? SubjectId,
    string Title,
    string? Description,
    DateTime DueDate,
    decimal MaxMarks);

public record SubmitRequest(string StudentId, string? Text);

public record GradeRequest(string StudentId, decimal Marks, string? Feedback);

public record HomeworkListDto(
    string Id,
    string ClassId,
    string ClassName,
    string SubjectId,
    string Title,
    DateTime DueDate,
    decimal MaxMarks,
    int TotalStudents,
    int Submitted,
    int Graded);

public record StudentHomeworkStatusDto(
    string StudentId,
    string StudentName,
    string Status,
    DateTime? SubmittedOn,
    string Text,
    decimal? Marks,
    string Feedback);

public record HomeworkDetailDto(
    string Id,
    string ClassName,
    string Title,
    string Description,
    DateTime DueDate,
    decimal MaxMarks,
    List<StudentHomeworkStatusDto> Students);