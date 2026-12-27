namespace SchoolMS.Domain;

public class Student : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string AdmissionNumber { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public DateTime DateOfBirth { get; set; }
    public string Gender { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string Section { get; set; } = string.Empty;
    public List<string> ParentIds { get; set; } = new();
    public bool IsActive { get; set; } = true;
}