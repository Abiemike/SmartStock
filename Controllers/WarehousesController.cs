using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WarehousesController : ControllerBase
{
    private readonly SmartStockDbContext _context;

    public WarehousesController(SmartStockDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Warehouse>>> GetWarehouses(
        CancellationToken cancellationToken = default)
    {
        var warehouses = await _context.Warehouses
            .AsNoTracking()
            .ToListAsync(cancellationToken);
        return warehouses;
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Warehouse>> GetWarehouse(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var warehouse = await _context.Warehouses
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

        return warehouse is null ? NotFound() : Ok(warehouse);
    }

    [HttpPost]
    public async Task<ActionResult<Warehouse>> CreateWarehouse(
        Warehouse warehouse,
        CancellationToken cancellationToken = default)
    {
        warehouse.Code = warehouse.Code.Trim();
        warehouse.Name = warehouse.Name.Trim();
        warehouse.Id = Guid.NewGuid();

        if (await _context.Warehouses.AnyAsync(
                x => x.Code == warehouse.Code,
                cancellationToken))
        {
            return Conflict(new ProblemDetails
            {
                Title = "Duplicate warehouse code",
                Detail = $"A warehouse with code '{warehouse.Code}' already exists."
            });
        }

        _context.Warehouses.Add(warehouse);

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(warehouse);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateWarehouse(
        Guid id,
        Warehouse warehouse,
        CancellationToken cancellationToken = default)
    {
        var existing = await _context.Warehouses.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (existing is null) return NotFound();

        existing.Code = warehouse.Code.Trim();
        existing.Name = warehouse.Name.Trim();
        await _context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteWarehouse(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var warehouse = await _context.Warehouses.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (warehouse is null) return NotFound();

        var hasHistory = await _context.InventoryBalances.AnyAsync(
            x => x.WarehouseId == id, cancellationToken);
        if (hasHistory)
            return Conflict(new ProblemDetails
            {
                Title = "Warehouse is in use",
                Detail = "The warehouse cannot be deleted because inventory records exist."
            });

        _context.Warehouses.Remove(warehouse);
        await _context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}