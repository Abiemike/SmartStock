declare global {
  interface Window {
    smartStockConfig?: {
      apiBaseUrl?: string;
    };
  }
}

const apiOrigin = window.smartStockConfig?.apiBaseUrl?.replace(/\/+$/, '') ?? '';

export const API_BASE_URL = `${apiOrigin}/api`;
