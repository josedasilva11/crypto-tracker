// === Constants ===
const API_URL = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=true&price_change_percentage=24h,7d';
const REFRESH_INTERVAL = 60;
const FAVORITES_KEY = 'crypto_tracker_favorites';

// === State ===
let coins = [];
let favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
let countdown = REFRESH_INTERVAL;
let countdownTimer = null;
let currentSort = 'market_cap_desc';
let searchQuery = '';
let showFavoritesOnly = false;
let sparklineCharts = {};
let detailChart = null;

// === DOM Elements ===
const coinGrid = document.getElementById('coin-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const countdownEl = document.getElementById('countdown');
const refreshBtn = document.getElementById('refresh-btn');
const filterAll = document.getElementById('filter-all');
const filterFavs = document.getElementById('filter-favs');
const detailOverlay = document.getElementById('detail-overlay');
const detailContent = document.getElementById('detail-content');
const detailClose = document.getElementById('detail-close');

// === Formatters ===
const fmtPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
});

const fmtCompact = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 2,
});

const fmtPercent = (val) => {
    if (val == null) return 'N/A';
    const sign = val >= 0 ? '+' : '';
    return `${sign}${val.toFixed(2)}%`;
};

const fmtNumber = new Intl.NumberFormat('en-US');

// === API ===
async function fetchCoins() {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json();
}

// === Favorites ===
function toggleFavorite(coinId) {
    const idx = favorites.indexOf(coinId);
    if (idx === -1) {
        favorites.push(coinId);
    } else {
        favorites.splice(idx, 1);
    }
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    renderCoins();
}

function isFavorite(coinId) {
    return favorites.includes(coinId);
}

// === Sorting ===
function sortCoins(data) {
    const sorted = [...data];
    switch (currentSort) {
        case 'market_cap_desc':
            sorted.sort((a, b) => (b.market_cap || 0) - (a.market_cap || 0));
            break;
        case 'market_cap_asc':
            sorted.sort((a, b) => (a.market_cap || 0) - (b.market_cap || 0));
            break;
        case 'price_desc':
            sorted.sort((a, b) => (b.current_price || 0) - (a.current_price || 0));
            break;
        case 'price_asc':
            sorted.sort((a, b) => (a.current_price || 0) - (b.current_price || 0));
            break;
        case 'change_desc':
            sorted.sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0));
            break;
        case 'change_asc':
            sorted.sort((a, b) => (a.price_change_percentage_24h || 0) - (b.price_change_percentage_24h || 0));
            break;
    }
    return sorted;
}

// === Filtering ===
function filterCoins(data) {
    let filtered = data;

    if (showFavoritesOnly) {
        filtered = filtered.filter(c => isFavorite(c.id));
    }

    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(c =>
            c.name.toLowerCase().includes(q) ||
            c.symbol.toLowerCase().includes(q)
        );
    }

    return filtered;
}

// === Sparkline Chart ===
function createSparkline(canvas, prices, isPositive) {
    const ctx = canvas.getContext('2d');
    const color = isPositive ? '#3fb950' : '#f85149';

    const gradient = ctx.createLinearGradient(0, 0, 0, 50);
    gradient.addColorStop(0, isPositive ? 'rgba(63,185,80,0.3)' : 'rgba(248,81,73,0.3)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: prices.map((_, i) => i),
            datasets: [{
                data: prices,
                borderColor: color,
                borderWidth: 1.5,
                backgroundColor: gradient,
                fill: true,
                pointRadius: 0,
                tension: 0.4,
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            scales: {
                x: { display: false },
                y: { display: false },
            },
            animation: false,
        }
    });
}

