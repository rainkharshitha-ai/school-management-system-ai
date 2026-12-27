using SchoolMS.Domain;

namespace SchoolMS.Application.Fees;

public record CreateInvoiceRequest(
    string StudentId,
    string Title,
    decimal Amount,
    DateTime DueDate);

public record PaymentRequest(
    decimal Amount,
    string? Method,
    string? Reference);

public record InvoiceDto(
    string Id,
    string StudentId,
    string StudentName,
    string Title,
    decimal Amount,
    decimal PaidAmount,
    decimal Balance,
    DateTime DueDate,
    string Status,
    List<FeePayment> Payments);