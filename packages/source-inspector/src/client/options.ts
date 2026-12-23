import type {
  InspectorClientOptions,
  ToggleButtonAnchor,
  ToggleButtonInset,
  ToggleButtonOptions,
  ToggleButtonPosition,
} from '../types.ts';
import type { ButtonPlacement, ClientOptions } from './types.ts';

const defaultButtonOffset = 12;
const defaultButtonAnchor: ToggleButtonAnchor = 'bottom-right';

export const defaultAttribute = 'data-source-inspector-file';

function normalizeToggleButton(
  toggleButton: InspectorClientOptions['toggleButton'],
): ToggleButtonOptions {
  if (toggleButton === false) return { show: false };
  if (toggleButton === undefined || toggleButton === true) return {};
  return toggleButton;
}

/** `center-*` pins the midpoint of the button, so it also needs the pull-back transform. */
function resolveAnchorPlacement(
  anchor: ToggleButtonAnchor,
  offset: number,
): ButtonPlacement {
  const inset = `${offset}px`;
  const placement: ButtonPlacement = anchor.endsWith('left')
    ? { left: inset }
    : { right: inset };

  if (anchor.startsWith('center')) {
    placement.top = '50%';
    placement.transform = 'translateY(-50%)';
  } else if (anchor.startsWith('top')) {
    placement.top = inset;
  } else {
    placement.bottom = inset;
  }

  return placement;
}

function resolveInsetPlacement(
  inset: ToggleButtonInset,
  offset: number,
): ButtonPlacement {
  const placement: ButtonPlacement = {};
  if (inset.top !== undefined) placement.top = `${inset.top}px`;
  if (inset.right !== undefined) placement.right = `${inset.right}px`;
  if (inset.bottom !== undefined) placement.bottom = `${inset.bottom}px`;
  if (inset.left !== undefined) placement.left = `${inset.left}px`;

  // An axis nobody pinned would leave the button at the top-left of the viewport, so fall
  // back to the default corner for whichever one was left out.
  const fallback = resolveAnchorPlacement(defaultButtonAnchor, offset);
  if (placement.top === undefined && placement.bottom === undefined) {
    if (fallback.bottom !== undefined) placement.bottom = fallback.bottom;
  }
  if (placement.left === undefined && placement.right === undefined) {
    if (fallback.right !== undefined) placement.right = fallback.right;
  }

  return placement;
}

function resolveButtonPlacement(
  position: ToggleButtonPosition | undefined,
  offset: number,
): ButtonPlacement {
  if (position === undefined) return resolveAnchorPlacement(defaultButtonAnchor, offset);
  if (typeof position === 'string') return resolveAnchorPlacement(position, offset);
  return resolveInsetPlacement(position, offset);
}

/** Where the client sends its requests and keeps its state; each adapter has its own. */
export interface ClientContext {
  openUrl: string;
  storageKey: string;
}

/** Runs in the browser for the Next adapter, so nothing here may touch Node. */
export function resolveClientOptions(
  options: InspectorClientOptions,
  context: ClientContext,
): ClientOptions {
  const button = normalizeToggleButton(options.toggleButton);
  const highlight = options.highlight ?? {};

  return {
    attribute: options.attribute ?? defaultAttribute,
    openUrl: context.openUrl,
    hotkey: options.hotkey === false ? [] : (options.hotkey ?? ['alt', 'shift']),
    defaultEnabled: options.defaultEnabled ?? false,
    persist: options.persist ?? true,
    escapeToExit: options.escapeToExit ?? true,
    exitAfterClick: options.exitAfterClick ?? true,
    storageKey: context.storageKey,
    button: {
      show: button.show ?? true,
      placement: resolveButtonPlacement(
        button.position,
        button.offset ?? defaultButtonOffset,
      ),
      label: button.label ?? 'Inspect source',
    },
    highlight: {
      color: highlight.color ?? '#3b82f6',
      background: highlight.background ?? 'rgb(59 130 246 / 18%)',
      showLabel: highlight.showLabel ?? true,
    },
  };
}
