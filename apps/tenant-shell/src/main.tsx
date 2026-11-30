/**
 * Entry: the design system's global stylesheet first, then the app. Loading the app asynchronously keeps the
 * cascade as PatternFly expects: the theme (tokens and brand overrides) before PatternFly's component styles,
 * which arrive with the shared PatternFly module. It is also the async boundary Module Federation needs
 * before shared modules are used.
 */
import '@tatv/design-system/styles.css';

void import('./bootstrap');
