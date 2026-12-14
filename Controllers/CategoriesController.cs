using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController(SmartStockDbContext context) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Category>>> GetCategories(
        CancellationToken cancellationToken)
        => await context.Categories.AsNoTracking().ToListAsync(cancellationToken);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Category>> GetCategory(
        Guid id,
        CancellationToken cancellationToken)
    {
        var category = await context.Categories.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        return category is null ? NotFound() : Ok(category);
    }

    [HttpPost]
    public async Task<ActionResult<Category>> CreateCategory(
        Category category,
        CancellationToken cancellationToken)
    {
        if (await context.Categories.AnyAsync(
                x => x.Name == category.Name.Trim(), cancellationToken))
            return Conflict("A category with that name already exists.");

        category.Id = Guid.NewGuid();
        category.Name = category.Name.Trim();
        context.Categories.Add(category);
        await context.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetCategory), new { id = category.Id }, category);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCategory(
        Guid id,
        Category category,
        CancellationToken cancellationToken)
    {
        var existing = await context.Categories.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (existing is null) return NotFound();

        existing.Name = category.Name.Trim();
        existing.Description = category.Description?.Trim();
        await context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCategory(
        Guid id,
        CancellationToken cancellationToken)
    {
        var category = await context.Categories.FirstOrDefaultAsync(
            x => x.Id == id, cancellationToken);
        if (category is null) return NotFound();
        if (await context.Products.AnyAsync(x => x.CategoryId == id, cancellationToken))
            return Conflict("Category is assigned to one or more products.");

        context.Categories.Remove(category);
        await context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
