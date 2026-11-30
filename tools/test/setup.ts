import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// Remote pages load lazily, and the first load compiles PatternFly in the test environment, which can take
// several seconds on a cold run. Wait long enough that this never makes a test flaky.
configure({ asyncUtilTimeout: 15_000 });
