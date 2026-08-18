import { ReplitConnectors } from "@replit/connectors-sdk";
import { createClient } from "@replit/revenuecat-sdk/client";

/**
 * Returns an authenticated RevenueCat SDK client that routes all requests
 * through the Replit RevenueCat connector proxy (credentials injected automatically).
 *
 * Called "Uncachable" because each call creates a fresh connectors instance,
 * ensuring tokens are never stale — important for scripts that run once.
 */
export async function getUncachableRevenueCatClient() {
  const connectors = new ReplitConnectors();

  // createProxyFetch returns a standard fetch function that routes calls
  // through the Replit connector proxy with auth headers injected automatically.
  const proxyFetch = connectors.createProxyFetch("revenuecat");

  // The SDK base URL must match what createProxyFetch proxies to:
  // paths are relative to https://api.revenuecat.com, so we include /v2 here
  // because SDK functions like listProjects() use paths like /projects.
  return createClient({
    baseUrl: "https://api.revenuecat.com/v2",
    fetch: proxyFetch,
  });
}