// === Render ===
function renderCoins() {
    // Destroy old sparkline charts
    Object.values(sparklineCharts).forEach(c => c.destroy());
    sparklineCharts = {};

    const filtered = filterCoins(sortCoins(coins));

    if (filtered.length === 0) {
        coinGrid.innerHTML = `
            <div class="loading">
                <p>${showFavoritesOnly ? 'No favorite coins yet. Click the star on any coin!' : 'No coins match your search.'}</p>
            </div>`;
        return;
    }

    coinGrid.innerHTML = filtered.map(coin => {
        const change24h = coin.price_change_percentage_24h || 0;
        const isPositive = change24h >= 0;
        const changeClass = isPositive ? 'positive' : 'negative';
        const favClass = isFavorite(coin.id) ? 'active' : '';

        return `
            <div class="coin-card" data-id="${coin.id}">
                <div class="coin-card-header">
                    <img class="coin-logo" src="${coin.image}" alt="${coin.name}" loading="lazy">
                    <div class="coin-name-group">
                        <div class="coin-name">${coin.name}</div>
                        <div class="coin-symbol">${coin.symbol}</div>
                    </div>
                    <span class="coin-rank">#${coin.market_cap_rank || '?'}</span>
                    <button class="fav-btn ${favClass}" data-fav="${coin.id}" title="Toggle favorite">
                        ${isFavorite(coin.id) ? '&#9733;' : '&#9734;'}
                    </button>
                </div>
                <div class="coin-price-row">
                    <span class="coin-price">${fmtPrice.format(coin.current_price)}</span>
                    <span class="coin-change ${changeClass}">${fmtPercent(change24h)}</span>
                </div>
                <div class="coin-meta">
                    <span>MCap: ${fmtCompact.format(coin.market_cap || 0)}</span>
                    <span>Vol: ${fmtCompact.format(coin.total_volume || 0)}</span>
                </div>
                <div class="sparkline-container">
                    <canvas id="spark-${coin.id}" height="50"></canvas>
                </div>
            </div>`;
    }).join('');

    // Create sparkline charts
    filtered.forEach(coin => {
        const canvas = document.getElementById(`spark-${coin.id}`);
        if (canvas && coin.sparkline_in_7d && coin.sparkline_in_7d.price) {
            const prices = coin.sparkline_in_7d.price;
            const isPositive = prices[prices.length - 1] >= prices[0];
            sparklineCharts[coin.id] = createSparkline(canvas, prices, isPositive);
        }
    });
}

// === Detail View ===
function showDetail(coinId) {
    const coin = coins.find(c => c.id === coinId);
    if (!coin) return;

    const change24h = coin.price_change_percentage_24h || 0;
    const change7d = coin.price_change_percentage_7d_in_currency || 0;
    const isPositive24h = change24h >= 0;
    const isPositive7d = change7d >= 0;

    detailContent.innerHTML = `
        <div class="detail-header">
            <img class="detail-logo" src="${coin.image}" alt="${coin.name}">
            <div class="detail-title">
                <h2>${coin.name}</h2>
                <span class="detail-symbol">${coin.symbol} &middot; Rank #${coin.market_cap_rank || '?'}</span>
            </div>
        </div>
        <div class="detail-price-section">
            <div class="detail-current-price">${fmtPrice.format(coin.current_price)}</div>
            <span class="coin-change ${isPositive24h ? 'positive' : 'negative'}">${fmtPercent(change24h)} (24h)</span>
            &nbsp;
            <span class="coin-change ${isPositive7d ? 'positive' : 'negative'}">${fmtPercent(change7d)} (7d)</span>
        </div>
        <div class="detail-stats">
            <div class="detail-stat">
                <div class="detail-stat-label">Market Cap</div>
                <div class="detail-stat-value">${fmtCompact.format(coin.market_cap || 0)}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">24h Volume</div>
                <div class="detail-stat-value">${fmtCompact.format(coin.total_volume || 0)}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">Circulating Supply</div>
                <div class="detail-stat-value">${coin.circulating_supply ? fmtNumber.format(Math.round(coin.circulating_supply)) : 'N/A'}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">Total Supply</div>
                <div class="detail-stat-value">${coin.total_supply ? fmtNumber.format(Math.round(coin.total_supply)) : 'N/A'}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">24h High</div>
                <div class="detail-stat-value">${fmtPrice.format(coin.high_24h || 0)}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">24h Low</div>
                <div class="detail-stat-value">${fmtPrice.format(coin.low_24h || 0)}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">ATH</div>
                <div class="detail-stat-value">${fmtPrice.format(coin.ath || 0)}</div>
            </div>
            <div class="detail-stat">
                <div class="detail-stat-label">ATH Change</div>
                <div class="detail-stat-value coin-change ${(coin.ath_change_percentage || 0) >= 0 ? 'positive' : 'negative'}">${fmtPercent(coin.ath_change_percentage)}</div>
            </div>
        </div>
        <div class="detail-chart-container">
            <canvas id="detail-spark" height="120"></canvas>
        </div>
    `;

    detailOverlay.classList.remove('hidden');

    // Create detail chart
    if (detailChart) {
        detailChart.destroy();
        detailChart = null;
    }

    const canvas = document.getElementById('detail-spark');
    if (canvas && coin.sparkline_in_7d && coin.sparkline_in_7d.price) {
        const prices = coin.sparkline_in_7d.price;
        const isPositive = prices[prices.length - 1] >= prices[0];
        const color = isPositive ? '#3fb950' : '#f85149';
        const ctx = canvas.getContext('2d');

        const gradient = ctx.createLinearGradient(0, 0, 0, 120);
        gradient.addColorStop(0, isPositive ? 'rgba(63,185,80,0.25)' : 'rgba(248,81,73,0.25)');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');

        // Generate labels for 7 days
        const step = Math.floor(prices.length / 7);
        const labels = prices.map((_, i) => {
            if (i % step === 0) {
                const daysAgo = 7 - Math.floor(i / step);
                return `${daysAgo}d ago`;
            }
            return '';
        });

        detailChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: '7-Day Price',
                    data: prices,
                    borderColor: color,
                    borderWidth: 2,
                    backgroundColor: gradient,
                    fill: true,
                    pointRadius: 0,
                    tension: 0.3,
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: (ctx) => fmtPrice.format(ctx.parsed.y),
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        ticks: { color: '#6e7681', maxTicksLimit: 7, font: { size: 10 } },
                        grid: { display: false },
                    },
                    y: {
                        display: true,
                        ticks: {
                            color: '#6e7681',
                            maxTicksLimit: 4,
                            font: { size: 10 },
                            callback: (v) => fmtCompact.format(v),
                        },
                        grid: { color: 'rgba(48,54,61,0.5)' },
                    }
                },
                animation: false,
            }
        });
    }
}

