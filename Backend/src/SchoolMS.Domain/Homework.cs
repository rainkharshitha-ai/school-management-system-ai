namespace SchoolMS.Domain;

public class HomeworkSubmission
{
    public string StudentId { get; set; } = string.Empty;
    public DateTime SubmittedOn { get; set; } = DateTime.UtcNow;
    public bool IsLate { get; set; }
    public string Text { get; set; } = string.Empty;
    public decimal? Marks { get; set; }
    public string Feedback { get; set; } = string.Empty;
    public string GradedByUserId { get; set; } = string.Empty;
    public DateTime? GradedOn { get; set; }
}

public class Homework : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime DueDate { get; set; }
    public decimal MaxMarks { get; set; } = 10;
    public string AssignedByUserId { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public List<HomeworkSubmission> Submissions { get; set; } = new();
}