namespace SchoolMS.Domain;

public class AttendanceEntry
{
    public string StudentId { get; set; } = string.Empty;
    public AttendanceStatus Status { get; set; }
}

public class AttendanceRecord : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public string MarkedByUserId { get; set; } = string.Empty;
    public List<AttendanceEntry> Entries { get; set; } = new();
}