function hideDetail() {
    detailOverlay.classList.add('hidden');
    if (detailChart) {
        detailChart.destroy();
        detailChart = null;
    }
}

// === Countdown & Auto-refresh ===
function startCountdown() {
    clearInterval(countdownTimer);
    countdown = REFRESH_INTERVAL;
    countdownEl.textContent = `${countdown}s`;

    countdownTimer = setInterval(() => {
        countdown--;
        countdownEl.textContent = `${countdown}s`;
        if (countdown <= 0) {
            loadData();
        }
    }, 1000);
}

// === Load Data ===
async function loadData() {
    try {
        coins = await fetchCoins();
        renderCoins();
    } catch (err) {
        console.error('Failed to fetch coin data:', err);
        coinGrid.innerHTML = `
            <div class="error-msg">
                <p>Failed to load market data. CoinGecko API may be rate-limited.</p>
                <p style="font-size:0.85rem;color:var(--text-secondary);">${err.message}</p>
                <button onclick="loadData()">Retry</button>
            </div>`;
    }
    startCountdown();
}

// === Event Listeners ===
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    renderCoins();
});

sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderCoins();
});

refreshBtn.addEventListener('click', () => {
    loadData();
});

filterAll.addEventListener('click', () => {
    showFavoritesOnly = false;
    filterAll.classList.add('active');
    filterFavs.classList.remove('active');
    renderCoins();
});

filterFavs.addEventListener('click', () => {
    showFavoritesOnly = true;
    filterFavs.classList.add('active');
    filterAll.classList.remove('active');
    renderCoins();
});

coinGrid.addEventListener('click', (e) => {
    // Handle favorite button click
    const favBtn = e.target.closest('.fav-btn');
    if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.fav);
        return;
    }

    // Handle card click
    const card = e.target.closest('.coin-card');
    if (card) {
        showDetail(card.dataset.id);
    }
});

detailClose.addEventListener('click', hideDetail);
detailOverlay.addEventListener('click', (e) => {
    if (e.target === detailOverlay) hideDetail();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideDetail();
});

// === Init ===
loadData();
