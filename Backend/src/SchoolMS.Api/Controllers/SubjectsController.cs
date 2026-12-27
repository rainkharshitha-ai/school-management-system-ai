using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Academics;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SubjectsController : ControllerBase
{
    private readonly IRepository<Subject> _subjects;

    public SubjectsController(IRepository<Subject> subjects)
    {
        _subjects = subjects;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Roles = "Admin,Principal,Teacher")]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        var schoolId = SchoolId;
        var result = await _subjects.GetPagedAsync(
            s => s.SchoolId == schoolId && s.IsActive, page, pageSize);
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Create(SubjectRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { message = "Subject name is required." });

        var schoolId = SchoolId;
        var name = request.Name.Trim();

        var exists = await _subjects.FindOneAsync(
            s => s.SchoolId == schoolId && s.Name == name && s.IsActive);
        if (exists != null)
            return Conflict(new { message = "This subject already exists." });

        var subject = new Subject
        {
            SchoolId = schoolId,
            Name = name,
            Code = request.Code?.Trim() ?? string.Empty
        };

        await _subjects.AddAsync(subject);
        return Ok(subject);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Update(string id, SubjectRequest request)
    {
        var subject = await _subjects.GetByIdAsync(id);
        if (subject == null || subject.SchoolId != SchoolId) return NotFound();

        subject.Name = request.Name.Trim();
        subject.Code = request.Code?.Trim() ?? string.Empty;
        subject.UpdatedAt = DateTime.UtcNow;

        await _subjects.UpdateAsync(subject.Id, subject);
        return Ok(subject);
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "CanManageStudents")]
    public async Task<IActionResult> Delete(string id)
    {
        var subject = await _subjects.GetByIdAsync(id);
        if (subject == null || subject.SchoolId != SchoolId) return NotFound();

        subject.IsActive = false;
        subject.UpdatedAt = DateTime.UtcNow;
        await _subjects.UpdateAsync(subject.Id, subject);
        return NoContent();
    }
}