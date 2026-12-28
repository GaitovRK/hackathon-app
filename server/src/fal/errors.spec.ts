import { describeFalError } from './errors';

const apiError = (status: number, body: unknown, message = 'Bad Request') => Object.assign(new Error(message), { name: 'ApiError', status, body });

describe('describeFalError', () => {
  it('keeps the name, status and the provider reason', () => {
    expect(describeFalError(apiError(400, { detail: 'google/old-model is not a valid model ID' }))).toBe('ApiError 400: google/old-model is not a valid model ID');
  });

  it('joins validation messages and never logs their input', () => {
    const line = describeFalError(apiError(422, { detail: [{ msg: 'Field required', loc: ['body', 'model'], input: 'https://fal.example/me.jpg' }] }));
    expect(line).toBe('ApiError 422: Field required');
  });

  it('removes URLs and long tokens, and caps the length', () => {
    const line = describeFalError(new Error(`Could not fetch https://fal.example/a.jpg?sig=1 with key ${'k'.repeat(40)} ${'word '.repeat(100)}`));
    expect(line).toContain('Could not fetch [url] with key [token]');
    expect(line.length).toBeLessThan(220);
  });

  it('falls back to the message, and logs only the name of a zod error', () => {
    expect(describeFalError(new Error('timed out'))).toBe('Error: timed out');
    expect(describeFalError(Object.assign(new Error('received "secret"'), { name: 'ZodError' }))).toBe('ZodError');
    expect(describeFalError(undefined)).toBe('Error');
  });
});
