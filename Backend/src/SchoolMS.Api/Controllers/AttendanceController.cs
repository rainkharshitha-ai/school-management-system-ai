using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SchoolMS.Api.Hubs;
using SchoolMS.Application;
using SchoolMS.Application.Attendance;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AttendanceController : ControllerBase
{
    private readonly IRepository<AttendanceRecord> _attendance;
    private readonly IRepository<SchoolClass> _classes;
    private readonly IRepository<Student> _students;
    private readonly IHubContext<AttendanceHub> _hub;

    public AttendanceController(
        IRepository<AttendanceRecord> attendance,
        IRepository<SchoolClass> classes,
        IRepository<Student> students,
        IHubContext<AttendanceHub> hub)
    {
        _attendance = attendance;
        _classes = classes;
        _students = students;
        _hub = hub;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    private static DateTime OnlyDate(DateTime d) =>
        DateTime.SpecifyKind(d.Date, DateTimeKind.Utc);

    // Mark (or change) attendance for one class on one day
    [HttpPost("mark")]
    [Authorize(Policy = "CanMarkAttendance")]
    public async Task<IActionResult> Mark(MarkAttendanceRequest request)
    {
        var schoolId = SchoolId;

        if (request.Entries == null || request.Entries.Count == 0)
            return BadRequest(new { message = "Add at least one student." });

        var schoolClass = await _classes.GetByIdAsync(request.ClassId);
        if (schoolClass == null || schoolClass.SchoolId != schoolId)
            return BadRequest(new { message = "Class not found." });

        // keep one entry per student (the last one wins)
        var entries = request.Entries
            .GroupBy(e => e.StudentId)
            .Select(g => g.Last())
            .ToList();

        foreach (var e in entries)
        {
            var student = await _students.GetByIdAsync(e.StudentId);
            if (student == null || student.SchoolId != schoolId)
                return BadRequest(new { message = $"Student not found: {e.StudentId}" });
        }

        var date = OnlyDate(request.Date);
        var classId = request.ClassId;
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

        var record = await _attendance.FindOneAsync(
            a => a.SchoolId == schoolId && a.ClassId == classId && a.Date == date);

        var newEntries = entries
            .Select(e => new AttendanceEntry { StudentId = e.StudentId, Status = e.Status })
            .ToList();

        if (record == null)
        {
            record = new AttendanceRecord
            {
                SchoolId = schoolId,
                ClassId = classId,
                Date = date,
                MarkedByUserId = userId,
                Entries = newEntries
            };
            await _attendance.AddAsync(record);
        }
        else
        {
            record.Entries = newEntries;
            record.MarkedByUserId = userId;
            record.UpdatedAt = DateTime.UtcNow;
            await _attendance.UpdateAsync(record.Id, record);
        }

        // live update to everyone connected from this school
        await _hub.Clients.Group($"school-{schoolId}").SendAsync("AttendanceMarked", new
        {
            classId,
            date,
            total = newEntries.Count,
            present = newEntries.Count(x => x.Status == AttendanceStatus.Present),
            absent = newEntries.Count(x => x.Status == AttendanceStatus.Absent)
        });

        return Ok(record);
    }

    // See attendance of a class on a day
    [HttpGet]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetForClass(
        [FromQuery] string classId, [FromQuery] DateTime date)
    {
        var schoolId = SchoolId;
        var day = OnlyDate(date);

        var record = await _attendance.FindOneAsync(
            a => a.SchoolId == schoolId && a.ClassId == classId && a.Date == day);

        if (record == null)
            return NotFound(new { message = "No attendance marked for this class on this date." });

        return Ok(record);
    }

    // Summary for one student
    [HttpGet("student/{studentId}/summary")]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> StudentSummary(string studentId)
    {
        var schoolId = SchoolId;

        var student = await _students.GetByIdAsync(studentId);
        if (student == null || student.SchoolId != schoolId) return NotFound();

        var records = await _attendance.GetPagedAsync(
            a => a.SchoolId == schoolId && a.Entries.Any(e => e.StudentId == studentId),
            1, 100);

        var statuses = records.Items
            .Select(r => r.Entries.First(e => e.StudentId == studentId).Status)
            .ToList();

        var total = statuses.Count;
        var attended = statuses.Count(s =>
            s == AttendanceStatus.Present || s == AttendanceStatus.Late);

        return Ok(new
        {
            studentId,
            totalDays = total,
            present = statuses.Count(s => s == AttendanceStatus.Present),
            absent = statuses.Count(s => s == AttendanceStatus.Absent),
            late = statuses.Count(s => s == AttendanceStatus.Late),
            halfDay = statuses.Count(s => s == AttendanceStatus.HalfDay),
            leave = statuses.Count(s => s == AttendanceStatus.Leave),
            attendancePercentage = total == 0 ? 0 : Math.Round(attended * 100.0 / total, 1)
        });
    }
}