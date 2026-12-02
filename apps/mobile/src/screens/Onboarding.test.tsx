import { fireEvent, render, screen } from '@testing-library/react-native';
import { Onboarding } from './Onboarding';

describe('Onboarding', () => {
  it('lets the user skip the intro, pick interests and a goal', () => {
    const onDone = jest.fn();
    render(<Onboarding onDone={onDone} />);

    fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.getByText('What are you into?')).toBeTruthy();

    // Continue is disabled until at least one interest is picked.
    const cont = screen.getByRole('button', { name: 'Continue' });
    expect(cont).toBeDisabled();
    fireEvent.press(screen.getByRole('checkbox', { name: /Photos/ }));
    fireEvent.press(screen.getByRole('checkbox', { name: /Video/ }));
    expect(screen.getByRole('checkbox', { name: /Photos/ })).toBeChecked();
    expect(screen.getByText('2 selected')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    const start = screen.getByRole('button', { name: 'Start exploring' });
    expect(start).toBeDisabled();
    fireEvent.press(screen.getByRole('radio', { name: /Make a Reel/ }));
    fireEvent.press(screen.getByRole('button', { name: 'Start exploring' }));
    expect(onDone).toHaveBeenCalledWith(['photos', 'video'], 'make_reel');
  });

  it('walks through both intro cards with Continue', () => {
    render(<Onboarding onDone={jest.fn()} />);
    expect(screen.getByText('Ideas for every shot')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('From idea to Reel')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('What are you into?')).toBeTruthy();
  });
});
