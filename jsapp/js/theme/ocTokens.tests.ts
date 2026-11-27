/**
 * @jest-environment node
 */
import fs from 'fs'
import path from 'path'
import { describe, expect, it } from '@jest/globals'

// (WCAG 1.4.3, 1.4.11) The `--oc-*` colour tokens are defined once, in the
// `:root` block of `_oc_overrides.scss`. Each one must meet its contrast target
// on the backgrounds it is used on.

const ROOT = path.resolve(__dirname, '../../..')
const JSAPP = path.join(ROOT, 'jsapp')
const OVERRIDES = path.join(JSAPP, 'scss/oc/_oc_overrides.scss')

// Backgrounds as hex, from their Sass source (update both when a background changes):
// #edeef2 colors.$kobo-gray-200, #f1f5f9 variables.$oc-settings-bg, #333847 colors.$kobo-gray-800,
// #e1e3ea colors.$kobo-gray-300, #e8f4fd colors.$kobo-bg-blue, #d4eafc colors.$kobo-light-blue,
// #eff6ff literal in form_builder _appearance.scss and _card_settings.scss,
// #ffbfbf colors.$kobo-mid-red at 0.5 over white (_card.scss .card--error),
// #ffebeb colors.$kobo-light-red, #c3ebef colors.$kobo-light-teal,
// #ffe6cc colors.$kobo-light-amber, #e9fbf1 colors.$kobo-light-green.
const WHITE = '#ffffff'
const GREY = ['#edeef2', '#f1f5f9']
const HEADER = '#333847'

// token -> [target ratio, backgrounds]
const TARGETS: Record<string, [number, string[]]> = {
  'blue-text': [4.5, [WHITE]],
  'blue-text-on-grey': [4.5, ['#e1e3ea', ...GREY, '#e8f4fd', '#eff6ff', '#d4eafc', WHITE]],
  'blue-ui-on-grey': [3, [...GREY, WHITE, '#e8f4fd']],
  'blue-ui-light': [3, [WHITE]],
  'gray-text': [4.5, [WHITE, '#f1f5f9']],
  'gray-text-on-dark': [4.5, [HEADER]],
  'gray-text-on-error': [4.5, ['#ffbfbf']],
  'gray-ui': [3, [WHITE]],
  'gray-ui-on-grey': [3, [...GREY, WHITE]],
  'red-ui': [3, [...GREY, WHITE, '#ffebeb']],
  'red-text': [4.5, [WHITE]],
  'teal-text': [4.5, [WHITE, '#edeef2']],
  'teal-ui': [3, [WHITE]],
  'teal-ui-on-grey': [3, [...GREY, WHITE, '#c3ebef']],
  'amber-ui': [3, [WHITE, '#ffe6cc']],
  'green-ui': [3, [WHITE]],
  'green-text': [4.5, ['#e9fbf1', WHITE]],
  'storm-fill': [4.5, [WHITE]],
  focus: [3, ['#e1e3ea', ...GREY, WHITE]],
  'focus-on-dark': [3, [HEADER]],
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function definedTokens(): Record<string, string> {
  const root = fs.readFileSync(OVERRIDES, 'utf8').match(/:root\s*\{([^}]*)\}/)
  const tokens: Record<string, string> = {}
  for (const m of (root?.[1] ?? '').matchAll(/--oc-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[m[1]] = m[2].toLowerCase()
  }
  return tokens
}

function usedTokens(): Set<string> {
  const used = new Set<string>()
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(file)
      } else if (/\.(scss|css|ts|tsx|js|coffee)$/.test(entry.name)) {
        for (const m of fs.readFileSync(file, 'utf8').matchAll(/var\(--oc-([a-z-]+)/g)) {
          used.add(m[1])
        }
      }
    }
  }
  walk(JSAPP)
  return used
}

describe('--oc colour tokens', () => {
  const defined = definedTokens()

  it('are all defined in the :root block', () => {
    expect([...usedTokens()].filter((name) => !(name in defined))).toEqual([])
  })

  it('are all used', () => {
    const used = usedTokens()
    expect(Object.keys(defined).filter((name) => !used.has(name))).toEqual([])
  })

  it('have a contrast target', () => {
    expect(Object.keys(defined).sort()).toEqual(Object.keys(TARGETS).sort())
  })

  it.each(Object.entries(TARGETS))('%s meets its contrast target', (name, [target, backgrounds]) => {
    for (const background of backgrounds) {
      expect({ name, background, ok: contrast(defined[name], background) >= target }).toEqual({
        name,
        background,
        ok: true,
      })
    }
  })
})
