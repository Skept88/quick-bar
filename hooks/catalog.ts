import type { Config, Item } from '../types'

export const CATS = ['Build', 'Code', 'Design', 'Review', 'Plan', 'Write', 'Prompts']

// First match wins, so the narrower words come first.
const RULES: [string, RegExp][] = [
  ['Review', /review|audit|verify|security|test/i],
  ['Design', /design|\bui\b|\bux\b|anim|figma|style|brand|layout/i],
  ['Plan', /plan|brainstorm|prd|okr|sprint|roadmap|stor(y|ies)|grill|strateg/i],
  ['Write', /write|writing|copy|doc|note|update|summar|content/i],
  ['Code', /code|debug|refactor|git|commit|branch|\bapi\b|sdk/i],
]

export const guess = (name: string, description: string): string =>
  RULES.find(([, re]) => re.test(name))?.[0] ??
  RULES.find(([, re]) => re.test(description))?.[0] ??
  'Build'

const prompt = (cat: string, label: string, text: string): Item => ({ id: `prompt:${label}`, kind: 'prompt', label, cat, text })

// A skill button shows only for people who have that skill.
const skill = (cat: string, label: string, id: string): Item => ({ id, kind: 'command', label, cat })

// Self-contained on purpose: each works with no plugin installed.
export const STARTERS: Item[] = [
  prompt('Build', 'Plan then build', 'Before writing code, give me a short plan and any questions. Then build the smallest complete version of: ___'),
  prompt('Build', 'Add a feature', 'Add this feature, reusing what the codebase already has, and test it: ___'),
  prompt('Code', 'Simplify', 'Simplify the code you just changed without changing behaviour. Delete what is not needed, then test it.'),
  prompt('Code', 'Write tests', 'Write focused tests for the riskiest behaviour in this, run them, and report what is not covered: ___'),
  skill('Design', 'Impeccable', 'impeccable'),
  skill('Design', 'Web guidelines', 'web-design-guidelines'),
  skill('Design', 'Animate', 'emil:animate'),
  skill('Review', 'Code review', 'code-review'),
  skill('Plan', 'Grill me (skill)', 'grill-me'),
  skill('Write', 'Improve a prompt', 'prompt-master'),
  skill('Design', 'Frontend design', 'frontend-design:frontend-design'),
  skill('Review', 'Lean review', 'ponytail:ponytail-review'),
  skill('Plan', 'PRD (skill)', 'pm-execution:create-prd'),
  skill('Code', 'Tidy CLAUDE.md', 'claude-md-management:claude-md-improver'),
  prompt('Review', 'Constraints audit', 'Audit your proposed solution before finalising it. 1) List every rule and "do not" from my request and mark each PASS or FAIL with proof. 2) List everything you added that I did not ask for, and justify or remove it. 3) Flag conflicts with my instructions or the existing code. 4) Give the corrected, stripped-down version.'),
  prompt('Review', 'Diff audit', 'Compare every changed file and new dependency with what I asked for. Flag anything out of scope, any broken "do not" rule, and any abstraction that can be deleted. Report as a short table, fix the violations, then confirm.'),
  prompt('Review', 'Pre-mortem', 'Run a pre-mortem on this plan: assume it failed. List the real risks, the overblown ones and the unspoken ones, mark which block launch, and give a mitigation for each.'),
  prompt('Review', 'Red-team it', 'Attack this plan. State its strongest version, then its weakest assumptions, ranked by likelihood and impact, with the cheapest test for each.'),
  prompt('Review', 'Security check', 'Review the current changes for security problems: injection, exposed secrets, missing validation, unsafe permissions. Show file and line, and the fix.'),
  prompt('Review', 'Verify it works', 'Check what you just did by running it. Show the evidence, and list what is still not verified.'),
  prompt('Design', 'UI audit', 'Audit this interface for accessibility, responsive layout, empty and error states, and visual consistency. List findings by severity with file and line: ___'),
  prompt('Design', 'UI polish', 'Do a final polish pass on spacing, type, hierarchy, states and copy without changing behaviour: ___'),
  prompt('Plan', 'Write a PRD', 'Write a lean product requirements document: problem, users, goal and success measure, scope, out of scope, risks, open questions. The idea: ___'),
  prompt('Plan', 'Epic to stories', 'Break this epic into sprint-ready stories, each delivering end-to-end value. For each: user story, INVEST check, Given/When/Then criteria with two edge cases, and what is out of scope. Epic: ___'),
  prompt('Plan', 'Sprint plan', 'Plan a sprint: goal, capacity, selected stories, dependencies and risks. Do not invent capacity or estimates; ask for what is missing. Backlog and team: ___'),
  prompt('Plan', 'Prioritise', 'Rank these with RICE, show the scores, state your assumptions, and say what to do first: ___'),
  prompt('Plan', 'OKRs', 'Draft objectives with measurable key results for this goal: ___'),
  prompt('Plan', 'Stakeholder map', 'Map stakeholders by power and interest and give a short communication plan for each group. Project and people: ___'),
  prompt('Plan', 'Retro', 'Run a retrospective: what went well, what did not, and prioritised actions. Mark owners or dates I have not given as UNASSIGNED. Notes: ___'),
  prompt('Plan', 'Grill me', 'Interview me about this plan one question at a time, with your recommended answer each time, until every decision is settled: ___'),
  prompt('Write', 'Status update', 'Turn these updates into a stakeholder brief under 250 words: overall Red/Amber/Green with one-line summary, completed, next milestones, risks with owner and mitigation, decisions needed. Do not hide slips. Updates: ___'),
  prompt('Write', 'Meeting actions', 'Turn these notes into three tables: decisions, action items (owner, due date, blocker) and open questions. Never guess: write UNASSIGNED or NO DATE and list the gaps. Notes: ___'),
  prompt('Write', 'Release notes', 'Write user-facing release notes grouped into new, improved and fixed, in plain language. Changes: ___'),
  prompt('Prompts', 'Explain simply', 'Explain ___ in plain English, with one example.'),
  prompt('Code', 'Fix a bug', 'Find the root cause of this bug and fix it: ___'),
  prompt('Prompts', 'Give options', 'Give me three ways to do ___ and recommend one.'),
  prompt('Prompts', 'Shorter', 'Say that again, shorter and in plain words.'),
]

