# Crypto Tracker

A live cryptocurrency price dashboard built with vanilla JavaScript. Track real-time prices, market caps, and 7-day trends with interactive sparkline charts.

**[Live Demo](https://josedasilva11.github.io/crypto-tracker/)**

## Screenshots

| Dashboard | Coin Detail |
|-----------|-------------|
| ![Dashboard](screenshot.png) | ![Detail](screenshot-detail.png) |

## Features

- **Real-time prices** for top 20 cryptocurrencies by market cap
- **Sparkline charts** showing 7-day price history
- **Auto-refresh** every 60 seconds with countdown timer
- **Search and filter** coins by name or symbol
- **Sort** by price, 24h change, or market cap
- **Favorites** saved to localStorage
- **Coin detail view** with extended stats (ATH, supply, 24h high/low)
- **Dark theme** with green/red gain/loss indicators
- **Fully responsive** grid layout

## Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** - No frameworks, no build step
- **[CoinGecko API](https://www.coingecko.com/en/api)** - Free cryptocurrency market data
- **[Chart.js](https://www.chartjs.org/)** - Sparkline and detail charts via CDN
- **[Inter](https://fonts.google.com/specimen/Inter)** - Google Fonts
- **GitHub Pages** - Static hosting

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/josedasilva11/crypto-tracker.git
   ```
2. Open `index.html` in your browser, or serve locally:
   ```bash
   npx serve .
   ```

No build tools or API keys required.

## API

This project uses the free CoinGecko API v3. No authentication is needed. The dashboard fetches the top 20 coins by market cap with sparkline data included.

## License

MIT
