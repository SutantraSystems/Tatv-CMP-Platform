/**
 * Demo mode (architecture §7.2): in-browser implementations of the tenant API (CmpApi) and the operator
 * API (OpsApi) with the control-plane guarantees the UI must handle — 202 with an operation, quota
 * reserved at request time, approvals with separation of duties, idempotency keys, RFC 9457 problems.
 *
 * Only shells (and tests) may use this library: a shell creates one instance and hands it to every remote
 * through the shell context, so remotes never know whether they talk to demo mode or the real API.
 */
export { createDemoTenantApi, createMockApi, type MockOptions } from './tenant-api';
export { createDemoOperatorApi, createOpsMock, type OpsMockOptions } from './operator-api';
