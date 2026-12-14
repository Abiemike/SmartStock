using SmartStock.Entities;

public interface IInventoryService
{
    Task<InventoryBalance> ReceiveStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity);

    Task<InventoryBalance> IssueStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity);

    Task<InventoryBalance> AdjustStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal adjustment,
        string reason);

    Task TransferStockAsync(
        Guid productId,
        Guid sourceWarehouseId,
        Guid destinationWarehouseId,
        decimal quantity,
        string reference);

    Task<StockReservation> ReserveStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity,
        string reference,
        DateTime? expiresAt);

    Task ReleaseReservationAsync(Guid reservationId);
}