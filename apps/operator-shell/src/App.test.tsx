import { fireEvent, screen } from '@tatv/test-utils';
import { render } from '@testing-library/react';
import { OpsApp } from './App';

describe('operator shell', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ environment: 'test', remotes: [{ id: 'ops-overview', name: 'ops_overview', version: '0.1.0', entry: 'http://127.0.0.1:9/remoteEntry.js' }] })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('signs in an operator and isolates a remote that fails to load', async () => {
    render(<OpsApp />);
    await screen.findByRole('heading', { name: 'Tatv Cloud Operations' });
    await screen.findByRole('option', { name: /Priya Menon/ });
    fireEvent.change(screen.getByLabelText('Demo operator'), { target: { value: 'op-priya' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByText('Platform operator (L2/L3)');
    await screen.findByText('Some parts of the portal could not be loaded');
    await screen.findByText('ops-overview');
    expect(screen.getByText('Internal · management network only')).toBeInTheDocument();
  });
});
