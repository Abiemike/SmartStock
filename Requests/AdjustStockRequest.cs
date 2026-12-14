using System.ComponentModel.DataAnnotations;

namespace SmartStock.Requests;

public class AdjustStockRequest : IValidatableObject
{
    public Guid ProductId { get; set; }
    public Guid WarehouseId { get; set; }
    public decimal Adjustment { get; set; }
    [Required, MaxLength(500)]
    public string Reason { get; set; } = string.Empty;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ProductId == Guid.Empty) yield return new ValidationResult("ProductId is required.", [nameof(ProductId)]);
        if (WarehouseId == Guid.Empty) yield return new ValidationResult("WarehouseId is required.", [nameof(WarehouseId)]);
        if (Adjustment == 0) yield return new ValidationResult("Adjustment cannot be zero.", [nameof(Adjustment)]);
    }
}
