import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  // jsdom has neither of these; the app asks the backend if it is online, and the charts watch their size
  global.fetch = jest.fn(() => Promise.reject(new Error('offline')));
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});

test('opens on the dashboard and works without the backend', async () => {
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Clinical Operations Dashboard' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith('http://localhost:8000/api/health');
});
