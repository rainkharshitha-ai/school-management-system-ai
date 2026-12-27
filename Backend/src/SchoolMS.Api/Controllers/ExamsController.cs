using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Exams;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Principal,Teacher")]
public class ExamsController : ControllerBase
{
    private readonly IRepository<Exam> _exams;
    private readonly IRepository<ExamResult> _results;
    private readonly IRepository<SchoolClass> _classes;
    private readonly IRepository<Subject> _subjects;
    private readonly IRepository<Student> _students;

    public ExamsController(
        IRepository<Exam> exams,
        IRepository<ExamResult> results,
        IRepository<SchoolClass> classes,
        IRepository<Subject> subjects,
        IRepository<Student> students)
    {
        _exams = exams;
        _results = results;
        _classes = classes;
        _subjects = subjects;
        _students = students;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    private static string GradeOf(decimal percent) =>
        percent >= 90 ? "A+" :
        percent >= 80 ? "A" :
        percent >= 70 ? "B" :
        percent >= 60 ? "C" :
        percent >= 50 ? "D" : "F";

    private static decimal PercentOf(decimal marks, decimal max) =>
        max <= 0 ? 0 : Math.Round(marks / max * 100, 1);

    // List exams (all, or for one class)
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? classId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var schoolId = SchoolId;
        var cid = classId ?? string.Empty;

        var result = await _exams.GetPagedAsync(
            e => e.SchoolId == schoolId && e.IsActive && (cid == "" || e.ClassId == cid),
            page, pageSize);

        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var exam = await _exams.GetByIdAsync(id);
        if (exam == null || exam.SchoolId != SchoolId) return NotFound();
        return Ok(exam);
    }

    [HttpPost]
    public async Task<IActionResult> Create(ExamRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { message = "Exam name is required." });

        if (request.MaxMarks <= 0)
            return BadRequest(new { message = "Maximum marks must be more than 0." });

        if (request.PassMarks < 0 || request.PassMarks > request.MaxMarks)
            return BadRequest(new { message = "Pass marks must be between 0 and maximum marks." });

        var schoolId = SchoolId;

        var schoolClass = await _classes.GetByIdAsync(request.ClassId);
        if (schoolClass == null || schoolClass.SchoolId != schoolId)
            return BadRequest(new { message = "Class not found." });

        var subjectId = request.SubjectId ?? string.Empty;
        if (subjectId != "")
        {
            var subject = await _subjects.GetByIdAsync(subjectId);
            if (subject == null || subject.SchoolId != schoolId)
                return BadRequest(new { message = "Subject not found." });
        }

        var exam = new Exam
        {
            SchoolId = schoolId,
            Name = request.Name.Trim(),
            ClassId = request.ClassId,
            SubjectId = subjectId,
            Date = DateTime.SpecifyKind(request.Date.Date, DateTimeKind.Utc),
            MaxMarks = request.MaxMarks,
            PassMarks = request.PassMarks
        };

        await _exams.AddAsync(exam);
        return Ok(exam);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,Principal")]
    public async Task<IActionResult> Delete(string id)
    {
        var exam = await _exams.GetByIdAsync(id);
        if (exam == null || exam.SchoolId != SchoolId) return NotFound();

        exam.IsActive = false;
        exam.UpdatedAt = DateTime.UtcNow;
        await _exams.UpdateAsync(exam.Id, exam);
        return NoContent();
    }

