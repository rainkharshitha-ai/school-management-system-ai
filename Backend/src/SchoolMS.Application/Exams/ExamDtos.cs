namespace SchoolMS.Application.Exams;

public record ExamRequest(
    string Name,
    string ClassId,
    string? SubjectId,
    DateTime Date,
    decimal MaxMarks,
    decimal PassMarks);

public record ResultEntryRequest(
    string StudentId,
    decimal Marks,
    string? Remarks);

public record SaveResultsRequest(List<ResultEntryRequest> Entries);

public record ResultDto(
    string StudentId,
    string StudentName,
    decimal Marks,
    decimal MaxMarks,
    decimal Percentage,
    string Grade,
    bool Passed,
    string Remarks);