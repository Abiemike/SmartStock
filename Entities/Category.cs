using System.ComponentModel.DataAnnotations;

namespace SmartStock.Entities;

public class Category
{
    public Guid Id { get; set; }
    [Required, MaxLength(64)]
    public string Name { get; set; } = string.Empty;
    [MaxLength(500)]
    public string? Description { get; set; }
}
