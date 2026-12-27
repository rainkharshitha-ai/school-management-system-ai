using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace SchoolMS.Api.Hubs;

[Authorize]
public class AttendanceHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var schoolId = Context.User?.FindFirst("schoolId")?.Value;
        if (!string.IsNullOrEmpty(schoolId))
            await Groups.AddToGroupAsync(Context.ConnectionId, $"school-{schoolId}");

        await base.OnConnectedAsync();
    }
}