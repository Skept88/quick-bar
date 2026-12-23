export type Item = { id: string; kind: 'command' | 'prompt'; label: string; cat: string; text?: string; fromChat?: true }
export type Ask = { action?: string; mode?: string; category?: string; label?: string; text?: string; name?: string }
export type Config = { mode: 'fill' | 'run'; cats: string[]; items: Item[]; seed?: number; hidden?: string[] }
export type Step = 'mode' | 'source' | 'recommended' | 'edit' | 'switches'

declare module 'claude-code' {
  interface PluginState {
    quickbar: {
      config: Config | null
      open: string | null
      step: Step
      tab: string
      query: string
      picked: string[]
      notice: string
      promptName: string
      pending: string | null
      off: string[]
      welcomed: boolean
      news: string[]
      proposed: Ask[]
      journal: boolean | null
      group: string | null
    }
  }
}