export const SEED = 3

// Adds the starters a bar does not have yet, leaving the person's own buttons as they are.
export const withStarters = (c: Config): Config => {
  const have = new Set(c.items.map(i => i.label))
  const added = STARTERS.filter(s => !have.has(s.label))
  return { ...c, seed: SEED, cats: [...new Set([...c.cats, ...added.map(s => s.cat)])], items: [...c.items, ...added] }
}

export const fresh = (mode: Config['mode']): Config => withStarters({ mode, cats: [...CATS], items: [] })

export type Pack = { id: string; repo: string; blurb: string; isStarter?: true }

const official = 'anthropics/claude-plugins-official'
export const PACKS: Pack[] = [
  { id: 'ponytail@ponytail', repo: 'DietrichGebert/ponytail', blurb: 'Keeps code changes small and simple.', isStarter: true },
  { id: 'emil@emilkowalski', repo: 'emilkowalski/skills', blurb: 'Animation and interface polish.', isStarter: true },
  { id: 'context7@claude-plugins-official', repo: official, blurb: 'Up-to-date library docs.', isStarter: true },
  { id: 'security-guidance@claude-plugins-official', repo: official, blurb: 'Warns about security flaws as code is written.', isStarter: true },
  { id: 'frontend-design@claude-plugins-official', repo: official, blurb: 'Bolder, less generic UI.' },
  { id: 'figma@claude-plugins-official', repo: official, blurb: 'Read and write Figma files.' },
  { id: 'claude-md-management@claude-plugins-official', repo: official, blurb: 'Keeps CLAUDE.md tidy.' },
  { id: 'pr-review-toolkit@claude-plugins-official', repo: official, blurb: 'Specialist pull request reviewers.' },
  { id: 'code-review@claude-plugins-official', repo: official, blurb: 'Pull request review command.' },
  { id: 'pyright-lsp@claude-plugins-official', repo: official, blurb: 'Python checking (needs pyright installed).' },
  { id: 'typescript-lsp@claude-plugins-official', repo: official, blurb: 'TypeScript checking (needs typescript-language-server).' },
  { id: 'csharp-lsp@claude-plugins-official', repo: official, blurb: 'C# checking (needs csharp-ls).' },
  { id: 'andrej-karpathy-skills@karpathy-skills', repo: 'multica-ai/andrej-karpathy-skills', blurb: 'Coding guidelines; overlaps ponytail.' },
  { id: 'ui-ux-pro-max@ui-ux-pro-max-skill', repo: 'nextlevelbuilder/ui-ux-pro-max-skill', blurb: 'Large design library.' },
  { id: 'taste-skill@taste-skill', repo: 'leonxlnx/taste-skill', blurb: 'Website design and copy.' },
  { id: 'unslop@heydamir', repo: 'heydamir/unslop', blurb: 'Makes AI-looking UI distinctive.' },
  { id: 'pm-execution@pm-skills', repo: 'phuryn/pm-skills', blurb: 'PRDs, sprints, stories.' },
  { id: 'pm-skills@claude-code-skills', repo: 'alirezarezvani/claude-skills', blurb: 'Jira, Confluence, Scrum.' },
]

// Where a skill button comes from, and exactly what accepting it runs.
export type Source = { repo: string; steps: string[][] }

// The installer and each skill repository are fixed to a version that was looked at.
export const SKILLS_CLI = 'skills@1.12.2'

const skills = (repo: string, commit: string, ...names: string[]): Source => ({
  repo,
  steps: [['npx', '-y', SKILLS_CLI, 'add', `${repo}#${commit}`, ...names.flatMap(n => ['--skill', n]), '-g', '-a', 'claude-code', '--copy', '-y']],
})

const plugin = (id: string): Source => {
  const repo = PACKS.find(p => p.id === id)!.repo
  return {
    repo,
    steps: [
      ['claude', 'plugin', 'marketplace', 'add', repo],
      ['claude', 'plugin', 'install', id],
      ['claude', 'plugin', 'enable', id],
    ],
  }
}

export const SOURCES: Record<string, Source> = {
  impeccable: skills('pbakaus/impeccable', 'bf2be0d5187b1779a2596b2237682f244050baff', 'impeccable'),
  'web-design-guidelines': skills('vercel-labs/agent-skills', '18e8440f8e9eebe072fe1617bf19af957e942a97', 'web-design-guidelines'),
  'grill-me': skills('mattpocock/skills', '688f28b1fffc493a91d0d92f4a41ec1a8a853194', 'grill-me', 'grilling'),
  'prompt-master': skills('nidhinjs/prompt-master', 'b9f82f6173b93bc6a2663c131262aa49150ca045', 'prompt-master'),
  'emil:animate': plugin('emil@emilkowalski'),
  'frontend-design:frontend-design': plugin('frontend-design@claude-plugins-official'),
  'ponytail:ponytail-review': plugin('ponytail@ponytail'),
  'pm-execution:create-prd': plugin('pm-execution@pm-skills'),
  'claude-md-management:claude-md-improver': plugin('claude-md-management@claude-plugins-official'),
}
