using System.ComponentModel.DataAnnotations;

namespace SmartStock.Entities;

public class AuditLog
{
    public Guid Id { get; set; }
    [Required, MaxLength(100)]
    public string Action { get; set; } = string.Empty;
    [Required, MaxLength(100)]
    public string EntityName { get; set; } = string.Empty;
    [MaxLength(64)]
    public string? EntityId { get; set; }
    [MaxLength(200)]
    public string? Actor { get; set; }
    [MaxLength(4000)]
    public string? Details { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
