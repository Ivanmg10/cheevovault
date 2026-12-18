// Turbopack reads this map instead of downloading Google Fonts in mock mode.
const responses = {}
for (const name of ['Barlow', 'Barlow Condensed', 'Sofia Sans', 'Sofia Sans Extra Condensed', 'Fira Sans', 'Fira Sans Extra Condensed']) {
  const display = name.endsWith('Condensed')
  const axes = display ? 'ital,wght@1,700;1,800' : 'wght@400;500;600;700;800'
  const url = 'https://fonts.googleapis.com/css2?family=' + name.replaceAll(' ', '+') + ':' + axes + '&display=swap'
  responses[url] = '@font-face { font-family: "' + name + '"; src: local("Arial"); }'
}
module.exports = responses
