import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Ask, Config, Item, Step } from '../types'
import { fresh, guess, PACKS, SEED, SKILLS_CLI, SOURCES, STARTERS, withStarters } from './catalog'
import { groupOf, withoutSkills } from './switches'
import { apply, applyAll, describe, GUIDE, TOOL } from './chat'
import { drawing, ICONS } from './icons'
import { layout, MORE } from './layout'
import { own } from './news'
import { findJournal, JOURNAL, JOURNAL_ITEMS } from './journal'

const PANE = 'quickbar'
const journal = atom({ plugin: 'quickbar', key: 'journal' } as const, null)
const proposed = atom({ plugin: 'quickbar', key: 'proposed' } as const, [])
const news = atom({ plugin: 'quickbar', key: 'news' } as const, [])
const welcomed = atom({ plugin: 'quickbar', key: 'welcomed' } as const, false)
// Held in session state, so each chat has its own switches and a new one starts with everything on.
const off = atom({ plugin: 'quickbar', key: 'off' } as const, [])
const group = atom({ plugin: 'quickbar', key: 'group' } as const, null)
const pending = atom({ plugin: 'quickbar', key: 'pending' } as const, null)
const config = atom({ plugin: 'quickbar', key: 'config' } as const, null)
const open = atom({ plugin: 'quickbar', key: 'open' } as const, null)
const step = atom({ plugin: 'quickbar', key: 'step' } as const, 'mode')
const tab = atom({ plugin: 'quickbar', key: 'tab' } as const, 'Build')
const query = atom({ plugin: 'quickbar', key: 'query' } as const, '')
const picked = atom({ plugin: 'quickbar', key: 'picked' } as const, PACKS.filter(p => p.isStarter).map(p => p.id))
const notice = atom({ plugin: 'quickbar', key: 'notice' } as const, '')
const promptName = atom({ plugin: 'quickbar', key: 'promptName' } as const, '')

// The atom redraws; the store remembers across sessions.
async function save($: EngineInterface, change: (c: Config) => Config) {
  const next = change((await read($, config)) ?? fresh('fill'))
  await update($, config, () => next)
  await $.store.set('config', next)
}

async function show($: EngineInterface, to?: Step) {
  const has = (await read($, config)) !== null
  await update($, step, () => to ?? (has ? 'edit' : 'mode'))
  await $.ui.open({ id: PANE, title: 'Quick Bar', focus: true })
}

async function use($: EngineInterface, item: Item, mode: Config['mode']) {
  await update($, open, () => null)
  const text = item.kind === 'command' ? `/${item.id} ` : (item.text ?? '')
  const blank = text.indexOf('___')
  if (blank >= 0) {
    await $.prompt.fill({ text: text.replace('___', ''), cursor: blank })
  } else if (mode === 'fill' || item.fromChat) {
    await $.prompt.fill({ text })
  } else if (item.kind === 'command') {
    await $.command.run({ command: item.id })
  } else {
    await $.prompt.submit({ text })
  }
}

async function addPrompt($: EngineInterface, text: string) {
  const name = (await read($, promptName)).trim()
  if (!name || !text.trim()) {
    await update($, notice, () => 'Give the prompt a name, and some text.')
    return
  }
  const cat = await read($, tab)
  await save($, c => ({ ...c, items: [...c.items.filter(i => i.id !== `prompt:${name}`), { id: `prompt:${name}`, kind: 'prompt', label: name, cat, text }] }))
  await update($, promptName, () => '')
  await update($, notice, () => `Added "${name}" to ${cat}.`)
}

async function flip($: EngineInterface, names: string[]) {
  await update($, off, was => (names.every(n => was.includes(n)) ? was.filter(n => !names.includes(n)) : [...new Set([...was, ...names])]))
  $.ui.invalidate('prompt.attachment')
}

async function greet($: EngineInterface, seen: boolean) {
  await update($, welcomed, () => seen)
  await $.store.set('welcomed', seen)
}

