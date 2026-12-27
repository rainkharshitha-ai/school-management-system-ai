using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Auth;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "CanManageUsers")]
public class UsersController : ControllerBase
{
    private readonly IRepository<User> _users;
    private readonly IAuthService _auth;

    public UsersController(IRepository<User> users, IAuthService auth)
    {
        _users = users;
        _auth = auth;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await _users.GetAllAsync();
        return Ok(users.Select(u =>
            new UserDto(u.Id, u.FullName, u.Email, u.Role.ToString())));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var u = await _users.GetByIdAsync(id);
        if (u == null) return NotFound();
        return Ok(new UserDto(u.Id, u.FullName, u.Email, u.Role.ToString()));
    }

    [HttpPost]
    public async Task<IActionResult> Create(RegisterRequest request)
    {
        try { return Ok(await _auth.RegisterAsync(request, true)); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("{id}/deactivate")]
    public async Task<IActionResult> Deactivate(string id)
    {
        var u = await _users.GetByIdAsync(id);
        if (u == null) return NotFound();

        u.IsActive = false;
        u.UpdatedAt = DateTime.UtcNow;
        await _users.UpdateAsync(u.Id, u);
        return NoContent();
    }
}