using System.ComponentModel.DataAnnotations;

namespace SmartStock.Entities;

public class Product
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(64)]
    public string SKU { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(32)]
    public string UnitOfMeasure { get; set; } = "PCS";

    public bool IsActive { get; set; } = true;
    public Guid? CategoryId { get; set; }
    public Guid? SupplierId { get; set; }
}