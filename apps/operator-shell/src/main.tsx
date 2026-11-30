/**
 * Entry: the design system's global stylesheet and the console chrome first, then the app. Loading the app
 * asynchronously keeps the cascade as PatternFly expects: the theme before PatternFly's component styles,
 * which arrive with the shared PatternFly module. It is also the async boundary Module Federation needs.
 */
import '@tatv/design-system/styles.css';
import './shell.css';

void import('./bootstrap');
