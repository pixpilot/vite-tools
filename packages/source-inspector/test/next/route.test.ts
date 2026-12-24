import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withSourceInspector } from '../../src/next/index.ts';
import { createOpenRoute, POST } from '../../src/next/route.ts';
import { shareRoot } from '../../src/next/shared-root.ts';

vi.mock('node:child_process', () => ({
  spawn: vi.fn(() => ({ on: vi.fn(), unref: vi.fn() })),
}));

const { platform } = process;

function setPlatform(value: string): void {
  Object.defineProperty(process, 'platform', { value });
}

function open(
  query: string,
  init: RequestInit = {},
  handler: (request: Request) => Response = POST,
): number {
  const url = `http://localhost:3000/api/source-inspector/open?${query}`;
  return handler(new Request(url, { method: 'POST', ...init })).status;
}

const validQuery = 'file=app/page.tsx&line=3&column=5';

describe('open route', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(spawn).mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    setPlatform(platform);
    shareRoot(process.cwd());
  });

  it('launches the configured editor at the location', () => {
    setPlatform('linux');

    expect(open(validQuery, {}, createOpenRoute({ editor: 'cursor' }))).toBe(204);
    expect(spawn).toHaveBeenCalledWith(
      'cursor',
      ['--goto', expect.stringMatching(/app[/\\]page\.tsx:3:5$/u)],
      expect.objectContaining({ detached: true }),
    );
  });

  it.each(['production', 'test'])('answers 404 when NODE_ENV is %s', (environment) => {
    vi.stubEnv('NODE_ENV', environment);

    expect(open(validQuery)).toBe(404);
    expect(spawn).not.toHaveBeenCalled();
  });

  it('rejects anything but a POST', () => {
    expect(open(validQuery, { method: 'GET' })).toBe(405);
    expect(spawn).not.toHaveBeenCalled();
  });

  it.each([
    ['a path outside the app', 'file=..%2F..%2Fsecrets.txt&line=1&column=1'],
    ['a missing file', 'line=1&column=1'],
    ['a non-numeric line', 'file=app/page.tsx&line=nope&column=1'],
  ])('rejects %s', (_case, query) => {
    expect(open(query)).toBe(400);
    expect(spawn).not.toHaveBeenCalled();
  });

  it('opens files under the root set in the Next config, and nothing above it', () => {
    setPlatform('linux');
    withSourceInspector({}, { root: '../..' });

    expect(open('file=packages/ui/button.tsx&line=3&column=5')).toBe(204);
    expect(spawn).toHaveBeenCalledWith(
      expect.any(String),
      ['--goto', `${resolve(process.cwd(), '../../packages/ui/button.tsx')}:3:5`],
      expect.anything(),
    );
    expect(open('file=../secrets.txt&line=1&column=1')).toBe(400);
  });

  it('opens a file in a route group on Windows, with its path quoted', () => {
    setPlatform('win32');

    expect(open('file=app/(shop)/page.tsx&line=3&column=5')).toBe(204);
    expect(spawn).toHaveBeenCalledWith(
      expect.any(String),
      ['/d', '/s', '/c', expect.stringMatching(/ "[^"]*\(shop\)[^"]*:3:5""$/u)],
      expect.objectContaining({ windowsVerbatimArguments: true }),
    );
  });

  it('rejects shell metacharacters on Windows', () => {
    setPlatform('win32');

    expect(open('file=app/a%26calc.tsx&line=1&column=1')).toBe(400);
    expect(spawn).not.toHaveBeenCalled();
  });

  it('refuses other websites but accepts the app itself', () => {
    expect(open(validQuery, { headers: { 'sec-fetch-site': 'cross-site' } })).toBe(403);
    expect(open(validQuery, { headers: { 'sec-fetch-site': 'same-site' } })).toBe(403);
    expect(spawn).not.toHaveBeenCalled();
    expect(open(validQuery, { headers: { 'sec-fetch-site': 'same-origin' } })).toBe(204);
  });
});
