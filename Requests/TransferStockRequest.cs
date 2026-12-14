using System.ComponentModel.DataAnnotations;

namespace SmartStock.Requests;

public class TransferStockRequest : IValidatableObject
{
    public Guid ProductId { get; set; }
    public Guid SourceWarehouseId { get; set; }
    public Guid DestinationWarehouseId { get; set; }
    public decimal Quantity { get; set; }
    [Required, MaxLength(200)]
    public string Reference { get; set; } = string.Empty;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ProductId == Guid.Empty) yield return new ValidationResult("ProductId is required.", [nameof(ProductId)]);
        if (SourceWarehouseId == Guid.Empty) yield return new ValidationResult("SourceWarehouseId is required.", [nameof(SourceWarehouseId)]);
        if (DestinationWarehouseId == Guid.Empty) yield return new ValidationResult("DestinationWarehouseId is required.", [nameof(DestinationWarehouseId)]);
        if (Quantity <= 0) yield return new ValidationResult("Quantity must be greater than zero.", [nameof(Quantity)]);
    }
}
