namespace SchoolMS.Domain;

public class Teacher : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string EmployeeNumber { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public List<string> Subjects { get; set; } = new();
    public bool IsActive { get; set; } = true;
}