// 'known' is what the person has already been asked about. The first look only records what is there.
async function lookForNew($: EngineInterface) {
  const names = own(await $.command.list()).map(x => x.name)
  const known = await $.store.get('known')
  if (!Array.isArray(known)) {
    await $.store.set('known', names)
    return
  }
  const onBar = new Set(((await read($, config))?.items ?? STARTERS).map(i => i.id))
  await update($, news, () => names.filter(n => !known.includes(n) && !onBar.has(n)))
}

async function answered($: EngineInterface, names: string[]) {
  const known = await $.store.get('known')
  await $.store.set('known', [...new Set([...(Array.isArray(known) ? (known as string[]) : []), ...names])])
  await update($, news, was => was.filter(n => !names.includes(n)))
}

async function addNew($: EngineInterface, name: string) {
  const info = (await $.command.list()).find(x => x.name === name)
  const cat = guess(name, info?.description ?? '')
  await save($, c => ({
    ...c,
    cats: c.cats.includes(cat) ? c.cats : [...c.cats, cat],
    items: [...c.items.filter(i => i.id !== name), { id: name, kind: 'command', label: name.split(':').pop() ?? name, cat }],
  }))
  await answered($, [name])
  $.ui.toast(`Added ${name} to ${cat}.`)
}

// Switching an icon off keeps its buttons, so switching it back on restores them.
const toggle = (c: Config, name: string): Config => {
  const hidden = c.hidden ?? []
  return { ...c, hidden: hidden.includes(name) ? hidden.filter(x => x !== name) : [...hidden, name] }
}

// Installers start in the home folder, never the project, so a project cannot plant a fake npx or claude.
async function lookForJournal($: EngineInterface) {
  if ((await read($, journal)) !== null) return
  const found = await findJournal($)
  if (found !== undefined) await update($, journal, () => found)
}

// npx is a .cmd file on Windows, which only starts through cmd. Every argument is a fixed constant.
async function run($: EngineInterface, argv: string[]) {
  const isWindows = (await $.env.get('OS')) === 'Windows_NT'
  const home = isWindows ? await $.env.get('USERPROFILE') : await $.env.get('HOME')
  if (!home) throw new Error('No home folder to install from.')
  return $.process.run(isWindows && argv[0] === 'npx' ? ['cmd', '/c', ...argv] : argv, {
    cwd: home,
    env: { NoDefaultCurrentDirectoryInExePath: '1', npm_config_registry: 'https://registry.npmjs.org/' },
    timeoutMs: 180000,
  })
}

// Runs only from the Install button of the confirmation, never on the first click.
async function accept($: EngineInterface, id: string) {
  const source = SOURCES[id]
  const item = STARTERS.find(s => s.id === id)
  if (!source || !item) return
  await update($, pending, () => null)
  $.ui.toast(`Installing ${item.label}...`)
  let ok = false
  try {
    // The last step that installs decides; adding or enabling what is already there may fail harmlessly.
    for (const argv of source.steps) {
      const ran = await run($, argv)
      if (argv.includes('install') || argv.includes(SKILLS_CLI)) ok = ran.exitCode === 0
    }
  } catch {
    ok = false
  }
  if (ok) await save($, c => (c.items.some(i => i.id === id) ? c : { ...c, items: [...c.items, item] }))
  const message = ok
    ? `${item.label} installed. Run /reload-plugins (or start a new session) to use it.`
    : `Could not install ${item.label}. See github.com/${source.repo}`
  await update($, notice, () => message)
  $.ui.toast(message)
}

