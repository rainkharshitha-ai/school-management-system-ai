using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Assignments;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Principal,Teacher")]
public class HomeworkController : ControllerBase
{
    private readonly IRepository<Homework> _homework;
    private readonly IRepository<SchoolClass> _classes;
    private readonly IRepository<Subject> _subjects;
    private readonly IRepository<Student> _students;

    public HomeworkController(
        IRepository<Homework> homework,
        IRepository<SchoolClass> classes,
        IRepository<Subject> subjects,
        IRepository<Student> students)
    {
        _homework = homework;
        _classes = classes;
        _subjects = subjects;
        _students = students;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

    private async Task<List<Student>> ClassStudents(SchoolClass c)
    {
        var schoolId = c.SchoolId;
        var name = c.Name;
        var section = c.Section;

        var page = await _students.GetPagedAsync(
            s => s.SchoolId == schoolId && s.IsActive &&
                 s.ClassName == name && s.Section == section,
            1, 100);

        return page.Items;
    }

    private static string StatusOf(HomeworkSubmission? sub)
    {
        if (sub == null) return "NotSubmitted";
        if (sub.Marks != null) return "Graded";
        return sub.IsLate ? "Late" : "Submitted";
    }

    // List homework (all, or for one class)
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? classId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var schoolId = SchoolId;
        var cid = classId ?? string.Empty;

        var result = await _homework.GetPagedAsync(
            h => h.SchoolId == schoolId && h.IsActive && (cid == "" || h.ClassId == cid),
            page, pageSize);

        var classCache = new Dictionary<string, SchoolClass?>();
        var countCache = new Dictionary<string, int>();
        var items = new List<HomeworkListDto>();

        foreach (var h in result.Items)
        {
            if (!classCache.TryGetValue(h.ClassId, out var cls))
            {
                cls = await _classes.GetByIdAsync(h.ClassId);
                classCache[h.ClassId] = cls;
                if (cls != null)
                    countCache[h.ClassId] = (await ClassStudents(cls)).Count;
            }

            var total = countCache.TryGetValue(h.ClassId, out var t) ? t : 0;
            var className = cls == null ? "Unknown" : $"{cls.Name} - {cls.Section}";

            items.Add(new HomeworkListDto(
                h.Id, h.ClassId, className, h.SubjectId, h.Title, h.DueDate, h.MaxMarks,
                total, h.Submissions.Count, h.Submissions.Count(s => s.Marks != null)));
        }

        return Ok(new PagedResult<HomeworkListDto>
        {
            Items = items,
            PageNumber = result.PageNumber,
            PageSize = result.PageSize,
            TotalCount = result.TotalCount
        });
    }

    // One homework with the status of every student in the class
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var h = await _homework.GetByIdAsync(id);
        if (h == null || h.SchoolId != SchoolId) return NotFound();

        var cls = await _classes.GetByIdAsync(h.ClassId);
        var students = cls == null ? new List<Student>() : await ClassStudents(cls);

        var rows = students
            .OrderBy(s => s.FirstName)
            .Select(s =>
            {
                var sub = h.Submissions.FirstOrDefault(x => x.StudentId == s.Id);
                return new StudentHomeworkStatusDto(
                    s.Id,
                    $"{s.FirstName} {s.LastName}".Trim(),
                    StatusOf(sub),
                    sub?.SubmittedOn,
                    sub?.Text ?? string.Empty,
                    sub?.Marks,
                    sub?.Feedback ?? string.Empty);
            })
            .ToList();

