import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiCallError } from '../api/client';
import { RegisterForm, SignInForm } from './AuthForms';

describe('SignInForm', () => {
  it('validates before calling the API', async () => {
    const onSubmit = jest.fn();
    render(<SignInForm onSubmit={onSubmit} onForgot={jest.fn()} onRegister={jest.fn()} />);
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email')).toBeTruthy();
    expect(screen.getByText('Enter your password')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows one generic message for wrong credentials', async () => {
    const onSubmit = jest.fn().mockRejectedValue(
      new ApiCallError(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      }),
    );
    render(<SignInForm onSubmit={onSubmit} onForgot={jest.fn()} onRegister={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText('Email'), ' ani@example.com ');
    fireEvent.changeText(screen.getByLabelText('Password'), 'wrong password');
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByText('Email or password is incorrect.')).toBeTruthy());
    expect(onSubmit).toHaveBeenCalledWith({ email: 'ani@example.com', password: 'wrong password' });
  });

  it('explains rate limiting', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValue(new ApiCallError(429, { code: 'RATE_LIMITED', message: 'x' }));
    render(<SignInForm onSubmit={onSubmit} onForgot={jest.fn()} onRegister={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText('Email'), 'ani@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'whatever');
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Too many attempts. Try again in 15 minutes.')).toBeTruthy();
  });
});

describe('RegisterForm', () => {
  it('requires age and terms confirmation and a strong enough password', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<RegisterForm onSubmit={onSubmit} onSignIn={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText('Email'), 'ani@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'short');
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Password must be at least 8 characters')).toBeTruthy();
    expect(screen.getByText('You must be 16 or older')).toBeTruthy();
    expect(screen.getByText('You must accept the terms')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByLabelText('Password'), 'long enough password');
    fireEvent.press(screen.getByRole('checkbox', { name: 'I’m 16 or older' }));
    fireEvent.press(
      screen.getByRole('checkbox', { name: 'I agree to the Terms and Privacy Policy' }),
    );
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        email: 'ani@example.com',
        password: 'long enough password',
        displayName: undefined,
        ageConfirmed: true,
        termsAccepted: true,
      }),
    );
  });

  it('tells the user when the email is taken', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValue(new ApiCallError(409, { code: 'EMAIL_TAKEN', message: 'x' }));
    render(<RegisterForm onSubmit={onSubmit} onSignIn={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText('Email'), 'ani@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'long enough password');
    fireEvent.press(screen.getByRole('checkbox', { name: 'I’m 16 or older' }));
    fireEvent.press(
      screen.getByRole('checkbox', { name: 'I agree to the Terms and Privacy Policy' }),
    );
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByText('An account with this email already exists. Try signing in.'),
    ).toBeTruthy();
  });
});