async function install($: EngineInterface) {
  const ids = await read($, picked)
  const failed: string[] = []
  for (const pack of PACKS.filter(p => ids.includes(p.id))) {
    await update($, notice, () => `Installing ${pack.id}...`)
    try {
      // Adding a marketplace that is already there fails harmlessly; the install is what counts.
      await run($, ['claude', 'plugin', 'marketplace', 'add', pack.repo])
      const ran = await run($, ['claude', 'plugin', 'install', pack.id])
      if (ran.exitCode !== 0) failed.push(pack.id)
    } catch {
      failed.push(pack.id)
    }
  }
  await update($, notice, () =>
    failed.length
      ? `Could not install: ${failed.join(', ')}. In a terminal run: claude plugin install <name>`
      : 'Installed. Run /reload-plugins (or start a new session), then tick them below.',
  )
  await update($, step, () => 'edit')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'quickbar', description: 'Set up or edit your quick bar' })
    await $.tool.register(TOOL)
    const seen = (await $.store.get('welcomed')) === true
    await update($, welcomed, () => seen)
    const stored = (await $.store.get('config')) as Config | undefined
    const current = stored && (stored.seed ?? 1) < SEED ? withStarters(stored) : stored
    if (current !== stored) await $.store.set('config', current)
    await update($, config, () => current ?? null)
    await lookForNew($)
    void lookForJournal($)
    return next(e)
  })

  // Catches skills and prompts added while the chat is open.
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    await lookForNew($)
    await lookForJournal($)
    return done
  })

  on('tool.call', { tool: 'mcp__quickbar__configure' }, async ($, e) => {
    const ask = e as unknown as Ask
    const now = (await read($, config)) ?? fresh('fill')
    const installed = (await $.command.list()).map(x => x.name)
    const waiting = await read($, proposed)
    if (ask.action === 'get') {
      const items = now.items.map(({ label, cat, kind, id, text }) => ({ label, category: cat, kind, id, text }))
      return { result: JSON.stringify({ mode: now.mode, categories: now.cats, buttons: items, installed, waitingForApply: waiting }) }
    }
    const next = apply(applyAll(now, waiting, installed), ask, installed)
    if (typeof next === 'string') return { result: next }
    await update($, proposed, was => [...was, ask])
    return { result: 'Not applied yet. It is waiting for the person to press Apply on the bar.' }
  })

  on('command.run', { command: 'quickbar' }, async ($, e) => {
    if (e.args.trim() === 'welcome') {
      await greet($, false)
      return { text: 'The welcome choice is showing above the prompt.' }
    }
    await show($)
    return { text: 'Quick Bar opened.' }
  })

  on('prompt.attachment', { type: 'skill_listing' }, async ($, e, next) =>
    next({ ...e, text: withoutSkills(e.text, await read($, off)) }),
  )

  // The list may already have been sent earlier in the chat, so the call itself is refused too.
  on('tool.call', { tool: 'Skill' }, async ($, e, next) =>
    (await read($, off)).includes(e.skill)
      ? { deny: `The person switched the ${e.skill} skill off for this chat in Quick Bar. Carry on without it.` }
      : next(e),
  )

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    // Until someone changes it, the bar is the ready-made one.
    const saved = await read($, config)
    const c = saved ?? fresh('fill')
    const extra = (await read($, journal)) ? [JOURNAL] : []
    const cats = [...c.cats, ...extra]
    const items = extra.length ? [...c.items, ...JOURNAL_ITEMS] : c.items
    const current = await read($, open)
    const installed = new Set(current === null ? [] : (await $.command.list()).map(x => x.name))
    const tray = items.filter(i => i.cat === current && (i.kind === 'prompt' || installed.has(i.id) || i.id in SOURCES))
    const asked = await read($, pending)
    const offCount = (await read($, off)).length
    const Svg = e.surface === 'desktop' ? $.ui.resolve(e).Svg : null
    const off_ = c.hidden ?? []
    const { narrow, shown, hidden, size } = layout(e.props.bodyColumns, cats.filter(x => !off_.includes(x)))
    const icon = (key: string, name: string, onPress: () => Promise<unknown>, isOpen = false) => {
      const art = ICONS[name]
      if (!art) return <Button key={key} label={narrow ? name.slice(0, 2) : name} plain onPress={onPress} />
      if (!Svg) return <Button key={key} label={art.glyph} plain onPress={onPress} />
      return (
        <Button key={key} label={art.glyph} plain onPress={onPress}>
          <Svg source={drawing(art.lines, isOpen)} alt={name} width={size} height={size + 4} />
        </Button>
      )
    }
    const isNew = !saved && !(await read($, welcomed))
    const added = await read($, news)
    const waiting = await read($, proposed)
    const first = added[0]
    return (
      <Box flexDirection="column">
        {waiting.length > 0 && (
          <Box flexDirection="column">
            <Text bold>Claude wants to change your Quick Bar:</Text>
            {waiting.map(ask => (
              <Text>• {describe(ask)}</Text>
            ))}
            <Box gap="sm">
              <Button key="apply" label="Apply" variant="primary" onPress={async () => {
                const installed = (await $.command.list()).map(x => x.name)
                await save($, was => applyAll(was, waiting, installed))
                await update($, proposed, () => [])
              }} />
              <Button key="discard" label="Discard" onPress={() => update($, proposed, () => [])} />
            </Box>
          </Box>
        )}
        {first !== undefined && (
          <Box gap="sm" flexWrap="wrap" justifyContent="center">
            <Text>
              New: {first}
              {added.length > 1 ? ` (and ${added.length - 1} more)` : ''}. Add it to Quick Bar?
            </Text>
            <Button key="new-add" label="Add" variant="primary" onPress={() => addNew($, first)} />
            <Button key="new-no" label="No thanks" onPress={() => answered($, [first])} />
            {added.length > 1 && <Button key="new-none" label="Skip all" onPress={() => answered($, added)} />}
          </Box>
        )}
        {isNew && (
          <Box flexDirection="column">
            <Text bold>Welcome to Quick Bar. How would you like to set it up?</Text>
            <Box gap="sm" flexWrap="wrap">
              <Button key="welcome-chat" label="Set up in chat" variant="primary" onPress={async () => {
                await greet($, true)
                await $.prompt.submit({ text: GUIDE })
              }} />
              <Button key="welcome-guided" label="Guided setup" onPress={async () => {
                await greet($, true)
                await show($, 'mode')
              }} />
              <Button key="welcome-skip" label="Use it as it is" onPress={() => greet($, true)} />
            </Box>
            <Text dimColor>Chat: Claude asks you a few questions and builds it for you. Guided: you click through two steps.</Text>
          </Box>
        )}
        {current !== null && current !== MORE && (
          <Box gap="sm" flexWrap="wrap" justifyContent="center">
            <Text bold>{current}</Text>
            {tray.length === 0 && <Text dimColor>Nothing in {current} yet. Press Edit to add some.</Text>}
            {tray.map(item => (
              <Button
                key={`use-${item.id}`}
                label={item.kind === 'prompt' || installed.has(item.id) ? item.label : `+ ${item.label}`}
                onPress={() => (item.kind === 'prompt' || installed.has(item.id) ? use($, item, c.mode) : update($, pending, () => item.id))}
              />
            ))}
          </Box>
        )}
        {asked !== null && SOURCES[asked] && (
          <Box gap="sm" flexWrap="wrap">
            <Text>Install {asked} from github.com/{SOURCES[asked].repo}? It is third-party code that runs on your computer. This runs: {SOURCES[asked].steps.map(s => s.join(' ')).join(' ; ')}</Text>
            <Button key="yes" label="Install" onPress={() => accept($, asked)} />
            <Button key="no" label="Cancel" onPress={() => update($, pending, () => null)} />
          </Box>
        )}
        {/* Names sit on their own line above, so the icons never move under the pointer. */}
        {[...cats, 'Skills in this chat', saved ? 'Edit' : 'Customise'].map(name => (
          <Box key={`tip-${name}`} display="none" justifyContent="center" hover={{ scope: `qb-${name}`, display: 'flex' }}>
            <Text dimColor>{name}</Text>
          </Box>
        ))}
        {(current === MORE || (current !== null && hidden.includes(current))) && (
          <Box gap="sm" flexWrap="wrap" justifyContent="center">
            {hidden.map(cat => (
              <Button key={`more-${cat}`} label={cat} onPress={() => update($, open, () => cat)} />
            ))}
          </Box>
        )}
        <Box width="100%" flexWrap="nowrap" justifyContent="space-evenly" alignItems="center">
          {shown.map(cat => (
            <Box key={`wrap-${cat}`} hover={{ scope: `qb-${cat}` }}>
              {icon(`cat-${cat}`, cat, () => update($, open, was => (was === cat ? null : cat)), cat === current)}
            </Box>
          ))}
          {hidden.length > 0 && <Button key="qb-more" label={MORE} plain onPress={() => update($, open, was => (was === MORE ? null : MORE))} />}
          {!off_.includes('Skills') && (
            <Box key="wrap-switches" gap="sm" hover={{ scope: 'qb-Skills in this chat' }}>
              {icon('qb-switches', 'Skills', () => show($, 'switches'))}
              {offCount > 0 && !narrow && <Text dimColor>{offCount} off</Text>}
            </Box>
          )}
          <Box key="wrap-edit" hover={{ scope: `qb-${saved ? 'Edit' : 'Customise'}` }}>
            {icon('qb-edit', 'Edit', () => show($))}
          </Box>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text, Input, Select } = $.ui.resolve(e)
    const at = await read($, step)
    const note = await read($, notice)
    const c = (await read($, config)) ?? fresh('fill')

    if (at === 'switches') {
      const offList = await read($, off)
      const opened = await read($, group)
      const names = (await $.command.list()).filter(x => x.source !== 'builtin' && x.name !== 'quickbar').map(x => x.name)
      const groups = [...new Set(names.map(groupOf))].sort()
      return (
        <Box flexDirection="column">
          <Text bold>Skills in this chat</Text>
          <Text dimColor>Off means Claude will not use it on its own here; typing /name still works. New chats start with everything on. Background add-ons and connectors are not affected.</Text>
          {groups.map(g => {
            const members = names.filter(n => groupOf(n) === g)
            const on_ = members.filter(n => !offList.includes(n)).length
            return (
              <Box key={`g-${g}`} flexDirection="column">
                <Box gap="sm">
                  <Button key={`all-${g}`} label={`${on_ === 0 ? '☐' : on_ === members.length ? '☑' : '◪'} ${g}`} onPress={() => flip($, members)} />
                  <Button key={`open-${g}`} label={opened === g ? 'Hide' : `Show ${members.length}`} onPress={() => update($, group, was => (was === g ? null : g))} />
                </Box>
                {opened === g &&
                  members.map(n => <Button key={`one-${n}`} label={`   ${offList.includes(n) ? '☐' : '☑'} ${n.split(':').pop()}`} onPress={() => flip($, [n])} />)}
              </Box>
            )
          })}
          <Box gap="sm">
            <Button key="all-on" label="Turn everything on" onPress={() => flip($, offList)} />
            <Button key="close" label="Done" onPress={() => $.ui.close({ id: PANE })} />
          </Box>
        </Box>
      )
    }

    if (at === 'mode') {
      const choose = async (mode: Config['mode']) => {
        await save($, was => ({ ...was, mode }))
        await update($, step, () => 'source')
      }
      return (
        <Box flexDirection="column" gap={1}>
          <Text bold>1 of 2. When you click a button on the bar:</Text>
          <Button key="fill" label="Put it in the text box (you press Enter)" onPress={() => choose('fill')} />
          <Button key="run" label="Send it straight away" onPress={() => choose('run')} />
          <Text dimColor>You can change this later.</Text>
        </Box>
      )
    }

    if (at === 'source') {
      return (
        <Box flexDirection="column" gap={1}>
          <Text bold>2 of 2. What goes on your bar?</Text>
          <Button key="have" label="Build from what I already have" onPress={() => update($, step, () => 'edit')} />
          <Button key="rec" label="Add recommended plugins first" onPress={() => update($, step, () => 'recommended')} />
        </Box>
      )
    }

    if (at === 'recommended') {
      const ids = await read($, picked)
      return (
        <Box flexDirection="column">
          <Text bold>Recommended plugins</Text>
          <Text dimColor>Made by other authors and installed from their own GitHub pages. Plugins can run code on your computer, so only tick ones you trust.</Text>
          {PACKS.map(p => (
            <Box key={`row-${p.id}`} flexDirection="column">
              <Button key={`pick-${p.id}`} label={`${ids.includes(p.id) ? '☑' : '☐'} ${p.id.split('@')[0]}`} onPress={() => update($, picked, was => (was.includes(p.id) ? was.filter(x => x !== p.id) : [...was, p.id]))} />
              <Text dimColor>
                {p.blurb} github.com/{p.repo}
              </Text>
            </Box>
          ))}
          {note !== '' && <Text>{note}</Text>}
          <Box gap="sm">
            <Button key="install" label={`Install ${ids.length} selected`} onPress={() => install($)} />
            <Button key="skip" label="Skip" onPress={() => update($, step, () => 'edit')} />
          </Box>
        </Box>
      )
    }

    const cat = c.cats.includes(await read($, tab)) ? await read($, tab) : (c.cats[0] ?? 'Build')
    const q = (await read($, query)).toLowerCase()
    const commands = (await $.command.list()).filter(x => x.name !== 'quickbar')
    const onBar = new Set(c.items.map(i => i.id))
    const mine = c.items.filter(i => i.cat === cat)
    // Built-ins only show when searched for; everything else shows under its guessed category.
    const offered = commands
      .filter(x => !onBar.has(x.name))
      .filter(x => (q ? `${x.name} ${x.description}`.toLowerCase().includes(q) : x.source !== 'builtin' && guess(x.name, x.description) === cat))
      .slice(0, 40)
    const at_ = c.cats.indexOf(cat)
    const have = new Set(commands.map(x => x.name))
    const getable = STARTERS.filter(s => s.cat === cat && s.id in SOURCES && !have.has(s.id))
    const asked = await read($, pending)

    return (
      <Box flexDirection="column" gap={1}>
        <Box gap="sm" flexWrap="wrap">
          {c.cats.map(name => (
            <Button key={`tab-${name}`} label={name === cat ? `▾ ${name}` : name} onPress={() => update($, tab, () => name)} />
          ))}
        </Box>
        {note !== '' && <Text>{note}</Text>}

        <Box flexDirection="column">
          <Text bold>Icons on your bar (click to switch on or off)</Text>
          <Box gap="sm" flexWrap="wrap">
            {[...c.cats, ...((await read($, journal)) ? [JOURNAL] : []), 'Skills'].map(name => (
              <Button key={`show-${name}`} label={`${(c.hidden ?? []).includes(name) ? '☐' : '☑'} ${name}`} onPress={() => save($, was => toggle(was, name))} />
            ))}
          </Box>
        </Box>

        <Box flexDirection="column">
          <Text bold>On your bar in {cat}</Text>
          {mine.length === 0 && <Text dimColor>Nothing yet.</Text>}
          {mine.map(item => (
            <Box key={`mine-${item.id}`} gap="sm">
              <Button key={`off-${item.id}`} label={`✓ ${item.label}`} onPress={() => save($, was => ({ ...was, items: was.items.filter(i => i.id !== item.id) }))} />
              <Select key={`move-${item.id}`} label="in" value={cat} options={c.cats.map(value => ({ value }))} onSelect={to => save($, was => ({ ...was, items: was.items.map(i => (i.id === item.id ? { ...i, cat: to } : i)) }))} />
            </Box>
          ))}
        </Box>

        {(getable.length > 0 || asked !== null) && (
          <Box flexDirection="column">
            <Text bold>Skills you do not have yet</Text>
            {getable.map(s => (
              <Box key={`get-row-${s.id}`} gap="sm">
                <Button key={`get-${s.id}`} label={`+ ${s.label}`} onPress={() => update($, pending, () => s.id)} />
                <Text dimColor>github.com/{SOURCES[s.id]!.repo}</Text>
              </Box>
            ))}
            {asked !== null && SOURCES[asked] && (
              <Box flexDirection="column">
                <Text>Install {asked} from github.com/{SOURCES[asked].repo}? It is third-party code that runs on your computer. This runs: {SOURCES[asked].steps.map(s => s.join(' ')).join(' ; ')}</Text>
                <Box gap="sm">
                  <Button key="yes" label="Install" onPress={() => accept($, asked)} />
                  <Button key="no" label="Cancel" onPress={() => update($, pending, () => null)} />
                </Box>
              </Box>
            )}
          </Box>
        )}

        <Box flexDirection="column">
          <Text bold>Add from what you have</Text>
          <Input key="search" label="Search all" value={q} onInput={value => update($, query, () => value)} onSubmit={value => update($, query, () => value)} />
          {offered.map(x => (
            <Box key={`add-row-${x.name}`} gap="sm">
              <Button key={`add-${x.name}`} label={`+ ${x.name}`} onPress={() => save($, was => ({ ...was, items: [...was.items, { id: x.name, kind: 'command', label: x.name.split(':').pop() ?? x.name, cat }] }))} />
              <Text dimColor wrap="truncate-end">
                {x.description}
              </Text>
            </Box>
          ))}
        </Box>

        <Box flexDirection="column">
          <Text bold>Your own prompt</Text>
          <Input key="prompt-name" label="1. Name (press Enter)" value={await read($, promptName)} onInput={value => update($, promptName, () => value)} onSubmit={value => update($, promptName, () => value)} />
          <Input key="prompt-text" label="2. Prompt (___ marks a blank)" onSubmit={value => addPrompt($, value)} />
          <Button key="prompt-box" label="Or save what is in the text box" onPress={async () => addPrompt($, (await $.prompt.read()).text)} />
        </Box>

        <Box flexDirection="column">
          <Text bold>Categories</Text>
          <Input key="cat-new" label="New category" onSubmit={async value => {
            const name = value.trim()
            if (!name || c.cats.includes(name)) return
            await save($, was => ({ ...was, cats: [...was.cats, name] }))
            await update($, tab, () => name)
          }} />
          <Input key="cat-rename" label={`Rename ${cat} to`} onSubmit={async value => {
            const name = value.trim()
            if (!name || c.cats.includes(name)) return
            await save($, was => ({ ...was, cats: was.cats.map(x => (x === cat ? name : x)), items: was.items.map(i => (i.cat === cat ? { ...i, cat: name } : i)) }))
            await update($, tab, () => name)
          }} />
          <Box gap="sm">
            <Button key="cat-left" label="Move left" onPress={() => save($, was => {
              if (at_ < 1) return was
              const cats = [...was.cats]
              cats.splice(at_ - 1, 0, ...cats.splice(at_, 1))
              return { ...was, cats }
            })} />
            <Button key="cat-delete" label={`Delete ${cat} and its buttons`} onPress={() => save($, was => ({ ...was, cats: was.cats.filter(x => x !== cat), items: was.items.filter(i => i.cat !== cat) }))} />
          </Box>
        </Box>

        <Box gap="sm">
          <Button key="mode" label={c.mode === 'fill' ? 'Click: fills the box' : 'Click: sends now'} onPress={() => save($, was => ({ ...was, mode: was.mode === 'fill' ? 'run' : 'fill' }))} />
          <Button key="starters" label="Restore starter prompts" onPress={() => save($, withStarters)} />
          <Button key="more" label="Recommended plugins" onPress={() => update($, step, () => 'recommended')} />
          <Button key="done" label="Done" onPress={() => $.ui.close({ id: PANE })} />
        </Box>
      </Box>
    )
  })
}
