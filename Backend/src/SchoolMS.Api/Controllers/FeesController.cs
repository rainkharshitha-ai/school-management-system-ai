using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolMS.Application;
using SchoolMS.Application.Fees;
using SchoolMS.Domain;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "CanManageFees")]
public class FeesController : ControllerBase
{
    private readonly IRepository<FeeInvoice> _invoices;
    private readonly IRepository<Student> _students;

    public FeesController(
        IRepository<FeeInvoice> invoices,
        IRepository<Student> students)
    {
        _invoices = invoices;
        _students = students;
    }

    private string SchoolId => User.FindFirst("schoolId")?.Value ?? string.Empty;

    private static decimal Paid(FeeInvoice i) => i.Payments.Sum(p => p.Amount);

    private static FeeStatus StatusOf(FeeInvoice i)
    {
        if (i.Status == FeeStatus.Cancelled) return FeeStatus.Cancelled;

        var paid = Paid(i);
        if (paid >= i.Amount) return FeeStatus.Paid;
        if (paid > 0) return FeeStatus.PartiallyPaid;

        return i.DueDate.Date < DateTime.UtcNow.Date
            ? FeeStatus.Overdue
            : FeeStatus.Pending;
    }

    private async Task<InvoiceDto> ToDto(FeeInvoice i, Dictionary<string, string> names)
    {
        if (!names.TryGetValue(i.StudentId, out var name))
        {
            var s = await _students.GetByIdAsync(i.StudentId);
            name = s == null ? "Unknown" : $"{s.FirstName} {s.LastName}".Trim();
            names[i.StudentId] = name;
        }

        var paid = Paid(i);
        return new InvoiceDto(
            i.Id, i.StudentId, name, i.Title, i.Amount,
            paid, i.Amount - paid, i.DueDate, StatusOf(i).ToString(), i.Payments);
    }

    // List invoices (all, or for one student)
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? studentId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var schoolId = SchoolId;
        var sid = studentId ?? string.Empty;

        var result = await _invoices.GetPagedAsync(
            i => i.SchoolId == schoolId && (sid == "" || i.StudentId == sid),
            page, pageSize);

        var names = new Dictionary<string, string>();
        var items = new List<InvoiceDto>();
        foreach (var invoice in result.Items)
            items.Add(await ToDto(invoice, names));

        return Ok(new PagedResult<InvoiceDto>
        {
            Items = items,
            PageNumber = result.PageNumber,
            PageSize = result.PageSize,
            TotalCount = result.TotalCount
        });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var invoice = await _invoices.GetByIdAsync(id);
        if (invoice == null || invoice.SchoolId != SchoolId) return NotFound();
        return Ok(await ToDto(invoice, new Dictionary<string, string>()));
    }

    // Totals for the dashboard
    [HttpGet("summary")]
    public async Task<IActionResult> Summary()
    {
        var schoolId = SchoolId;
        var all = await _invoices.GetAllAsync();
        var invoices = all
            .Where(i => i.SchoolId == schoolId && i.Status != FeeStatus.Cancelled)
            .ToList();

        var billed = invoices.Sum(i => i.Amount);
        var collected = invoices.Sum(i => Paid(i));

        return Ok(new
        {
            invoices = invoices.Count,
            totalBilled = billed,
            totalCollected = collected,
            totalOutstanding = billed - collected,
            paidInvoices = invoices.Count(i => StatusOf(i) == FeeStatus.Paid),
            overdueInvoices = invoices.Count(i => StatusOf(i) == FeeStatus.Overdue)
        });
    }

    // Create an invoice for a student
    [HttpPost]
    public async Task<IActionResult> Create(CreateInvoiceRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Title is required." });

        if (request.Amount <= 0)
            return BadRequest(new { message = "Amount must be more than 0." });

        var schoolId = SchoolId;
        var student = await _students.GetByIdAsync(request.StudentId);
        if (student == null || student.SchoolId != schoolId)
            return BadRequest(new { message = "Student not found." });

        var invoice = new FeeInvoice
        {
            SchoolId = schoolId,
            StudentId = request.StudentId,
            Title = request.Title.Trim(),
            Amount = Math.Round(request.Amount, 2),
            DueDate = DateTime.SpecifyKind(request.DueDate.Date, DateTimeKind.Utc),
            Status = FeeStatus.Pending
        };

        await _invoices.AddAsync(invoice);
        return Ok(await ToDto(invoice, new Dictionary<string, string>()));
    }

    // Record a payment (full or part)
    [HttpPost("{id}/payments")]
    public async Task<IActionResult> AddPayment(string id, PaymentRequest request)
    {
        var invoice = await _invoices.GetByIdAsync(id);
        if (invoice == null || invoice.SchoolId != SchoolId) return NotFound();

        if (invoice.Status == FeeStatus.Cancelled)
            return BadRequest(new { message = "This invoice is cancelled." });

        var amount = Math.Round(request.Amount, 2);
        if (amount <= 0)
            return BadRequest(new { message = "Amount must be more than 0." });

        var balance = invoice.Amount - Paid(invoice);
        if (amount > balance)
            return BadRequest(new { message = $"Amount is more than the balance ({balance})." });

        invoice.Payments.Add(new FeePayment
        {
            Amount = amount,
            PaidOn = DateTime.UtcNow,
            Method = string.IsNullOrWhiteSpace(request.Method) ? "Cash" : request.Method.Trim(),
            Reference = request.Reference?.Trim() ?? string.Empty,
            ReceivedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty
        });

        invoice.Status = StatusOf(invoice);
        invoice.UpdatedAt = DateTime.UtcNow;
        await _invoices.UpdateAsync(invoice.Id, invoice);

        return Ok(await ToDto(invoice, new Dictionary<string, string>()));
    }

    // Cancel an invoice (only if nothing was paid)
    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> Cancel(string id)
    {
        var invoice = await _invoices.GetByIdAsync(id);
        if (invoice == null || invoice.SchoolId != SchoolId) return NotFound();

        if (invoice.Payments.Count > 0)
            return BadRequest(new { message = "Cannot cancel an invoice that has payments." });

        invoice.Status = FeeStatus.Cancelled;
        invoice.UpdatedAt = DateTime.UtcNow;
        await _invoices.UpdateAsync(invoice.Id, invoice);

        return Ok(await ToDto(invoice, new Dictionary<string, string>()));
    }
}