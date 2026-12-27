using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Academics;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ClassesController : ControllerBase
{
    private readonly IRepository<SchoolClass> _classes;
    private readonly IRepository<Subject> _subjects;
    private readonly IRepository<Teacher> _teachers;

    public ClassesController(
        IRepository<SchoolClass> classes,
        IRepository<Subject> subjects,
        IRepository<Teacher> teachers)
    {
        _classes = classes;
        _subjects = subjects;
        _teachers = teachers;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        var schoolId = SchoolId;
        var result = await _classes.GetPagedAsync(
            c => c.SchoolId == schoolId && c.IsActive, page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetById(string id)
    {
        var c = await _classes.GetByIdAsync(id);
        if (c == null || c.SchoolId != SchoolId) return NotFound();
        return Ok(c);
    }

    [HttpPost]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Create(ClassRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { message = "Class name is required." });

        var schoolId = SchoolId;
        var name = request.Name.Trim();
        var section = request.Section?.Trim() ?? string.Empty;

        var exists = await _classes.FindOneAsync(
            c => c.SchoolId == schoolId && c.Name == name &&
                 c.Section == section && c.IsActive);
        if (exists != null)
            return Conflict(new { message = "This class and section already exist." });

        var schoolClass = new SchoolClass { SchoolId = schoolId };
        Apply(schoolClass, request);

        await _classes.AddAsync(schoolClass);
        return CreatedAtAction(nameof(GetById), new { id = schoolClass.Id }, schoolClass);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Update(string id, ClassRequest request)
    {
        var schoolClass = await _classes.GetByIdAsync(id);
        if (schoolClass == null || schoolClass.SchoolId != SchoolId) return NotFound();

        Apply(schoolClass, request);
        schoolClass.UpdatedAt = DateTime.UtcNow;

        await _classes.UpdateAsync(schoolClass.Id, schoolClass);
        return Ok(schoolClass);
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Delete(string id)
    {
        var schoolClass = await _classes.GetByIdAsync(id);
        if (schoolClass == null || schoolClass.SchoolId != SchoolId) return NotFound();

        schoolClass.IsActive = false;
        schoolClass.UpdatedAt = DateTime.UtcNow;
        await _classes.UpdateAsync(schoolClass.Id, schoolClass);
        return NoContent();
    }

    [HttpPost("{id}/subjects")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> AssignSubject(string id, AssignSubjectRequest request)
    {
        var schoolClass = await _classes.GetByIdAsync(id);
        if (schoolClass == null || schoolClass.SchoolId != SchoolId) return NotFound();

        var subject = await _subjects.GetByIdAsync(request.SubjectId);
        if (subject == null || subject.SchoolId != SchoolId)
            return BadRequest(new { message = "Subject not found." });

        var teacher = await _teachers.GetByIdAsync(request.TeacherId);
        if (teacher == null || teacher.SchoolId != SchoolId)
            return BadRequest(new { message = "Teacher not found." });

        var existing = schoolClass.Subjects.FirstOrDefault(s => s.SubjectId == request.SubjectId);
        if (existing != null)
            existing.TeacherId = request.TeacherId;
        else
            schoolClass.Subjects.Add(new ClassSubject
            {
                SubjectId = request.SubjectId,
                TeacherId = request.TeacherId
            });

        schoolClass.UpdatedAt = DateTime.UtcNow;
        await _classes.UpdateAsync(schoolClass.Id, schoolClass);
        return Ok(schoolClass);
    }

    private static void Apply(SchoolClass c, ClassRequest r)
    {
        c.Name = r.Name.Trim();
        c.Section = r.Section?.Trim() ?? string.Empty;
        c.AcademicYear = r.AcademicYear?.Trim() ?? string.Empty;
        c.ClassTeacherId = r.ClassTeacherId ?? string.Empty;
    }
}