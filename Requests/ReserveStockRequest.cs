using System.ComponentModel.DataAnnotations;

namespace SmartStock.Requests;

public class ReserveStockRequest : IValidatableObject
{
    public Guid ProductId { get; set; }
    public Guid WarehouseId { get; set; }
    public decimal Quantity { get; set; }
    [Required, MaxLength(200)]
    public string Reference { get; set; } = string.Empty;
    public DateTime? ExpiresAt { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ProductId == Guid.Empty) yield return new ValidationResult("ProductId is required.", [nameof(ProductId)]);
        if (WarehouseId == Guid.Empty) yield return new ValidationResult("WarehouseId is required.", [nameof(WarehouseId)]);
        if (Quantity <= 0) yield return new ValidationResult("Quantity must be greater than zero.", [nameof(Quantity)]);
        if (ExpiresAt.HasValue && ExpiresAt.Value <= DateTime.UtcNow)
            yield return new ValidationResult("ExpiresAt must be in the future.", [nameof(ExpiresAt)]);
    }
}
