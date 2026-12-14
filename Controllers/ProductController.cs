using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;
namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly SmartStockDbContext _context;

    public ProductsController(SmartStockDbContext context)
    {
        _context = context;
    }

    // GET: api/products
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Product>>> GetProducts(
        CancellationToken cancellationToken = default)
    {
        var products = await _context.Products
            .AsNoTracking()
            .ToListAsync(cancellationToken);
        return products;
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Product>> GetProduct(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var product = await _context.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

        return product is null ? NotFound() : Ok(product);
    }

    // POST: api/products
    [HttpPost]
    public async Task<ActionResult<Product>> CreateProduct(
        Product product,
        CancellationToken cancellationToken = default)
    {
        product.SKU = product.SKU.Trim();
        product.Name = product.Name.Trim();
        product.UnitOfMeasure = product.UnitOfMeasure.Trim();
        product.Id = Guid.NewGuid();

        if (await _context.Products.AnyAsync(
                x => x.SKU == product.SKU,
                cancellationToken))
        {
            return Conflict(new ProblemDetails
            {
                Title = "Duplicate product SKU",
                Detail = $"A product with SKU '{product.SKU}' already exists."
            });
        }

        _context.Products.Add(product);

        await _context.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetProduct),
            new { id = product.Id },
            product);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateProduct(
        Guid id,
        Product product,
        CancellationToken cancellationToken = default)
    {
        var existing = await _context.Products.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (existing is null) return NotFound();

        existing.SKU = product.SKU.Trim();
        existing.Name = product.Name.Trim();
        existing.UnitOfMeasure = product.UnitOfMeasure.Trim();
        existing.IsActive = product.IsActive;
        existing.CategoryId = product.CategoryId;
        existing.SupplierId = product.SupplierId;
        await _context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteProduct(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var product = await _context.Products.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (product is null) return NotFound();

        var hasTransactions = await _context.InventoryTransactions
            .AnyAsync(x => x.ProductId == id, cancellationToken);
        if (hasTransactions)
            return Conflict(new ProblemDetails
            {
                Title = "Product is in use",
                Detail = "Deactivate the product instead of deleting inventory history."
            });

        _context.Products.Remove(product);
        await _context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}