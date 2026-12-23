import type { CommandInfo } from 'claude-code'

// Skills and prompts the person added or installed themselves: not built-ins, not a connector's.
export const own = (commands: readonly CommandInfo[]) =>
  commands.filter(c => (c.source === 'user' || c.source === 'plugin') && c.name !== 'quickbar')
