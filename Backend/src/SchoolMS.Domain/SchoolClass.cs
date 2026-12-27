namespace SchoolMS.Domain;

public class ClassSubject
{
    public string SubjectId { get; set; } = string.Empty;
    public string TeacherId { get; set; } = string.Empty;
}

public class SchoolClass : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Section { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string ClassTeacherId { get; set; } = string.Empty;
    public List<ClassSubject> Subjects { get; set; } = new();
    public bool IsActive { get; set; } = true;
}