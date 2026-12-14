# SmartStock Angular UI

The Angular application provides the inventory-management interface for the SmartStock API. It includes an overview dashboard, product and catalog management, stock operations and reservations, reports, and audit history.

## Run locally

1. Configure the bootstrap Super Admin in User Secrets from the `SmartStock` directory:

   ```powershell
   dotnet user-secrets set "BootstrapAdmin:Email" "admin@example.com"
   dotnet user-secrets set "BootstrapAdmin:Password" "<strong unique password>"
   ```

2. Apply migrations and start the API from the `SmartStock` directory with the `http` launch profile:

   ```powershell
   dotnet ef database update
   dotnet run --launch-profile http
   ```

   The API listens at `http://localhost:5297` in Development.

3. Install and start the Angular app:

   ```powershell
   cd client
   npm install
   npm start
   ```

   Open `http://localhost:4200`. The Angular development server proxies `/api` requests to the local API.

## Production build

```powershell
npm run build
```

The static production files are written to `dist/smartstock-ui/browser`. Deploy this directory to a static web host configured to serve `index.html` for client-side routes. Before deploying, set `apiBaseUrl` in `public/config.js` to the API's public HTTPS origin (for example, `https://api.example.com`). Configure the API's `Cors:AllowedOrigins` with the exact HTTPS origin hosting the UI; for example, set `Cors__AllowedOrigins__0=https://inventory.example.com`.

The UI includes sign-in, a forced first-login password change, and Super Admin user management. It uses an HttpOnly API cookie and antiforgery tokens; the browser never receives an API key. Production cookies require HTTPS. Store the bootstrap Super Admin credentials and database connection string in the hosting platform's secret store, and migrate the database before startup.
