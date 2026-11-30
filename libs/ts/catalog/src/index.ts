/**
 * Catalog model shared by the portal's estimates and the demo API's checks: catalog items with their
 * JSON Schema parameters, regions, quota demand, approval policy and indicative pricing.
 * In production the catalog is loaded from catalog-as-code by the catalog service; the same rules run
 * in the policy service, and the portal uses them only to show estimates before a request is sent.
 */
export * from './catalog';
export * from './cost';
