import { describe, expect, it } from 'vitest';
import { instrument } from '../src/instrument.ts';

const attribute = 'data-source-inspector-file';

function run(code: string): string | null {
  return instrument(code, {
    filePath: '/project/src/App.tsx',
    relativePath: 'src/App.tsx',
    attribute,
  });
}

function attributesOf(code: string): string[] {
  return [...code.matchAll(new RegExp(`${attribute}="([^"]*)"`, 'gu'))].map(
    (match) => match[1] ?? '',
  );
}

describe('instrument', () => {
  it('returns null when the file contains no JSX', () => {
    expect(run('export const answer = 42;')).toBeNull();
  });

  it('tags an element with its one-based line and column', () => {
    const code = ['export function App() {', '  return <div>hi</div>;', '}'].join('\n');

    expect(attributesOf(run(code) ?? '')).toStrictEqual(['src/App.tsx:2:10']);
  });

  it('tags self-closing elements and components alike', () => {
    const code = 'export const App = () => <Panel><br /></Panel>;';

    expect(attributesOf(run(code) ?? '')).toStrictEqual([
      'src/App.tsx:1:26',
      'src/App.tsx:1:33',
    ]);
  });

  it('tags JSX nested inside attribute expressions', () => {
    const code = 'export const App = () => <Tabs icon={<Icon />} />;';

    expect(attributesOf(run(code) ?? '')).toContain('src/App.tsx:1:38');
  });

  it('leaves fragments alone but still walks their children', () => {
    const code = 'export const App = () => <><span>a</span></>;';
    const output = run(code) ?? '';

    expect(attributesOf(output)).toStrictEqual(['src/App.tsx:1:28']);
    expect(output).toContain('<>');
  });

  it('leaves named fragments alone but still walks their children', () => {
    const code =
      'export const App = () => <Fragment key="a"><React.Fragment><b /></React.Fragment></Fragment>;';
    const output = run(code) ?? '';

    expect(output).toContain('<Fragment key="a"><React.Fragment><b ');
    expect(attributesOf(output)).toHaveLength(1);
  });

  it('returns null when the only JSX is a fragment', () => {
    expect(run('export const App = () => <Fragment>hi</Fragment>;')).toBeNull();
  });

  it('changes nothing but the attributes, so every line stays where it was', () => {
    const code = [
      "'use client';",
      '',
      '// A comment, then a blank line.',
      '',
      'export function App() {',
      '  return (',
      '    <Tabs',
      '      icon={<Icon />} // trailing comment',
      '    >',
      '',
      '      <List<string> items={[]} />',
      '      <a>1 &gt; 0</a>',
      '    </Tabs>',
      '  );',
      '}',
      '',
    ].join('\n');
    const output = run(code) ?? '';

    expect(attributesOf(output)).toHaveLength(4);
    expect(output.replaceAll(new RegExp(` ${attribute}="[^"]*"`, 'gu'), '')).toBe(code);
  });

  it('places the attribute after a spread, which could otherwise override it', () => {
    expect(run('export const App = (props) => <div {...props} />;')).toContain(
      `<div {...props} ${attribute}="src/App.tsx:1:31" />`,
    );
  });

  it('escapes characters that end or alter a JSX string', () => {
    const output = instrument('export const App = () => <div />;', {
      filePath: '/project/src/a&b".tsx',
      relativePath: 'src/a&b".tsx',
      attribute,
    });

    expect(output).toContain(`${attribute}="src/a&amp;b&quot;.tsx:1:26"`);
  });

  it('does not add a second attribute when one is already present', () => {
    const code = `export const App = () => <div ${attribute}="kept:1:1" />;`;

    expect(attributesOf(run(code) ?? '')).toStrictEqual(['kept:1:1']);
  });

  it('keeps type annotations so the downstream JSX compiler can still parse them', () => {
    const code = 'export const App = (props: { id: string }) => <div>{props.id}</div>;';

    expect(run(code)).toContain('props: {');
  });

  it('uses a custom attribute name', () => {
    const output = instrument('export const App = () => <div />;', {
      filePath: '/project/src/App.tsx',
      relativePath: 'src/App.tsx',
      attribute: 'data-loc',
    });

    expect(output).toContain('data-loc="src/App.tsx:1:26"');
  });
});
