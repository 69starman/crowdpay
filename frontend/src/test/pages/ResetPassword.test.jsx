import { afterEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import ResetPassword from '../../pages/ResetPassword';
import { renderWithProviders } from '../renderWithProviders';

const apiMocks = vi.hoisted(() => ({
  resetPassword: vi.fn().mockResolvedValue({}),
}));

vi.mock('../../services/api', () => ({ api: apiMocks }));

afterEach(() => {
  vi.useRealTimers();
});

function NavigationHarness() {
  const navigate = useNavigate();

  return (
    <>
      <button type="button" onClick={() => navigate('/away')}>
        Leave page
      </button>
      <Routes>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/away" element={<div>Away page</div>} />
      </Routes>
    </>
  );
}

describe('ResetPassword page', () => {
  it('submits the reset password form with a valid token', async () => {
    renderWithProviders(<ResetPassword />, { route: '/reset-password?token=abc123' });

    const passwordInputs = screen.getAllByPlaceholderText(/New password/i);
    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password1' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset password/i }));

    await waitFor(() => expect(apiMocks.resetPassword).toHaveBeenCalledWith({ token: 'abc123', password: 'Password1' }));
  });

  it('does not redirect after leaving the success page', async () => {
    vi.useFakeTimers();

    renderWithProviders(<NavigationHarness />, { route: '/reset-password?token=abc123' });

    const passwordInputs = screen.getAllByPlaceholderText(/New password/i);
    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password1' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password1' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Reset password/i }));
      await Promise.resolve();
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Leave page' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('Away page')).toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });
});
