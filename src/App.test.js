import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./firebase', () => ({
  auth: null,
  db: null,
  storage: null,
  firebaseApiKey: '',
  firebaseProjectId: '',
  firebaseReady: false
}));

test('renders mental health support choices', () => {
  render(<App />);
  expect(screen.getByText(/Welcome to/i)).toBeInTheDocument();
  expect(screen.getByText(/judgment-free/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Enter Harmony/i })).toBeInTheDocument();
});

test('shows account creation fields and a Firebase configuration error', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Enter Harmony/i }));
  fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
  fireEvent.click(screen.getByRole('button', { name: /^Sign up$/i }));

  expect(screen.queryByLabelText(/Full name|Official name/i)).not.toBeInTheDocument();
  expect(screen.getByLabelText(/^Confirm password/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'student@example.com' } });
  fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'password123' } });
  fireEvent.change(screen.getByLabelText(/^Confirm password/i), { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

  expect(screen.getByRole('alert')).toHaveTextContent(/Firebase is not configured/i);
});

test('asks whether the user is a guest or account holder before chat', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Enter Harmony/i }));
  fireEvent.click(screen.getByRole('button', { name: /Start a conversation/i }));

  expect(screen.getByRole('heading', { name: /How would you like to continue/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Continue as a guest/i }));
  expect(screen.getByRole('textbox', { name: /Your message/i })).toBeInTheDocument();
});

test('sends students and counsellors to authentication', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Enter Harmony/i }));
  fireEvent.click(screen.getByRole('button', { name: /Harmony chat/i }));
  fireEvent.click(screen.getByRole('button', { name: /Sign in or create an account/i }));

  expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
});
