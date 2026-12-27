using SchoolMS.Domain;

namespace SchoolMS.Application.Attendance;

public record AttendanceEntryRequest(string StudentId, AttendanceStatus Status);

public record MarkAttendanceRequest(
    string ClassId,
    DateTime Date,
    List<AttendanceEntryRequest> Entries);