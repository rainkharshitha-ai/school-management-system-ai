using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Students;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StudentsController : ControllerBase
{
    private readonly IRepository<Student> _students;

    public StudentsController(IRepository<Student> students)
    {
        _students = students;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var schoolId = SchoolId;
        var term = (search ?? string.Empty).Trim().ToLower();

        var result = await _students.GetPagedAsync(
            s => s.SchoolId == schoolId && s.IsActive &&
                 (term == "" ||
                  s.FirstName.ToLower().Contains(term) ||
                  s.LastName.ToLower().Contains(term) ||
                  s.AdmissionNumber.ToLower().Contains(term)),
            page, pageSize);

        return Ok(new PagedResult<StudentDto>
        {
            Items = result.Items.Select(ToDto).ToList(),
            PageNumber = result.PageNumber,
            PageSize = result.PageSize,
            TotalCount = result.TotalCount
        });
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetById(string id)
    {
        var s = await _students.GetByIdAsync(id);
        if (s == null || s.SchoolId != SchoolId) return NotFound();
        return Ok(ToDto(s));
    }

    [HttpPost]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Create(StudentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FirstName) ||
            string.IsNullOrWhiteSpace(request.AdmissionNumber))
            return BadRequest(new { message = "First name and admission number are required." });

        var schoolId = SchoolId;
        var number = request.AdmissionNumber.Trim();

        var exists = await _students.FindOneAsync(
            s => s.SchoolId == schoolId && s.AdmissionNumber == number);
        if (exists != null)
            return Conflict(new { message = "This admission number already exists." });

        var student = new Student { SchoolId = schoolId };
        Apply(student, request);

        await _students.AddAsync(student);
        return CreatedAtAction(nameof(GetById), new { id = student.Id }, ToDto(student));
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Update(string id, StudentRequest request)
    {
        var student = await _students.GetByIdAsync(id);
        if (student == null || student.SchoolId != SchoolId) return NotFound();

        Apply(student, request);
        student.UpdatedAt = DateTime.UtcNow;

        await _students.UpdateAsync(student.Id, student);
        return Ok(ToDto(student));
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Delete(string id)
    {
        var student = await _students.GetByIdAsync(id);
        if (student == null || student.SchoolId != SchoolId) return NotFound();

        student.IsActive = false;
        student.UpdatedAt = DateTime.UtcNow;
        await _students.UpdateAsync(student.Id, student);
        return NoContent();
    }

    private static void Apply(Student s, StudentRequest r)
    {
        s.AdmissionNumber = r.AdmissionNumber.Trim();
        s.FirstName = r.FirstName.Trim();
        s.LastName = r.LastName?.Trim() ?? string.Empty;
        s.DateOfBirth = r.DateOfBirth;
        s.Gender = r.Gender ?? string.Empty;
        s.ClassName = r.ClassName ?? string.Empty;
        s.Section = r.Section ?? string.Empty;
        s.ParentIds = r.ParentIds ?? new List<string>();
    }

    private static StudentDto ToDto(Student s) => new(
        s.Id, s.AdmissionNumber, s.FirstName, s.LastName, s.DateOfBirth,
        s.Gender, s.ClassName, s.Section, s.ParentIds, s.IsActive);
}