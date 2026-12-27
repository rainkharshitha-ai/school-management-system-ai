using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.People;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParentsController : ControllerBase
{
    private readonly IRepository<Parent> _parents;
    private readonly IRepository<Student> _students;

    public ParentsController(IRepository<Parent> parents, IRepository<Student> students)
    {
        _parents = parents;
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

        var result = await _parents.GetPagedAsync(
            p => p.SchoolId == schoolId && p.IsActive &&
                 (term == "" ||
                  p.FirstName.ToLower().Contains(term) ||
                  p.LastName.ToLower().Contains(term) ||
                  p.Phone.Contains(term)),
            page, pageSize);

        return Ok(result);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetById(string id)
    {
        var p = await _parents.GetByIdAsync(id);
        if (p == null || p.SchoolId != SchoolId) return NotFound();
        return Ok(p);
    }

    [HttpPost]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Create(ParentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FirstName))
            return BadRequest(new { message = "First name is required." });

        var parent = new Parent { SchoolId = SchoolId };
        Apply(parent, request);

        await _parents.AddAsync(parent);
        return CreatedAtAction(nameof(GetById), new { id = parent.Id }, parent);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Update(string id, ParentRequest request)
    {
        var parent = await _parents.GetByIdAsync(id);
        if (parent == null || parent.SchoolId != SchoolId) return NotFound();

        Apply(parent, request);
        parent.UpdatedAt = DateTime.UtcNow;

        await _parents.UpdateAsync(parent.Id, parent);
        return Ok(parent);
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Delete(string id)
    {
        var parent = await _parents.GetByIdAsync(id);
        if (parent == null || parent.SchoolId != SchoolId) return NotFound();

        parent.IsActive = false;
        parent.UpdatedAt = DateTime.UtcNow;
        await _parents.UpdateAsync(parent.Id, parent);
        return NoContent();
    }

    [HttpPost("{parentId}/students/{studentId}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> LinkStudent(string parentId, string studentId)
    {
        var parent = await _parents.GetByIdAsync(parentId);
        var student = await _students.GetByIdAsync(studentId);

        if (parent == null || parent.SchoolId != SchoolId ||
            student == null || student.SchoolId != SchoolId)
            return NotFound();

        if (!parent.StudentIds.Contains(studentId)) parent.StudentIds.Add(studentId);
        if (!student.ParentIds.Contains(parentId)) student.ParentIds.Add(parentId);

        await _parents.UpdateAsync(parent.Id, parent);
        await _students.UpdateAsync(student.Id, student);
        return Ok(new { message = "Parent linked to student." });
    }

    private static void Apply(Parent p, ParentRequest r)
    {
        p.FirstName = r.FirstName.Trim();
        p.LastName = r.LastName?.Trim() ?? string.Empty;
        p.Email = r.Email?.Trim() ?? string.Empty;
        p.Phone = r.Phone?.Trim() ?? string.Empty;
        p.UserId = r.UserId ?? string.Empty;
    }
}