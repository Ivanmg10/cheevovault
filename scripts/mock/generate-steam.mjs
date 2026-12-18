// Public Steam Community achievement pages, fetched only when refreshing these fixtures.
import { writeFile } from 'node:fs/promises'

const games = []
for (const [appId, title, days, hours] of [
  [208580, 'Star Wars: Knights of the Old Republic II – The Sith Lords', 1, 23],
  [813780, 'Age of Empires II: Definitive Edition', 4, 86],
]) {
  const page = 'https://steamcommunity.com/stats/' + appId + '/achievements/?l=english'
  const response = await fetch(page)
  if (!response.ok) throw new Error(page + ' returned ' + response.status)
  const html = await response.text()
  const data = JSON.parse(html.match(/<script [^>]+valve-ssr-data[^>]*>(.*?)<\/script>/s)[1])
  const { queries } = JSON.parse(data.renderContext.queryData)
  const get = key => queries.find(q => q.queryKey[0] === 'achievements' && q.queryKey[2] === key).state.data
  const { percentages } = get('globalpercentages')
  const rows = get('schema_v2').groups.flatMap(group => group.achievements ?? []).filter(a => !a.archived)
  const unlocked = [...rows].sort((a, b) => percentages[b.internal_key] - percentages[a.internal_key]).slice(0, 9)
  const achievements = rows.map((a, displayOrder) => {
    const rank = unlocked.indexOf(a)
    return {
      _source: 'steam', id: a.api_name, apiname: a.api_name, title: a.name, description: a.description,
      hidden: a.hidden, displayOrder, earned: rank >= 0, days: rank < 0 ? null : days + (8 - rank),
      globalPct: Math.round(percentages[a.internal_key] * 10) / 10,
      badgeUrl: 'https://shared.fastly.steamstatic.com/community_assets/images/apps/' + appId + '/' + a.icon_achieved,
    }
  })
  const base = 'https://cdn.akamai.steamstatic.com/steam/apps/' + appId
  games.push({ appId, title, source: 'steam', played: days, hours, recentHours: 5, earned: unlocked.length,
    total: rows.length, cover: base + '/library_600x900.jpg', art: base + '/header.jpg', achievements })
}
await writeFile(new URL('./fixtures/recent-steam.json', import.meta.url), JSON.stringify(games, null, 2) + '\n')
