module.exports = function igdbRouter({ hostname, pathname }) {
  if (hostname === 'id.twitch.tv' && pathname === '/oauth2/token') {
    return Response.json({ access_token: 'mock', expires_in: 3600, token_type: 'bearer' })
  }
  if (hostname !== 'api.igdb.com' || pathname !== '/v4/games') return null
  return Response.json([
    { name: 'Assassin\'s Creed Brotherhood', first_release_date: 1289865600, genres: [{ name: 'Adventure' }] },
    { name: 'God of War Ragnarök', first_release_date: 1667952000, genres: [{ name: 'Action' }] },
    { name: 'Pokémon Gold Version', first_release_date: 943056000, genres: [{ name: 'Role-playing' }] },
    { name: 'Super Mario Sunshine', first_release_date: 1027036800, genres: [{ name: 'Platform' }] },
    { name: 'Donkey Kong Country', first_release_date: 785030400, genres: [{ name: 'Platform' }] },
    { name: 'The Legend of Zelda: Ocarina of Time', first_release_date: 911606400, genres: [{ name: 'Adventure' }] },
    { name: 'Halo Infinite', first_release_date: 1638921600, genres: [{ name: 'Shooter' }] },
    { name: 'Sly 2: Band of Thieves', first_release_date: 1095120000, genres: [{ name: 'Platform' }] },
    { name: 'Skate 3', first_release_date: 1273536000, genres: [{ name: 'Sport' }] },
    { name: 'Pokémon Ruby Version', first_release_date: 1037923200, genres: [{ name: 'Role-playing' }] },
    { name: 'Crazy Taxi', first_release_date: 949449600, genres: [{ name: 'Racing' }] },
  ])
}
