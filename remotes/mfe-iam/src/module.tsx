import { UsersIcon } from '@patternfly/react-icons';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import pkg from '../package.json';
import { translations } from './i18n';

const Iam = lazyPage(() => import('./pages/Iam').then((m) => m.Iam));

/** Users, roles and invitations (owned by Identity). */
export default defineTenantRemote({
  id: 'mfe-iam',
  sdk: pkg.tatv.federation.sdk,
  translations,
  routes: [{ path: '/iam', element: <Iam /> }],
  nav: [{ id: 'iam', label: 'nav.iam', path: '/iam', order: 70, icon: <UsersIcon /> }],
});
