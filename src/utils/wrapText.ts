import { Fragment, createElement, type ReactNode } from 'react'

/** A translated text with its `{name}` holes filled ("Mostly {platform}" with `{ platform: 'Steam' }`). A hole with no value stays as it is. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in vars ? String(vars[name]) : hole))
}

/** The same, with nodes in the holes (a highlighted "97 %"), for a sentence that is drawn in pieces. */
export function fillNodes(text: string, vars: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return createElement(Fragment, { key: i }, name && name in vars ? vars[name] : part)
  })
}

/** "A, B and C" in the reader's language. */
export function listOf(items: string[], lang: string): string {
  return new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(items)
}
