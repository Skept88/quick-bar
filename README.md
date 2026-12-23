# Quick Bar

A small row of icons above your Claude Code prompt that keeps your favourite skills and prompts one click away. Less typing, and no more forgetting what you have installed.

## Install

In a terminal session of Claude Code, type:

```
/plugin install quickbar --marketplace OWNER/quick-bar
```

Answer `y` to add the marketplace, then pick a scope.

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace**, enter `OWNER/quick-bar`, then **Add plugin**.

## What you get

| Icon | What is in it |
| --- | --- |
| Hammer | Build: plan then build, add a feature |
| `< >` | Code: fix a bug, simplify, write tests |
| Palette | Design: audit and polish an interface |
| Magnifier | Review: constraints audit, diff audit, pre-mortem, security check |
| Checklist | Plan: PRD, stories, sprint plan, priorities, retro |
| Pencil | Write: status update, meeting actions, release notes |
| Speech bubble | Your prompts |
| Power | Switch skills on or off for this chat only |
| Sliders | Edit the bar |

- **Ready on first run.** Choose **Set up in chat** (Claude asks a few questions and builds it with you), **Guided setup**, or use it as it is. `/quickbar welcome` shows the choice again.
- **Switch icons on or off.** In the editor, click a tick box under **Icons on your bar**. Nothing is deleted.
- **Make it yours.** Add, rename, reorder or delete categories and buttons. Save your own prompts; `___` leaves your cursor at the blank.
- **Fill or send.** A click can put the text in your box, or send it straight away.
- **Notices new things.** When you add a skill or prompt, it asks whether to put it on the bar.
- **Per-chat switches.** Switched-off skills are not used by Claude in that chat. Typing `/name` still works, and always-on add-ons and connectors are not affected.
- Hover an icon to see its name. Icons follow your light or dark theme.

## Safety and privacy

- Quick Bar collects and sends nothing. Your bar is saved on your own computer.
- A **+** button is a skill you do not have. It shows the source and installs only if you press **Install**. Those skills are other authors' code from GitHub, at their latest version, and can run code on your computer.
- Claude can edit the bar for you through a tool that cannot install anything.

## Needs

A recent version of Claude Code (terminal or desktop). Node.js for skills installed with `npx`. On phones, icons show as text symbols. It does not run in claude.ai chat.

## Remove it

`/plugin uninstall quickbar@quick-bar`

MIT licence.
