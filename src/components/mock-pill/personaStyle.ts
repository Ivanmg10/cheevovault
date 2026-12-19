const COLORS = {
  'warning': { text: 'text-warning', tint: 'bg-warning/12', ring: 'ring-warning/70 outline-warning/12' },
  'success': { text: 'text-success', tint: 'bg-success/12', ring: 'ring-success/70 outline-success/12' },
  'platinum': { text: 'text-platinum', tint: 'bg-platinum/12', ring: 'ring-platinum/70 outline-platinum/12' },
  'danger': { text: 'text-danger', tint: 'bg-danger/12', ring: 'ring-danger/70 outline-danger/12' },
  'psn-light': { text: 'text-psn-light', tint: 'bg-psn-light/12', ring: 'ring-psn-light/70 outline-psn-light/12' },
  'softcore': { text: 'text-softcore', tint: 'bg-softcore/12', ring: 'ring-softcore/70 outline-softcore/12' },
  'text-secondary': { text: 'text-text-secondary', tint: 'bg-text-secondary/12', ring: 'ring-text-secondary/70 outline-text-secondary/12' },
}

export function personaStyle(color: string) {
  return Object.hasOwn(COLORS, color) ? COLORS[color as keyof typeof COLORS] : COLORS.warning
}

export function personaName(username: string) {
  return username === 'signed-out' ? 'Signed out' : username
}
