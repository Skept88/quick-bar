import { expect, test } from 'claude-code/testing'

import { apply } from './chat'
import { layout } from './layout'
import { withoutSkills } from './switches'

const BAND = {
  plugin: 'quickbar',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 100, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
const PANE = {
  plugin: 'quickbar',
  component: 'Pane',
  requestId: 'quickbar',
  props: { title: 'Quick Bar', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('build, add a skill, click it on the bar: it fills the box', async ($, on) => {
  const filled: string[] = []
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
  on('command.list', () => ({ value: [{ name: 'emil:gestures', description: 'Build drag animation', source: 'plugin' }] }))
  on('prompt.fill', (_, e) => {
    filled.push(e.text)
    return { isFilled: true, text: e.text, cursor: 0 }
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    const band = await $.ui.mount({ ...BAND, surface })
    const pane = await $.ui.mount({ ...PANE, surface })
    if (surface === 'terminal') {
      await band.press({ key: 'qb-edit' })
      await pane.press({ key: 'fill' })
      await pane.press({ key: 'have' })
      await pane.press({ key: 'tab-Design' })
      await pane.press({ key: 'add-emil:gestures' })
    }
    await band.press({ key: 'cat-Design' })
    await band.press({ key: 'use-emil:gestures' })
    await band.unmount()
    await pane.unmount()
  }

  expect(filled).toEqual(['/emil:gestures ', '/emil:gestures '])
})

test('a bar built before the starters existed gets them, and keeps its own buttons', async ($, on) => {
  const old = { mode: 'fill', cats: ['Prompts'], items: [{ id: 'prompt:mine', kind: 'prompt', label: 'mine', cat: 'Prompts', text: 'x' }] }
  on('command.register', () => ({ value: { command: 'quickbar' } }))
  on('store.get', () => ({ value: old }))
  on('tool.register', () => ({ value: { tool: 'mcp__quickbar__configure' } }))
  on('store.set', () => ({ value: undefined }))
  on('command.list', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await band.press({ key: 'cat-Review' })

  expect(await band.find({ key: 'use-prompt:Constraints audit' })).toBeDefined()
  await band.press({ key: 'cat-Prompts' })
  expect(await band.find({ key: 'use-prompt:mine' })).toBeDefined()
  await band.unmount()
})

test('with nothing saved, the ready-made bar works, and hides skills that are not installed', async ($, on) => {
  on('command.list', () => ({ value: [{ name: 'impeccable', description: 'Design', source: 'user' }] }))
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await band.press({ key: 'cat-Design' })

  expect(await band.find({ key: 'use-prompt:UI audit' })).toBeDefined()
  expect(await band.find({ key: 'use-impeccable' })).toBeDefined()
  expect((await band.find({ key: 'use-emil:animate' }))?.text).toContain('+ Animate')
  await band.unmount()
})

test('a skill you lack asks first; nothing runs until Install', async ($, on) => {
  const ran: string[] = []
  on('command.list', () => ({ value: [] }))
  on('store.set', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('process.run', (_, e) => {
    ran.push(e.argv.join(' '))
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/me' : undefined }))
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await band.press({ key: 'cat-Design' })
  await band.press({ key: 'use-impeccable' })
  await band.press({ key: 'no' })
  expect(ran).toEqual([])

  await band.press({ key: 'use-impeccable' })
  expect(ran).toEqual([])
  await band.press({ key: 'yes' })
  expect(ran).toEqual(['npx -y skills@1.12.2 add pbakaus/impeccable#bf2be0d5187b1779a2596b2237682f244050baff --skill impeccable -g -a claude-code --copy -y'])
  await band.unmount()
})

test('a skill switched off is left out of the list and refused, until switched back on', async ($, on) => {
  on('command.list', () => ({ value: [{ name: 'emil:animate', description: 'a', source: 'plugin' }] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('tool.call', () => ({ result: {} }))
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const call = () => $.tool.call({ tool: 'Skill', skill: 'emil:animate' })

  await band.press({ key: 'qb-switches' })
  await pane.press({ key: 'all-emil' })
  expect((await call()).deny).toContain('switched')
  await pane.press({ key: 'all-emil' })
  expect((await call()).deny).toBeUndefined()
  await band.unmount()
  await pane.unmount()
})

test('the skill list keeps everything but the switched-off entries', () => {
  const listing = 'Skills:\n- a: one\n  more\n- a:b: two\n- c: three'
  expect(withoutSkills(listing, ['a:b'])).toBe('Skills:\n- a: one\n  more\n- c: three')
})

test('categories show as icons, with the name kept for hover', async $ => {
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await band.find({ key: 'cat-Build' }))?.text).toBe('Build')
  expect(await band.find({ type: 'Text', text: /^Build$/ })).toBeDefined()
  expect(await band.find({ type: 'Svg' })).toBeDefined()
  await band.unmount()
})

test('first run offers chat or guided setup; chat sends the guide once', async ($, on) => {
  const sent: string[] = []
  on('store.set', () => ({ value: undefined }))
  on('prompt.submit', (_, e) => {
    sent.push(e.text)
    return { text: e.text }
  })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await band.find({ key: 'welcome-guided' })).toBeDefined()
  await band.press({ key: 'welcome-chat' })

  expect(sent).toHaveLength(1)
  expect(sent[0]).toContain('set up Quick Bar')
  expect(await band.find({ key: 'welcome-chat' })).toBeUndefined()
  await band.unmount()
})

test('Claude can change the bar from chat, but cannot add what is not installed', () => {
  const bar = { mode: 'fill' as const, cats: ['Build'], items: [] }
  const added = apply(bar, { action: 'add_prompt', label: 'Ship', text: 'Ship ___', category: 'Release' }, [])
  expect(typeof added).toBe('object')
  expect((added as typeof bar).cats).toEqual(['Build', 'Release'])
  expect(apply(bar, { action: 'add_skill', name: 'nope', category: 'Build' }, [])).toBe('nope is not installed.')
})

test('the icon row stays one line: a narrow screen moves the rest behind more', async ($, on) => {
  const cats = ['Build', 'Code', 'Design', 'Review', 'Plan', 'Write', 'Prompts']
  expect(layout(120, cats).hidden).toEqual([])
  expect(layout(40, cats).hidden).toEqual([])
  const small = layout(30, cats)
  expect(small.shown.length + 3).toBeLessThanOrEqual(Math.floor(30 / 4))
  expect([...small.shown, ...small.hidden]).toEqual(cats)

  on('command.list', () => ({ value: [] }))
  const band = await $.ui.mount({ ...BAND, surface: 'mobile', props: { ...BAND.props, bodyColumns: 30 } })
  await band.press({ key: 'qb-more' })
  await band.press({ key: 'more-Prompts' })
  expect(await band.find({ key: 'use-prompt:Shorter' })).toBeDefined()
  await band.unmount()
})

test('a skill added later is offered once; what was already there is not', async ($, on) => {
  const kept: Record<string, unknown> = {}
  const commands = [{ name: 'old', description: 'x', source: 'user' }]
  on('store.get', (_, e) => ({ value: kept[e.key] }))
  on('store.set', (_, e) => {
    kept[e.key] = e.value
    return { value: undefined }
  })
  on('command.list', () => ({ value: commands as never }))
  on('command.register', () => ({ value: { command: 'quickbar' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__quickbar__configure' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.toast', () => ({ value: undefined }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await band.find({ key: 'new-add' })).toBeUndefined()

  commands.push({ name: 'sprint-helper', description: 'Plan a sprint', source: 'user' })
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false } as never)
  await band.press({ key: 'new-add' })

  expect(await band.find({ key: 'new-add' })).toBeUndefined()
  expect(kept.known).toEqual(['old', 'sprint-helper'])
  await band.press({ key: 'cat-Plan' })
  expect(await band.find({ key: 'use-sprint-helper' })).toBeDefined()
  await band.unmount()
})

test('an icon can be switched off and back on without losing its buttons', async ($, on) => {
  on('store.set', () => ({ value: undefined }))
  on('command.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await band.press({ key: 'qb-edit' })
  await pane.press({ key: 'fill' })
  await pane.press({ key: 'have' })

  await pane.press({ key: 'show-Code' })
  expect(await band.find({ key: 'cat-Code' })).toBeUndefined()
  await pane.press({ key: 'show-Code' })
  await band.press({ key: 'cat-Code' })
  expect(await band.find({ key: 'use-prompt:Simplify' })).toBeDefined()
  await band.unmount()
  await pane.unmount()
})

test('a change asked for from chat is saved only after Apply, and never sends on click', async ($, on) => {
  const filled: string[] = []
  let saves = 0
  on('store.set', () => {
    saves += 1
    return { value: undefined }
  })
  on('command.list', () => ({ value: [] }))
  on('prompt.fill', (_, e) => {
    filled.push(e.text)
    return { isFilled: true, text: e.text, cursor: 0 }
  })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const ask = (input: object) => $.tool.call({ tool: 'mcp__quickbar__configure', ...input } as never)

  await ask({ action: 'set_mode', mode: 'run' })
  await ask({ action: 'add_prompt', label: 'Ship', text: 'Ship it', category: 'Build' })
  expect(saves).toBe(0)
  await band.press({ key: 'apply' })
  await band.press({ key: 'cat-Build' })
  await band.press({ key: 'use-prompt:Ship' })

  expect(filled).toEqual(['Ship it'])
  await band.unmount()
})

for (const [owns, names] of [[true, ['Focus Journal']], [false, ['Something else']]] as const) {
  test(`the Focus Journal stack ${owns ? 'shows' : 'stays hidden'} for what Eden lists`, async ($, on) => {
    on('command.list', () => ({ value: [] }))
    on('store.get', () => ({ value: undefined }))
    on('store.set', () => ({ value: undefined }))
    on('tool.list', () => ({ value: [{ name: 'mcp__abc__eden_list_custom_ai', description: '', mcp: true }] }))
    on('mcp.call', () => ({ value: { content: [{ type: 'text', text: JSON.stringify({ customAIs: names.map(name => ({ name })) }) }], isError: false } }))
    on('turn.complete', (_, e) => ({ text: e.answer }))
    const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
    expect(await band.find({ key: 'cat-Focus Journal' })).toBeUndefined()
    await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false } as never)

    if (owns) {
      await band.press({ key: 'cat-Focus Journal' })
      expect(await band.find({ key: 'use-journal:Check-in' })).toBeDefined()
    } else expect(await band.find({ key: 'cat-Focus Journal' })).toBeUndefined()
    await band.unmount()
  })
}