    // Enter or change marks for many students at once
    [HttpPost("{id}/results")]
    public async Task<IActionResult> SaveResults(string id, SaveResultsRequest request)
    {
        var schoolId = SchoolId;

        var exam = await _exams.GetByIdAsync(id);
        if (exam == null || exam.SchoolId != schoolId) return NotFound();

        if (request.Entries == null || request.Entries.Count == 0)
            return BadRequest(new { message = "Add at least one student." });

        var entries = request.Entries
            .GroupBy(e => e.StudentId)
            .Select(g => g.Last())
            .ToList();

        foreach (var entry in entries)
        {
            if (entry.Marks < 0 || entry.Marks > exam.MaxMarks)
                return BadRequest(new { message = $"Marks must be between 0 and {exam.MaxMarks}." });

            var student = await _students.GetByIdAsync(entry.StudentId);
            if (student == null || student.SchoolId != schoolId)
                return BadRequest(new { message = $"Student not found: {entry.StudentId}" });
        }

        var examId = exam.Id;
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

        foreach (var entry in entries)
        {
            var studentId = entry.StudentId;

            var existing = await _results.FindOneAsync(
                r => r.SchoolId == schoolId && r.ExamId == examId && r.StudentId == studentId);

            if (existing == null)
            {
                await _results.AddAsync(new ExamResult
                {
                    SchoolId = schoolId,
                    ExamId = examId,
                    StudentId = studentId,
                    MarksObtained = entry.Marks,
                    Remarks = entry.Remarks?.Trim() ?? string.Empty,
                    EnteredByUserId = userId
                });
            }
            else
            {
                existing.MarksObtained = entry.Marks;
                existing.Remarks = entry.Remarks?.Trim() ?? string.Empty;
                existing.EnteredByUserId = userId;
                existing.UpdatedAt = DateTime.UtcNow;
                await _results.UpdateAsync(existing.Id, existing);
            }
        }

        return Ok(new { saved = entries.Count });
    }

    // See all marks of one exam
    [HttpGet("{id}/results")]
    public async Task<IActionResult> GetResults(string id)
    {
        var schoolId = SchoolId;

        var exam = await _exams.GetByIdAsync(id);
        if (exam == null || exam.SchoolId != schoolId) return NotFound();

        var examId = exam.Id;
        var page = await _results.GetPagedAsync(
            r => r.SchoolId == schoolId && r.ExamId == examId, 1, 100);

        var list = new List<ResultDto>();
        foreach (var r in page.Items)
        {
            var student = await _students.GetByIdAsync(r.StudentId);
            var name = student == null
                ? "Unknown"
                : $"{student.FirstName} {student.LastName}".Trim();
            var percent = PercentOf(r.MarksObtained, exam.MaxMarks);

            list.Add(new ResultDto(
                r.StudentId, name, r.MarksObtained, exam.MaxMarks,
                percent, GradeOf(percent), r.MarksObtained >= exam.PassMarks, r.Remarks));
        }

        return Ok(list.OrderByDescending(x => x.Marks));
    }

    // Report card data for one student
    [HttpGet("student/{studentId}/report")]
    public async Task<IActionResult> StudentReport(string studentId)
    {
        var schoolId = SchoolId;

        var student = await _students.GetByIdAsync(studentId);
        if (student == null || student.SchoolId != schoolId) return NotFound();

        var page = await _results.GetPagedAsync(
            r => r.SchoolId == schoolId && r.StudentId == studentId, 1, 100);

        var rows = new List<object>();
        decimal totalPercent = 0;

        foreach (var r in page.Items)
        {
            var exam = await _exams.GetByIdAsync(r.ExamId);
            if (exam == null || !exam.IsActive) continue;

            var percent = PercentOf(r.MarksObtained, exam.MaxMarks);
            totalPercent += percent;

            rows.Add(new
            {
                examId = exam.Id,
                examName = exam.Name,
                date = exam.Date,
                marks = r.MarksObtained,
                maxMarks = exam.MaxMarks,
                percentage = percent,
                grade = GradeOf(percent),
                passed = r.MarksObtained >= exam.PassMarks,
                remarks = r.Remarks
            });
        }

        return Ok(new
        {
            studentId,
            studentName = $"{student.FirstName} {student.LastName}".Trim(),
            exams = rows,
            averagePercentage = rows.Count == 0 ? 0 : Math.Round(totalPercent / rows.Count, 1)
        });
    }
}