using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;
using SmartStock.Enums;

public class InventoryService : IInventoryService
{
    private readonly SmartStockDbContext _context;

    public InventoryService(SmartStockDbContext context)
    {
        _context = context;
    }

    public async Task<InventoryBalance> ReceiveStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity)
    {
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(quantity),
                "Quantity must be greater than zero.");
        }

        await EnsureProductAndWarehouseExistAsync(productId, warehouseId);

        var balance = await GetOrCreateBalanceAsync(productId, warehouseId);
        balance.QuantityOnHand += quantity;
        balance.LastUpdatedAt = DateTime.UtcNow;

        _context.InventoryTransactions.Add(new InventoryTransaction
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            Quantity = quantity,
            TransactionDate = DateTime.UtcNow,
            Type = InventoryTransactionType.Receipt
        });

        await _context.SaveChangesAsync();
        return balance;
    }

    public async Task<InventoryBalance> IssueStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity)
    {
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(quantity),
                "Quantity must be greater than zero.");
        }

        await EnsureProductAndWarehouseExistAsync(productId, warehouseId);

        var balance = await _context.InventoryBalances.FirstOrDefaultAsync(
            x => x.ProductId == productId && x.WarehouseId == warehouseId);
        if (balance == null || balance.AvailableQuantity < quantity)
        {
            throw new InvalidOperationException(
                "Insufficient available inventory.");
        }

        balance.QuantityOnHand -= quantity;
        balance.LastUpdatedAt = DateTime.UtcNow;

        _context.InventoryTransactions.Add(new InventoryTransaction
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            Quantity = quantity,
            TransactionDate = DateTime.UtcNow,
            Type = InventoryTransactionType.Issue
        });

        await _context.SaveChangesAsync();
        return balance;
    }

    public async Task<InventoryBalance> AdjustStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal adjustment,
        string reason)
    {
        if (adjustment == 0)
        {
            throw new ArgumentOutOfRangeException(nameof(adjustment),
                "Adjustment cannot be zero.");
        }

        await EnsureProductAndWarehouseExistAsync(productId, warehouseId);
        var balance = await GetOrCreateBalanceAsync(productId, warehouseId);
        var resultingQuantity = balance.QuantityOnHand + adjustment;

        if (resultingQuantity < 0 || resultingQuantity < balance.QuantityReserved)
        {
            throw new InvalidOperationException(
                "Adjustment would create negative or reserved inventory.");
        }

        balance.QuantityOnHand = resultingQuantity;
        balance.LastUpdatedAt = DateTime.UtcNow;
        _context.InventoryTransactions.Add(new InventoryTransaction
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            Quantity = adjustment,
            TransactionDate = DateTime.UtcNow,
            Type = InventoryTransactionType.Adjustment,
            Reference = reason
        });

        await _context.SaveChangesAsync();
        return balance;
    }

    public async Task TransferStockAsync(
        Guid productId,
        Guid sourceWarehouseId,
        Guid destinationWarehouseId,
        decimal quantity,
        string reference)
    {
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity),
                "Quantity must be greater than zero.");
        }

        if (sourceWarehouseId == destinationWarehouseId)
        {
            throw new ArgumentException(
                "Source and destination warehouses must be different.");
        }

        await EnsureProductAndWarehouseExistAsync(productId, sourceWarehouseId);
        await EnsureWarehouseExistsAsync(destinationWarehouseId);

        var source = await _context.InventoryBalances.FirstOrDefaultAsync(
            x => x.ProductId == productId && x.WarehouseId == sourceWarehouseId);
        if (source == null || source.AvailableQuantity < quantity)
        {
            throw new InvalidOperationException(
                "Insufficient available inventory at source warehouse.");
        }

        var destination = await GetOrCreateBalanceAsync(productId, destinationWarehouseId);
        source.QuantityOnHand -= quantity;
        destination.QuantityOnHand += quantity;
        source.LastUpdatedAt = DateTime.UtcNow;
        destination.LastUpdatedAt = source.LastUpdatedAt;
        var now = DateTime.UtcNow;

        _context.InventoryTransactions.AddRange(
            new InventoryTransaction
            {
                Id = Guid.NewGuid(),
                ProductId = productId,
                WarehouseId = sourceWarehouseId,
                Quantity = quantity,
                TransactionDate = now,
                Type = InventoryTransactionType.TransferOut,
                SourceWarehouseId = sourceWarehouseId,
                DestinationWarehouseId = destinationWarehouseId,
                Reference = reference
            },
            new InventoryTransaction
            {
                Id = Guid.NewGuid(),
                ProductId = productId,
                WarehouseId = destinationWarehouseId,
                Quantity = quantity,
                TransactionDate = now,
                Type = InventoryTransactionType.TransferIn,
                SourceWarehouseId = sourceWarehouseId,
                DestinationWarehouseId = destinationWarehouseId,
                Reference = reference
            });

        await _context.SaveChangesAsync();
    }

    public async Task<StockReservation> ReserveStockAsync(
        Guid productId,
        Guid warehouseId,
        decimal quantity,
        string reference,
        DateTime? expiresAt)
    {
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity),
                "Quantity must be greater than zero.");
        }

        await EnsureProductAndWarehouseExistAsync(productId, warehouseId);
        var balance = await _context.InventoryBalances.FirstOrDefaultAsync(
            x => x.ProductId == productId && x.WarehouseId == warehouseId);
        if (balance == null || balance.AvailableQuantity < quantity)
        {
            throw new InvalidOperationException(
                "Insufficient available inventory.");
        }

        balance.QuantityReserved += quantity;
        balance.LastUpdatedAt = DateTime.UtcNow;
        var reservation = new StockReservation
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            Quantity = quantity,
            Reference = reference,
            ExpiresAt = expiresAt
        };
        _context.StockReservations.Add(reservation);
        _context.InventoryTransactions.Add(new InventoryTransaction
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            Quantity = quantity,
            TransactionDate = DateTime.UtcNow,
            Type = InventoryTransactionType.Reservation,
            Reference = reference
        });
        await _context.SaveChangesAsync();
        return reservation;
    }

    public async Task ReleaseReservationAsync(Guid reservationId)
    {
        var reservation = await _context.StockReservations.FindAsync(reservationId);
        if (reservation == null)
        {
            throw new InventoryItemNotFoundException("Stock reservation");
        }
        if (reservation.IsReleased)
        {
            throw new InvalidOperationException("Reservation is already released.");
        }

        var balance = await _context.InventoryBalances.FirstOrDefaultAsync(
            x => x.ProductId == reservation.ProductId &&
                 x.WarehouseId == reservation.WarehouseId);
        if (balance == null)
        {
            throw new InvalidOperationException("Reserved inventory balance not found.");
        }

        reservation.IsReleased = true;
        balance.QuantityReserved = Math.Max(0, balance.QuantityReserved - reservation.Quantity);
        balance.LastUpdatedAt = DateTime.UtcNow;
        _context.InventoryTransactions.Add(new InventoryTransaction
        {
            Id = Guid.NewGuid(),
            ProductId = reservation.ProductId,
            WarehouseId = reservation.WarehouseId,
            Quantity = reservation.Quantity,
            TransactionDate = DateTime.UtcNow,
            Type = InventoryTransactionType.ReservationRelease,
            Reference = reservation.Reference
        });
        await _context.SaveChangesAsync();
    }

    private async Task EnsureWarehouseExistsAsync(Guid warehouseId)
    {
        if (!await _context.Warehouses.AnyAsync(x => x.Id == warehouseId))
        {
            throw new InventoryItemNotFoundException("Warehouse");
        }
    }

    private async Task EnsureProductAndWarehouseExistAsync(
        Guid productId,
        Guid warehouseId)
    {
        if (!await _context.Products.AnyAsync(x => x.Id == productId))
        {
            throw new InventoryItemNotFoundException("Product");
        }

        if (!await _context.Warehouses.AnyAsync(x => x.Id == warehouseId))
        {
            throw new InventoryItemNotFoundException("Warehouse");
        }
    }

    private async Task<InventoryBalance> GetOrCreateBalanceAsync(
        Guid productId,
        Guid warehouseId)
    {
        var balance = await _context.InventoryBalances.FirstOrDefaultAsync(
            x => x.ProductId == productId && x.WarehouseId == warehouseId);

        if (balance != null)
        {
            return balance;
        }

        balance = new InventoryBalance
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            WarehouseId = warehouseId,
            QuantityOnHand = 0,
            QuantityReserved = 0,
            LastUpdatedAt = DateTime.UtcNow
        };

        _context.InventoryBalances.Add(balance);
        return balance;
    }
}