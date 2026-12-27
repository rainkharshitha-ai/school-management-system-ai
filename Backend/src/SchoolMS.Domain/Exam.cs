namespace SchoolMS.Domain;

public class Exam : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public decimal MaxMarks { get; set; }
    public decimal PassMarks { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ExamResult : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string ExamId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public decimal MarksObtained { get; set; }
    public string Remarks { get; set; } = string.Empty;
    public string EnteredByUserId { get; set; } = string.Empty;
}