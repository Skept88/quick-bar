import type { Ask, Config } from '../types'

export const TOOL = {
  name: 'configure',
  description:
    'Read or change the Quick Bar, the row of buttons above the prompt. Call action "get" first. Actions: get; set_mode (mode: fill or run); add_category, remove_category (category); hide_category or show_category (switches an icon off or on and keeps its buttons); add_prompt (label, text, category; ___ marks a blank); add_skill (name of an installed skill or command, category); remove (label). Changes are only proposed: the person has to press Apply on the bar. This cannot install anything.',
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['get', 'set_mode', 'add_category', 'remove_category', 'hide_category', 'show_category', 'add_prompt', 'add_skill', 'remove'] },
      mode: { type: 'string', enum: ['fill', 'run'] },
      category: { type: 'string' },
      label: { type: 'string' },
      text: { type: 'string' },
      name: { type: 'string' },
    },
    required: ['action'],
  },
}

export const GUIDE = `Help me set up Quick Bar, the row of buttons above my prompt box, using its configure tool. Use plain language and ask ONE question at a time.
1. In two or three lines, tell me what Quick Bar is and what is on it now.
2. Ask whether clicking a button should put the text in my box (I press Enter) or send it straight away.
3. Ask what I mostly do, then suggest which categories and prompts to keep, remove or add, and propose the changes I agree to. Nothing changes until I press Apply on the bar, so remind me to.
4. Ask if there is anything I type again and again, and save it as a button.
5. Finish by telling me: hover an icon to see its name, the power icon switches skills on or off for this chat, the sliders icon edits the bar, and a + button installs a missing skill only after I accept.`

// Returns the changed bar, or a sentence saying why nothing changed.
export const apply = (c: Config, a: Ask, installed: readonly string[]): Config | string => {
  const category = a.category?.trim()
  const withCategory = (name: string) => (c.cats.includes(name) ? c.cats : [...c.cats, name])
  if (a.action === 'set_mode') return a.mode === 'fill' || a.mode === 'run' ? { ...c, mode: a.mode } : 'mode must be fill or run.'
  if (a.action === 'add_category') return category ? { ...c, cats: withCategory(category) } : 'category is required.'
  if (a.action === 'remove_category') {
    if (!category || !c.cats.includes(category)) return 'No such category.'
    return { ...c, cats: c.cats.filter(x => x !== category), items: c.items.filter(i => i.cat !== category) }
  }
  if (a.action === 'hide_category' || a.action === 'show_category') {
    if (!category || !c.cats.includes(category)) return 'No such category.'
    const others = (c.hidden ?? []).filter(x => x !== category)
    return { ...c, hidden: a.action === 'hide_category' ? [...others, category] : others }
  }
  if (a.action === 'add_prompt') {
    const label = a.label?.trim()
    if (!label || !a.text?.trim() || !category) return 'label, text and category are required.'
    const item = { id: `prompt:${label}`, kind: 'prompt' as const, label, cat: category, text: a.text, fromChat: true as const }
    return { ...c, cats: withCategory(category), items: [...c.items.filter(i => i.id !== item.id), item] }
  }
  if (a.action === 'add_skill') {
    const name = a.name?.trim()
    if (!name || !category) return 'name and category are required.'
    if (!installed.includes(name)) return `${name} is not installed.`
    const item = { id: name, kind: 'command' as const, label: a.label?.trim() || name.split(':').pop()!, cat: category, fromChat: true as const }
    return { ...c, cats: withCategory(category), items: [...c.items.filter(i => i.id !== name), item] }
  }
  if (a.action === 'remove') {
    const left = c.items.filter(i => i.label !== a.label)
    return left.length === c.items.length ? 'No button has that label.' : { ...c, items: left }
  }
  return 'Unknown action.'
}

// What the person reads before pressing Apply: the whole of what would be saved.
export const describe = (a: Ask): string =>
  ({
    set_mode: a.mode === 'run' ? 'Send buttons straight away when clicked' : 'Put button text in the box when clicked',
    add_category: `Add the category ${a.category}`,
    remove_category: `Delete the category ${a.category} and all its buttons`,
    hide_category: `Switch off the ${a.category} icon`,
    show_category: `Switch on the ${a.category} icon`,
    add_prompt: `Add or replace the button "${a.label}" in ${a.category}, with this text: ${a.text}`,
    add_skill: `Add a button for ${a.name} in ${a.category}`,
    remove: `Remove the button "${a.label}"`,
  })[a.action ?? ''] ?? 'Unknown change'

export const applyAll = (c: Config, asks: readonly Ask[], installed: readonly string[]): Config =>
  asks.reduce((bar, ask) => {
    const next = apply(bar, ask, installed)
    return typeof next === 'string' ? bar : next
  }, c)
