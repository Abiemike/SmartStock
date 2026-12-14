using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SuppliersController(SmartStockDbContext context) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Supplier>>> GetSuppliers(
        CancellationToken cancellationToken)
    {
        return await context.Suppliers.AsNoTracking().ToListAsync(cancellationToken);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Supplier>> GetSupplier(
        Guid id,
        CancellationToken cancellationToken)
    {
        var supplier = await context.Suppliers.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        return supplier is null ? NotFound() : Ok(supplier);
    }

    [HttpPost]
    public async Task<ActionResult<Supplier>> CreateSupplier(
        Supplier supplier,
        CancellationToken cancellationToken)
    {
        if (await context.Suppliers.AnyAsync(
                x => x.Name == supplier.Name.Trim(), cancellationToken))
        {
            return Conflict("A supplier with that name already exists.");
        }

        supplier.Id = Guid.NewGuid();
        supplier.Name = supplier.Name.Trim();
        context.Suppliers.Add(supplier);
        await context.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetSupplier), new { id = supplier.Id }, supplier);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateSupplier(
        Guid id,
        Supplier supplier,
        CancellationToken cancellationToken)
    {
        var existing = await context.Suppliers.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (existing is null) return NotFound();

        existing.Name = supplier.Name.Trim();
        existing.Email = supplier.Email?.Trim();
        existing.Phone = supplier.Phone?.Trim();
        existing.Address = supplier.Address?.Trim();
        existing.IsActive = supplier.IsActive;
        await context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteSupplier(
        Guid id,
        CancellationToken cancellationToken)
    {
        var supplier = await context.Suppliers.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (supplier is null) return NotFound();

        if (await context.Products.AnyAsync(x => x.SupplierId == id, cancellationToken))
            return Conflict("Supplier is assigned to one or more products.");

        context.Suppliers.Remove(supplier);
        await context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
