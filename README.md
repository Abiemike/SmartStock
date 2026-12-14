# SmartStock

SmartStock is an ASP.NET Core Web API for inventory and warehouse management, backed by Entity Framework Core and SQL Server.

## Features

- Product, category, supplier, and warehouse management
- Stock receiving, issuing, adjustments, and warehouse transfers
- Stock reservations and release
- Stock, low-stock, and transaction reports
- Audit logs for database entity changes
- API-key authentication for protected endpoints
- EF Core migrations and OpenAPI documentation

## Run locally

1. Configure the `DefaultConnection` connection string in `appsettings.json`.
2. Set an API key in .NET user secrets:

   ```powershell
   dotnet user-secrets set "ApiKey" "<your-secure-api-key>"
   ```

3. Apply database migrations and run the API:

   ```powershell
   dotnet ef database update
   dotnet run
   ```

For production, provide `ApiKey` through environment variables or a secret store. Do not commit credentials.

## API endpoints

Protected endpoints require the `X-API-Key` request header.

| Area | Endpoints |
| --- | --- |
| Products | `GET`, `POST` `/api/products`; `GET`, `PUT`, `DELETE` `/api/products/{id}` |
| Warehouses | `GET`, `POST` `/api/warehouses`; `GET`, `PUT`, `DELETE` `/api/warehouses/{id}` |
| Categories | CRUD `/api/categories` |
| Suppliers | CRUD `/api/suppliers` |
| Inventory | `POST /api/inventory/receive`, `/issue`, `/adjust`, `/transfer`, `/reserve` |
| Reservations | `POST /api/inventory/reservations/{reservationId}/release` |
| Reports | `GET /api/reports/stock`, `/low-stock`, `/transactions` |
| Audit | `GET /api/auditlogs` |

OpenAPI documentation is available in the Development environment.
