using System.ComponentModel.DataAnnotations;

namespace SmartStock.Entities;

public class Supplier
{
    public Guid Id { get; set; }
    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    [MaxLength(200)]
    public string? Email { get; set; }
    [MaxLength(32)]
    public string? Phone { get; set; }
    [MaxLength(300)]
    public string? Address { get; set; }
    public bool IsActive { get; set; } = true;
}
