namespace SchoolMS.Domain;

public class FeePayment
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public decimal Amount { get; set; }
    public DateTime PaidOn { get; set; } = DateTime.UtcNow;
    public string Method { get; set; } = "Cash";
    public string Reference { get; set; } = string.Empty;
    public string ReceivedByUserId { get; set; } = string.Empty;
}

public class FeeInvoice : AuditableEntity
{
    public string SchoolId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime DueDate { get; set; }
    public FeeStatus Status { get; set; } = FeeStatus.Pending;
    public List<FeePayment> Payments { get; set; } = new();
}