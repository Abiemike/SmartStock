using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartStock.Data;
using SmartStock.Entities;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuditLogsController(SmartStockDbContext context) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AuditLog>>> GetAuditLogs(
        string? entityName,
        CancellationToken cancellationToken)
    {
        var query = context.AuditLogs.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(entityName))
            query = query.Where(x => x.EntityName == entityName);

        return await query.OrderByDescending(x => x.Timestamp)
            .Take(1000)
            .ToListAsync(cancellationToken);
    }
}
