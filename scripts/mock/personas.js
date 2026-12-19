const secret = 'cheevovault-local-mock-only'
const password = '1234'
// Fictional public names from scripts/demo-personas.mjs.
const rankingNames = ['spex_guy', 'ratman', 'bluesoul', 'lunapixel', 'trophywolf', 'cartucho88', 'pumpernickel', 'akane_rx']
const personas = [
  ['ivanxmarine', 'Admin, /design, RA, Steam, verified PSN, Xbox, groups and streak', 'Admin, 4 platforms, full data', 'warning'],
  ['nuevo', 'Welcome (/authPage?next=/welcome)', 'No linked accounts (welcome)', 'success'],
  ['vacio', 'Empty libraries', 'RA, Steam and PSN linked, empty', 'platinum'],
  ['fallos', 'RA 500, Steam 503, PSN pending', 'RA 500, Steam 503, PSN pending', 'danger'],
  ['amigo', 'Public profile and rankings', 'Public RA and Steam profile', 'psn-light'],
  ...rankingNames.map(name => [name, 'Public leaderboard profile', 'Leaderboard profile', 'softcore']),
].map(([username, shows, label, color], index) => {
  // Preserve the fixture account IDs from before the admin moved ahead of nuevo.
  const accountIndex = BigInt(index || 1)
  const rank = rankingNames.indexOf(username)
  const linked = username !== 'nuevo' && rank < 0
  const hasRa = linked || (rank >= 0 && rank % 3 !== 0)
  const hasSteam = linked || (rank >= 0 && rank % 3 !== 1)
  return {
    username, shows, label, color, landing: username === 'nuevo' ? '/welcome' : '/',
    password: username === 'ivanxmarine' ? 'marine2001' : password,
    key: hasRa ? 'key_' + username : null,
    steam: hasSteam ? String(90000000000000001n + accountIndex) : null,
    psn: linked && index < 4 ? String(80000000000000001n + accountIndex) : null,
    xbox: username === 'ivanxmarine' ? '9000000000000006' : null,
  }
})

const mockEnv = {
  NEXT_DIST_DIR: '.next-mock',
  NEXT_PUBLIC_MOCK: '1',
  // The switcher shows the five that each show something; the ranking ones only fill the rankings.
  NEXT_PUBLIC_MOCK_PERSONAS: JSON.stringify(personas.filter(p => !rankingNames.includes(p.username)).map(({ username, password, label, color, landing }) =>
    ({ username, password, label, color, landing }))),
}

module.exports = { mockEnv, personas, secret, rankingNames }
