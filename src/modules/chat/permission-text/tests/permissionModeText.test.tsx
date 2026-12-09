import { fireEvent, render, screen } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { i18n } from '@/modules/i18n';
import ComposerPermissionMenu from '@/modules/chat/composer/ComposerPermissionMenu';
import chatInterfaceSource from '@/modules/chat/ChatInterface.tsx?raw';
import type { PermissionMode } from '@/shared/types';

// `default` and `acceptEdits` describe the workspace, not a bare Claude Code install: the
// entrypoint (server-entrypoint.sh, "Tier-based permissions") pre-allows or denies edits and
// commands in ~/.claude/settings.json, which CloudCLI loads.

/**
 * Upstream describes every provider's modes with the Codex texts (`codex.descriptions.*`).
 * The overlay gives Claude Code its own sentences and leaves the other providers alone.
 */

// `plan` is not offered to Claude in the chat: the server overlay (red-dwarf#3312) drops it from
// Claude's permissionModes, so it has no sentence of its own here.
const CLAUDE_MODES: PermissionMode[] = ['default', 'auto', 'acceptEdits'];

const CS: Record<string, string> = {
  default: 'Zeptá se jen na to, co pracovna nepovolila předem. Tvůrce má úpravy souborů i příkazy povolené.',
  auto: 'Běžně pracuje bez ptaní. Kroky posuzuje bezpečnostní kontrola, rizikové zastaví.',
  acceptEdits: 'Jako Výchozí, povolené úpravy souborů v projektu dělá bez ptaní. Zákazy pracovny platí dál.',
};

const EN: Record<string, string> = {
  default: 'Asks only about what the workspace has not allowed in advance. Builders have file edits and commands allowed.',
  auto: 'Normally works without asking. A safety check reviews the steps and stops risky ones.',
  acceptEdits: 'Like Default, and makes permitted edits of project files without asking. Workspace denials still apply.',
};

function openMenu(providerKey: string, modes: PermissionMode[]) {
  const providerLabel = i18n.t(`chat:messageTypes.${providerKey}`);
  const view = render(
    <ComposerPermissionMenu
      permissionMode="default"
      permissionModes={modes}
      onSelectPermissionMode={() => undefined}
      providerLabel={providerLabel}
    />,
  );
  fireEvent.click(screen.getByRole('button', { expanded: false }));
  return view;
}

const menuText = () => document.querySelector('[role="menu"]')?.textContent ?? '';

describe('permission mode descriptions', () => {
  const original = i18n.language;
  afterAll(async () => {
    await i18n.changeLanguage(original);
  });

  describe.each([
    ['cs', CS],
    ['en', EN],
    ['de', EN],
  ])('in %s', (language, expected) => {
    beforeAll(async () => {
      await i18n.changeLanguage(language);
    });

    test('Claude shows Claude Code sentences, not the Codex ones', () => {
      const view = openMenu('claude', CLAUDE_MODES);
      for (const mode of CLAUDE_MODES) {
        expect(menuText()).toContain(expected[mode]);
        expect(menuText()).not.toContain(i18n.t(`chat:codex.descriptions.${mode}`));
      }
      view.unmount();
    });

    test('Codex keeps its own sentences', () => {
      const view = openMenu('codex', ['default', 'acceptEdits']);
      for (const mode of ['default', 'acceptEdits']) {
        expect(menuText()).toContain(i18n.t(`chat:codex.descriptions.${mode}`));
        expect(menuText()).not.toContain(expected[mode]);
      }
      view.unmount();
    });
  });

  test('a Claude mode without its own sentence falls back to the shared one', async () => {
    await i18n.changeLanguage('cs');
    const view = openMenu('claude', ['bypassPermissions']);
    expect(menuText()).toContain(i18n.t('chat:codex.descriptions.bypassPermissions'));
    view.unmount();
  });

  // The menu recognises Claude by the label ChatInterface passes in. If upstream computes
  // that label differently, Claude would silently get the Codex texts again.
  test('ChatInterface still names Claude with messageTypes.claude', () => {
    expect(chatInterfaceSource).toContain(": t('messageTypes.claude');");
    expect(chatInterfaceSource).toContain('providerLabel={selectedProviderLabel}');
  });
});
