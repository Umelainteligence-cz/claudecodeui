import type { TFunction } from 'i18next';

import { i18n } from '@/modules/i18n';
import csClaudeModes from '@/modules/chat/permission-text/locales/cs/claudeModes.json';
import enClaudeModes from '@/modules/chat/permission-text/locales/en/claudeModes.json';

/** The overlay's own namespace, registered here so it needs no anchor in the i18n module. */
const CLAUDE_MODES_NS = 'claudeModes';

const bundles: Record<string, unknown> = { en: enClaudeModes, cs: csClaudeModes };
for (const [lng, bundle] of Object.entries(bundles)) {
  if (!i18n.hasResourceBundle(lng, CLAUDE_MODES_NS)) {
    i18n.addResourceBundle(lng, CLAUDE_MODES_NS, bundle, true, false);
  }
}

/**
 * Sentence under a permission mode in the composer menu. Upstream reads `codex.descriptions.*`
 * for every provider, so Claude Code was described with Codex behaviour. `t` is the `chat`
 * namespace; `providerLabel` is what ChatInterface computes from the same `messageTypes.*` keys.
 */
export function permissionModeDescription(t: TFunction, providerLabel: string, mode: string): string {
  const shared = `codex.descriptions.${mode}`;
  const keys = providerLabel === t('messageTypes.claude') ? [`${CLAUDE_MODES_NS}:${mode}`, shared] : [shared];
  return String(t(keys, { defaultValue: '' }));
}
