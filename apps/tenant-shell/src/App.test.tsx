import { initI18n } from '@tatv/i18n';
import { fireEvent, screen } from '@tatv/test-utils';
import { render } from '@testing-library/react';
import { App } from './App';
import { translations } from './i18n';

describe('tenant shell', () => {
  beforeEach(() => {
    initI18n({ shell: translations });
    // A manifest whose only remote cannot be reached: the shell must keep working without it.
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ environment: 'test', remotes: [{ id: 'mfe-dashboard', name: 'mfe_dashboard', version: '0.1.0', entry: 'http://127.0.0.1:9/remoteEntry.js' }] })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('signs in with a demo user and isolates a remote that fails to load', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Sign in to your cloud' });
    await screen.findByRole('option', { name: /Meera Iyer/ });
    fireEvent.change(screen.getByLabelText('Demo user'), { target: { value: 'u-meera' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByText('Meera Iyer');
    await screen.findByText('Some parts of the portal could not be loaded');
    await screen.findByText('mfe-dashboard');
    await screen.findByRole('heading', { name: 'This page is not available right now' });
    expect(screen.getByRole('button', { name: /Account menu for Meera Iyer/ })).toBeInTheDocument();
  });
});
