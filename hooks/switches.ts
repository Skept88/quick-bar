// Drops switched-off skills from the list Claude is shown. Each entry starts "- name: description".
export const withoutSkills = (listing: string, off: readonly string[]): string =>
  listing
    .split(/\n(?=- )/)
    .filter(entry => !off.some(name => entry.startsWith(`- ${name}:`) || entry.trimEnd() === `- ${name}`))
    .join('\n')

export const groupOf = (name: string): string => (name.includes(':') ? name.split(':')[0]! : 'My skills')
