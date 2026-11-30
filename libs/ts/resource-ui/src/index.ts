/**
 * Provisioning team's tenant library: the resource list, the resource detail frame and the workload
 * lifecycle, shared by the compute, storage and database remotes. Each remote mounts these on its own
 * routes and adds what only it knows, such as Connect for virtual machines or replicas for databases.
 */
export { FROM, LifecycleConfirm, canDo, useLifecycle } from './lifecycle';
export { resourcePath } from './paths';
export { PendingLabel } from './PendingLabel';
export { Facts, ResourceDetail, type DetailTab, type ResourceDetailProps } from './ResourceDetail';
export { ResourceList, type Column } from './ResourceList';
export { ownedResourcePath, resourceSearch } from './search';
export { CostCard } from './summaries';
