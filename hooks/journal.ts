import type { EngineInterface } from 'claude-code'

import type { Item } from '../types'

export const JOURNAL = 'Focus Journal'
const NAME = /focus[\s_-]*journal/i

const starter = (label: string, ask: string): Item => ({
  id: `journal:${label}`,
  kind: 'prompt',
  label,
  cat: JOURNAL,
  text: `Use my Focus Journal (load its instructions from Eden or my skills first). ${ask}`,
})

// Shown only to people who have Focus Journal, and never written into their saved bar.
export const JOURNAL_ITEMS: Item[] = [
  starter('Setup', 'Set up the journal and map my project.'),
  starter('Check-in', "Run my check-in and tell me today's lever."),
  starter('Breakdown', 'Break down a goal or skill with me: ___'),
  starter('Leverage', 'Map my leverage. Where would a small push move my build the most for my current goals?'),
]

// True or false once known; undefined when it could not be checked yet (a connector still starting).
export async function findJournal($: EngineInterface): Promise<boolean | undefined> {
  try {
    const commands = await $.command.list()
    const tools = await $.tool.list()
    if ([...commands, ...tools].some(x => NAME.test(x.name))) return true
    const eden = tools.find(t => t.name.endsWith('__eden_list_custom_ai'))
    if (!eden) return undefined
    // Read-only: the names of the person's own Custom AIs, looked at here and not kept.
    const server = eden.name.slice('mcp__'.length, -'__eden_list_custom_ai'.length)
    const { content } = await $.mcp.call(server, 'eden_list_custom_ai', {})
    const text = content.map(part => ('text' in part ? String(part.text) : '')).join('')
    const found = JSON.parse(text) as { customAIs?: { name?: string }[] }
    return (found.customAIs ?? []).some(ai => NAME.test(ai.name ?? ''))
  } catch {
    return undefined
  }
}
