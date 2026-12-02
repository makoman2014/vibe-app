import { fireEvent, render, screen } from '@testing-library/react-native';
import { WelcomeScreen } from './WelcomeScreen';

describe('WelcomeScreen', () => {
  it('shows the four content sections and the call to action', () => {
    render(<WelcomeScreen />);
    for (const label of ['Poses', 'Reels', 'Style', 'Beauty']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  });

  it('calls onStart when the button is pressed', () => {
    const onStart = jest.fn();
    render(<WelcomeScreen onStart={onStart} />);
    fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('offers sign-in for existing users', () => {
    const onSignIn = jest.fn();
    render(<WelcomeScreen onSignIn={onSignIn} />);
    fireEvent.press(screen.getByRole('button', { name: 'I already have an account' }));
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });
});
