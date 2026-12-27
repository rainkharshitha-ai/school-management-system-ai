using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.People;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TeachersController : ControllerBase
{
    private readonly IRepository<Teacher> _teachers;

    public TeachersController(IRepository<Teacher> teachers)
    {
        _teachers = teachers;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Roles = "Admin,Principal")]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var schoolId = SchoolId;
        var term = (search ?? string.Empty).Trim().ToLower();

        var result = await _teachers.GetPagedAsync(
            t => t.SchoolId == schoolId && t.IsActive &&
                 (term == "" ||
                  t.FirstName.ToLower().Contains(term) ||
                  t.LastName.ToLower().Contains(term) ||
                  t.EmployeeNumber.ToLower().Contains(term)),
            page, pageSize);

        return Ok(result);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Principal")]
    public async Task<IActionResult> GetById(string id)
    {
        var t = await _teachers.GetByIdAsync(id);
        if (t == null || t.SchoolId != SchoolId) return NotFound();
        return Ok(t);
    }

    [HttpPost]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Create(TeacherRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FirstName) ||
            string.IsNullOrWhiteSpace(request.EmployeeNumber))
            return BadRequest(new { message = "First name and employee number are required." });

        var schoolId = SchoolId;
        var number = request.EmployeeNumber.Trim();

        var exists = await _teachers.FindOneAsync(
            t => t.SchoolId == schoolId && t.EmployeeNumber == number);
        if (exists != null)
            return Conflict(new { message = "This employee number already exists." });

        var teacher = new Teacher { SchoolId = schoolId };
        Apply(teacher, request);

        await _teachers.AddAsync(teacher);
        return CreatedAtAction(nameof(GetById), new { id = teacher.Id }, teacher);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Update(string id, TeacherRequest request)
    {
        var teacher = await _teachers.GetByIdAsync(id);
        if (teacher == null || teacher.SchoolId != SchoolId) return NotFound();

        Apply(teacher, request);
        teacher.UpdatedAt = DateTime.UtcNow;

        await _teachers.UpdateAsync(teacher.Id, teacher);
        return Ok(teacher);
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Delete(string id)
    {
        var teacher = await _teachers.GetByIdAsync(id);
        if (teacher == null || teacher.SchoolId != SchoolId) return NotFound();

        teacher.IsActive = false;
        teacher.UpdatedAt = DateTime.UtcNow;
        await _teachers.UpdateAsync(teacher.Id, teacher);
        return NoContent();
    }

    private static void Apply(Teacher t, TeacherRequest r)
    {
        t.EmployeeNumber = r.EmployeeNumber.Trim();
        t.FirstName = r.FirstName.Trim();
        t.LastName = r.LastName?.Trim() ?? string.Empty;
        t.Email = r.Email?.Trim() ?? string.Empty;
        t.Phone = r.Phone?.Trim() ?? string.Empty;
        t.Subjects = r.Subjects ?? new List<string>();
        t.UserId = r.UserId ?? string.Empty;
    }
}