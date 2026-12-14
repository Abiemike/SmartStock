using System.ComponentModel.DataAnnotations;

namespace SmartStock.Entities;

public class Warehouse
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(32)]
    public string Code { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
}