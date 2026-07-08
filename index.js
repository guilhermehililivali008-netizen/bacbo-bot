const puppeteer = require('puppeteer');
const WebSocket = require('ws');

let ultimoResultado = { winner: "AGUARDANDO", playerScore: 0, bankerScore: 0, id: null };

(async () => {
  console.log("Iniciando navegador no Railway...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-blink-features=AutomationControlled']
  });
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36');

  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = request.url();
    if (url.includes('socket?instance=')) {
      console.log('WebSocket Capturado:', url);
      conectarAoJogo(url);
    }
    request.continue();
  });

  await page.goto('https://elephantbet.co.ao', {
    waitUntil: 'networkidle2',
    timeout: 60000
  }); 
})();

function conectarAoJogo(wsUrl) {
  const ws = new WebSocket(wsUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === "game-result" || msg.winner) {
        ultimoResultado = {
          winner: msg.winner,
          playerScore: msg.playerScore || 0,
          bankerScore: msg.bankerScore || 0,
          id: msg.gameId || Date.now()
        };
      }
    } catch (e) {}
  });
}

const http = require('http');
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') { res.end(); return; }
  res.end(JSON.stringify(ultimoResultado));
});

server.listen(process.env.PORT || 3000);
