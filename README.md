# SmartStock

SmartStock is an ASP.NET Core Web API for inventory and warehouse management, backed by Entity Framework Core and SQL Server.

## Features

- Product, category, supplier, and warehouse management
- Stock receiving, issuing, adjustments, and warehouse transfers
- Stock reservations and release
- Stock, low-stock, and transaction reports
- Audit logs for database entity changes
- API-key authentication enforced outside the Development environment
- EF Core migrations and OpenAPI documentation

## Run locally

1. Configure the `DefaultConnection` connection string in `appsettings.json`.
2. Apply database migrations and run the API:

   ```powershell
   dotnet ef database update
   dotnet run --launch-profile http
   ```

The Development environment does not require an API key. For other environments, configure `ApiKey` through environment variables or a secret store, and send it in the `X-API-Key` header. Never commit credentials.

## API endpoints

Endpoints require the `X-API-Key` request header outside Development. Local Development requests can omit it.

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
