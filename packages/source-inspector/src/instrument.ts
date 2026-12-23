import ts from 'typescript';

export interface InstrumentOptions {
  /** Path used for diagnostics and to pick the TSX/JSX parser. */
  filePath: string;
  /** Value written into the attribute, prefixed to `:line:column`. */
  relativePath: string;
  /** Attribute name to add to every JSX element. */
  attribute: string;
}

function hasAttribute(attributes: ts.JsxAttributes, name: string): boolean {
  return attributes.properties.some(
    (property) =>
      ts.isJsxAttribute(property) &&
      ts.isIdentifier(property.name) &&
      property.name.text === name,
  );
}

/** `<Fragment>` and `<React.Fragment>`: React warns about any extra prop on them. */
function isFragmentTag(tagName: ts.JsxTagNameExpression): boolean {
  const name = ts.isPropertyAccessExpression(tagName) ? tagName.name : tagName;
  return ts.isIdentifier(name) && name.text === 'Fragment';
}

/** JSX attribute strings have no backslash escapes, only HTML entities. */
function escapeAttribute(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
}

/**
 * Tags every JSX element with `attribute="<relativePath>:<line>:<column>"` so the browser
 * client can map a DOM node back to the source that produced it.
 *
 * The attributes are spliced into the original text rather than re-printed from the syntax
 * tree: neither adapter emits a source map, so every line has to stay where it was for
 * stack traces and breakpoints to point at the right one.
 *
 * Returns `null` when the file contains no JSX elements and therefore needs no rewrite.
 */
export function instrument(code: string, options: InstrumentOptions): string | null {
  const sourceFile = ts.createSourceFile(
    options.filePath,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  let hasJsx = false;
  const insertions: { position: number; text: string }[] = [];

  const tag = (node: ts.JsxOpeningElement | ts.JsxSelfClosingElement): void => {
    if (hasAttribute(node.attributes, options.attribute)) return;

    const { line, character } = sourceFile.getLineAndCharacterOfPosition(
      node.getStart(sourceFile),
    );
    const value = `${options.relativePath}:${line + 1}:${character + 1}`;
    insertions.push({
      // After the last attribute, so a spread in front of it cannot override the value.
      position: node.attributes.end,
      text: ` ${options.attribute}="${escapeAttribute(value)}"`,
    });
  };

  const visit = (node: ts.Node): void => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      !isFragmentTag(node.tagName)
    ) {
      hasJsx = true;
      tag(node);
    }

    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  if (!hasJsx) return null;

  // An element nested in an attribute is visited after, but inserted before, its parent.
  insertions.sort((a, b) => a.position - b.position);

  let output = '';
  let copied = 0;
  for (const { position, text } of insertions) {
    output += code.slice(copied, position) + text;
    copied = position;
  }
  return output + code.slice(copied);
}
