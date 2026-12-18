const secret = 'cheevovault-local-mock-only'
const password = '1234'
// Fictional public names from scripts/demo-personas.mjs.
const rankingNames = ['spex_guy', 'ratman', 'bluesoul', 'lunapixel', 'trophywolf', 'cartucho88', 'pumpernickel', 'akane_rx']
const personas = [
  ['nuevo', 'Welcome (/authPage?next=/welcome)'],
  ['ivanxmarine', 'Admin, /design, RA, Steam, verified PSN, Xbox, groups and streak'],
  ['vacio', 'Empty libraries'],
  ['fallos', 'RA 500, Steam 503, PSN pending'],
  ['amigo', 'Public profile and rankings'],
  ...rankingNames.map(name => [name, 'Public leaderboard profile']),
].map(([username, shows], index) => {
  const rank = rankingNames.indexOf(username)
  const linked = index > 0 && rank < 0
  const hasRa = linked || (rank >= 0 && rank % 3 !== 0)
  const hasSteam = linked || (rank >= 0 && rank % 3 !== 1)
  return {
    username, shows, password: username === 'ivanxmarine' ? 'marine2001' : password,
    key: hasRa ? 'key_' + username : null,
    steam: hasSteam ? String(90000000000000001n + BigInt(index)) : null,
    psn: index > 0 && index < 4 ? String(80000000000000001n + BigInt(index)) : null,
    xbox: username === 'ivanxmarine' ? '9000000000000006' : null,
  }
})

module.exports = { personas, secret, rankingNames }