        return Ok(new HomeworkDetailDto(
            h.Id,
            cls == null ? "Unknown" : $"{cls.Name} - {cls.Section}",
            h.Title, h.Description, h.DueDate, h.MaxMarks, rows));
    }

    // Assign homework to a class
    [HttpPost]
    public async Task<IActionResult> Create(HomeworkRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Title is required." });

        if (request.MaxMarks <= 0)
            return BadRequest(new { message = "Maximum marks must be more than 0." });

        var schoolId = SchoolId;

        var cls = await _classes.GetByIdAsync(request.ClassId);
        if (cls == null || cls.SchoolId != schoolId)
            return BadRequest(new { message = "Class not found." });

        var subjectId = request.SubjectId ?? string.Empty;
        if (subjectId != "")
        {
            var subject = await _subjects.GetByIdAsync(subjectId);
            if (subject == null || subject.SchoolId != schoolId)
                return BadRequest(new { message = "Subject not found." });
        }

        var homework = new Homework
        {
            SchoolId = schoolId,
            ClassId = request.ClassId,
            SubjectId = subjectId,
            Title = request.Title.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            DueDate = DateTime.SpecifyKind(request.DueDate.Date, DateTimeKind.Utc),
            MaxMarks = request.MaxMarks,
            AssignedByUserId = UserId
        };

        await _homework.AddAsync(homework);
        return Ok(homework);
    }

    // Record that a student handed in the homework
    [HttpPost("{id}/submissions")]
    public async Task<IActionResult> Submit(string id, SubmitRequest request)
    {
        var schoolId = SchoolId;

        var h = await _homework.GetByIdAsync(id);
        if (h == null || h.SchoolId != schoolId) return NotFound();

        var student = await _students.GetByIdAsync(request.StudentId);
        if (student == null || student.SchoolId != schoolId)
            return BadRequest(new { message = "Student not found." });

        var cls = await _classes.GetByIdAsync(h.ClassId);
        if (cls == null || student.ClassName != cls.Name || student.Section != cls.Section)
            return BadRequest(new { message = "This student is not in the class of this homework." });

        var late = DateTime.UtcNow.Date > h.DueDate.Date;
        var existing = h.Submissions.FirstOrDefault(s => s.StudentId == request.StudentId);

        if (existing == null)
        {
            h.Submissions.Add(new HomeworkSubmission
            {
                StudentId = request.StudentId,
                Text = request.Text?.Trim() ?? string.Empty,
                SubmittedOn = DateTime.UtcNow,
                IsLate = late
            });
        }
        else
        {
            // handing in again replaces the old work and clears the old grade
            existing.Text = request.Text?.Trim() ?? string.Empty;
            existing.SubmittedOn = DateTime.UtcNow;
            existing.IsLate = late;
            existing.Marks = null;
            existing.Feedback = string.Empty;
            existing.GradedOn = null;
            existing.GradedByUserId = string.Empty;
        }

        h.UpdatedAt = DateTime.UtcNow;
        await _homework.UpdateAsync(h.Id, h);
        return Ok(new { message = late ? "Submitted (late)." : "Submitted." });
    }

    // Give marks and feedback
    [HttpPost("{id}/grade")]
    public async Task<IActionResult> Grade(string id, GradeRequest request)
    {
        var h = await _homework.GetByIdAsync(id);
        if (h == null || h.SchoolId != SchoolId) return NotFound();

        var sub = h.Submissions.FirstOrDefault(s => s.StudentId == request.StudentId);
        if (sub == null)
            return BadRequest(new { message = "This student has not submitted yet." });

        if (request.Marks < 0 || request.Marks > h.MaxMarks)
            return BadRequest(new { message = $"Marks must be between 0 and {h.MaxMarks}." });

        sub.Marks = request.Marks;
        sub.Feedback = request.Feedback?.Trim() ?? string.Empty;
        sub.GradedByUserId = UserId;
        sub.GradedOn = DateTime.UtcNow;

        h.UpdatedAt = DateTime.UtcNow;
        await _homework.UpdateAsync(h.Id, h);

        return Ok(new { studentId = sub.StudentId, marks = sub.Marks, feedback = sub.Feedback });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var h = await _homework.GetByIdAsync(id);
        if (h == null || h.SchoolId != SchoolId) return NotFound();

        var isManager = User.IsInRole("Admin") || User.IsInRole("Principal");
        if (!isManager && h.AssignedByUserId != UserId)
            return StatusCode(403, new { message = "Only the teacher who assigned it can delete it." });

        h.IsActive = false;
        h.UpdatedAt = DateTime.UtcNow;
        await _homework.UpdateAsync(h.Id, h);
        return NoContent();
    }
}