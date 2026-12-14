using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReportsController(SmartStockDbContext context) : ControllerBase
{
    [HttpGet("stock")]
    public async Task<IActionResult> GetStockReport(
        Guid? warehouseId,
        CancellationToken cancellationToken)
    {
        var query = context.InventoryBalances
            .AsNoTracking()
            .Where(x => !warehouseId.HasValue || x.WarehouseId == warehouseId);
        var balances = await query.ToListAsync(cancellationToken);
        return Ok(balances.Select(x => new
        {
            x.ProductId,
            x.WarehouseId,
            x.QuantityOnHand,
            x.QuantityReserved,
            AvailableQuantity = x.AvailableQuantity,
            x.LastUpdatedAt
        }));
    }

    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStockReport(
        decimal threshold = 5,
        CancellationToken cancellationToken = default)
    {
        var lowStock = await context.InventoryBalances
            .AsNoTracking()
            .Where(x => x.QuantityOnHand - x.QuantityReserved <= threshold)
            .ToListAsync(cancellationToken);
        return Ok(lowStock);
    }

    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactionReport(
        DateTime? from,
        DateTime? to,
        CancellationToken cancellationToken)
    {
        var query = context.InventoryTransactions.AsNoTracking();
        if (from.HasValue) query = query.Where(x => x.TransactionDate >= from.Value);
        if (to.HasValue) query = query.Where(x => x.TransactionDate <= to.Value);
        return Ok(await query.OrderByDescending(x => x.TransactionDate)
            .ToListAsync(cancellationToken));
    }
}
