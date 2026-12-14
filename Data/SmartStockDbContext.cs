using Microsoft.EntityFrameworkCore;
using SmartStock.Entities;

namespace SmartStock.Data;

public class SmartStockDbContext : DbContext
{
    public SmartStockDbContext(
        DbContextOptions<SmartStockDbContext> options)
        : base(options)
    {
    }

    public DbSet<Product> Products => Set<Product>();

    public DbSet<Warehouse> Warehouses => Set<Warehouse>();

    public DbSet<InventoryBalance> InventoryBalances => Set<InventoryBalance>();

    public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<StockReservation> StockReservations => Set<StockReservation>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(SmartStockDbContext).Assembly);

        base.OnModelCreating(modelBuilder);
    }

    public override async Task<int> SaveChangesAsync(
        CancellationToken cancellationToken = default)
    {
        var auditEntries = ChangeTracker.Entries()
            .Where(x => x.State is EntityState.Added or
                                EntityState.Modified or
                                EntityState.Deleted)
            .Where(x => x.Entity is not AuditLog)
            .Select(x => new AuditLog
            {
                Id = Guid.NewGuid(),
                Action = x.State.ToString(),
                EntityName = x.Entity.GetType().Name,
                EntityId = TryGetEntityId(x),
                Actor = "SmartStock API",
                Details = $"Entity {x.Entity.GetType().Name} was {x.State.ToString().ToLowerInvariant()}."
            })
            .ToList();

        AuditLogs.AddRange(auditEntries);
        return await base.SaveChangesAsync(cancellationToken);
    }

    private static string? TryGetEntityId(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
    {
        var idProperty = entry.Metadata.FindProperty("Id");
        if (idProperty is null) return null;
        return entry.Property("Id").CurrentValue?.ToString();
    }
}