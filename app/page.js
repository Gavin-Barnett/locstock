'use client'

import { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

export default function Home() {
  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showResults, setShowResults] = useState(false)

  // Selected stock state
  const [selectedStock, setSelectedStock] = useState(null)
  const [quote, setQuote] = useState(null)
  const [candles, setCandles] = useState([])
  const [news, setNews] = useState([])
  const [sentiment, setSentiment] = useState(null)
  const [timeRange, setTimeRange] = useState('1M')

  // Loading and error states
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Dark mode state
  const [darkMode, setDarkMode] = useState(false)

  // Hot stocks state
  const [hotStocks, setHotStocks] = useState([])

  // Dividend state
  const [dividend, setDividend] = useState(null)

  // Fetch hot stocks on page load
  useEffect(() => {
    async function fetchHotStocks() {
      try {
        const res = await fetch('/api/hot-stocks')
        const data = await res.json()
        if (data.stocks) {
          setHotStocks(data.stocks)
        }
      } catch (err) {
        console.error('Failed to fetch hot stocks:', err)
      }
    }
    fetchHotStocks()
  }, [])

  // Handle clicking a hot stock
  function handleHotStockClick(symbol) {
    setSelectedStock(symbol)
    setSearchQuery(symbol)
    setSearchResults([])
    setShowResults(false)
    loadStockData(symbol)
  }

  // Toggle dark mode and update body class for full background
  function toggleDarkMode() {
    const newDarkMode = !darkMode
    setDarkMode(newDarkMode)
    if (newDarkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
  }

  // Search for stocks when user types
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    // Don't search if the query matches the already selected stock
    if (selectedStock && searchQuery.toUpperCase() === selectedStock.toUpperCase()) {
      return
    }

    // Wait 300ms after user stops typing before searching
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`)
        const data = await res.json()
        if (data.results) {
          setSearchResults(data.results)
          setShowResults(true)
        }
      } catch (err) {
        console.error('Search failed:', err)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery, selectedStock])

  // Load stock data when a stock is selected
  async function loadStockData(symbol) {
    setLoading(true)
    setError(null)

    try {
      // Fetch all data in parallel for speed
      const [quoteRes, candlesRes, newsRes, recRes, dividendRes] = await Promise.all([
        fetch(`/api/quote?symbol=${symbol}`),
        fetch(`/api/candles?symbol=${symbol}&range=${timeRange}`),
        fetch(`/api/news?symbol=${symbol}`),
        fetch(`/api/recommendation?symbol=${symbol}`),
        fetch(`/api/dividend?symbol=${symbol}`)
      ])

      const quoteData = await quoteRes.json()
      const candlesData = await candlesRes.json()
      const newsData = await newsRes.json()
      const recData = await recRes.json()
      const dividendData = await dividendRes.json()

      // Check for errors
      if (quoteData.error) {
        setError(quoteData.error)
        setLoading(false)
        return
      }

      setQuote(quoteData)
      setCandles(candlesData.candles || [])
      setNews(newsData.articles || [])
      setSentiment(recData)
      setDividend(dividendData)
    } catch (err) {
      setError('Failed to load stock data. Please try again.')
    }

    setLoading(false)
  }

  // Handle stock selection from search results
  function handleSelectStock(stock) {
    setSelectedStock(stock.symbol)
    setSearchQuery(stock.symbol)
    setSearchResults([])  // Clear results so dropdown doesn't reopen
    setShowResults(false)
    loadStockData(stock.symbol)
  }

  // Handle time range change for chart
  async function handleTimeRangeChange(range) {
    setTimeRange(range)
    if (selectedStock) {
      try {
        const res = await fetch(`/api/candles?symbol=${selectedStock}&range=${range}`)
        const data = await res.json()
        setCandles(data.candles || [])
      } catch (err) {
        console.error('Failed to load chart data:', err)
      }
    }
  }

  // Format price for display
  function formatPrice(price) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price)
  }

  // Format date for chart tooltip
  function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  // Calculate change based on chart data for selected time range
  function getChartChange() {
    if (candles.length < 2) {
      // Fall back to daily change from quote if not enough chart data
      return { change: quote?.change || 0, changePercent: quote?.changePercent || 0 }
    }
    const firstPrice = candles[0].price
    const lastPrice = candles[candles.length - 1].price
    const change = lastPrice - firstPrice
    const changePercent = (change / firstPrice) * 100
    return { change, changePercent }
  }

  // Format date for news
  function formatNewsDate(timestamp) {
    const date = new Date(timestamp)
    const now = new Date()
    const diffHours = Math.floor((now - date) / (1000 * 60 * 60))

    if (diffHours < 24) {
      return `${diffHours} hours ago`
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // Calculate average sentiment rating
  function getAverageSentiment() {
    if (!sentiment) return null
    const total = sentiment.strongBuy + sentiment.buy + sentiment.hold + sentiment.sell + sentiment.strongSell
    if (total === 0) return null

    // Weighted average: Strong Buy=5, Buy=4, Hold=3, Sell=2, Strong Sell=1
    const score = (
      sentiment.strongBuy * 5 +
      sentiment.buy * 4 +
      sentiment.hold * 3 +
      sentiment.sell * 2 +
      sentiment.strongSell * 1
    ) / total

    if (score >= 4.5) return { label: 'Strong Buy', className: 'buy' }
    if (score >= 3.5) return { label: 'Buy', className: 'buy' }
    if (score >= 2.5) return { label: 'Hold', className: 'hold' }
    if (score >= 1.5) return { label: 'Sell', className: 'sell' }
    return { label: 'Strong Sell', className: 'sell' }
  }

  return (
    <div className={`container ${darkMode ? 'dark' : ''}`}>
      <header className="header">
        <h1>LocStock</h1>
        <button className="dark-mode-toggle" onClick={toggleDarkMode}>
          {darkMode ? '☀️' : '🌙'}
        </button>
      </header>

      {/* Search Section */}
      <div className="search-section">
        <input
          type="text"
          className="search-input"
          placeholder="Search stocks by ticker or company name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => searchResults.length > 0 && setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
        />

        {showResults && searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map((stock) => (
              <div
                key={stock.symbol}
                className="search-result-item"
                onClick={() => handleSelectStock(stock)}
              >
                <div className="result-symbol">{stock.symbol}</div>
                <div className="result-name">{stock.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hot Stocks Section */}
      {hotStocks.length > 0 && (
        <div className="hot-stocks-section">
          <div className="hot-stocks-label">Hot Stocks</div>
          <div className="hot-stocks-row">
            {hotStocks.map((stock) => (
              <button
                key={stock.symbol}
                className="hot-stock-btn"
                onClick={() => handleHotStockClick(stock.symbol)}
              >
                <span className="hot-stock-symbol">{stock.symbol}</span>
                <span className={`hot-stock-change ${stock.changePercent >= 0 ? 'positive' : 'negative'}`}>
                  {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent?.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && <div className="error">{error}</div>}

      {/* Loading State */}
      {loading && <div className="loading">Loading stock data...</div>}

      {/* Stock Data Display */}
      {!loading && quote && (
        <>
          {/* Price Card */}
          <div className="stock-card">
            <div className="stock-header">
              <div className="stock-title">
                {quote.exchange}: {quote.symbol}
              </div>
              <div className="stock-price-row">
                <div className="stock-price">{formatPrice(quote.price)}</div>
                {(() => {
                  const { change, changePercent } = getChartChange()
                  return (
                    <div className={`stock-change ${change >= 0 ? 'positive' : 'negative'}`}>
                      {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent.toFixed(2)}%)
                    </div>
                  )
                })()}
              </div>
              {dividend?.hasDividend && (
                <div className="dividend-info">
                  Dividend Yield: {dividend.dividendYield}%
                </div>
              )}
            </div>

            {/* Chart Section */}
            <div className="chart-section">
              <div className="time-buttons">
                {['1D', '1W', '1M', '3M', '1Y', '5Y'].map((range) => (
                  <button
                    key={range}
                    className={`time-btn ${timeRange === range ? 'active' : ''}`}
                    onClick={() => handleTimeRangeChange(range)}
                  >
                    {range}
                  </button>
                ))}
              </div>

              {candles.length > 0 ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={candles}>
                      <XAxis
                        dataKey="date"
                        tickFormatter={formatDate}
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => `$${v.toFixed(0)}`}
                        tick={{ fontSize: 12 }}
                        width={60}
                      />
                      <Tooltip
                        formatter={(value) => [formatPrice(value), 'Price']}
                        labelFormatter={formatDate}
                      />
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke={getChartChange().change >= 0 ? '#2e7d32' : '#c62828'}
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-state">No chart data available</div>
              )}
            </div>
          </div>

          {/* Sentiment Card */}
          {sentiment && (sentiment.buy > 0 || sentiment.hold > 0 || sentiment.sell > 0) && (
            <div className="stock-card">
              <div className="section-header">
                <h3 className="section-title">Analyst Sentiment</h3>
                {(() => {
                  const avg = getAverageSentiment()
                  return avg ? (
                    <span className={`sentiment-avg ${avg.className}`}>{avg.label}</span>
                  ) : null
                })()}
              </div>
              <div className="sentiment-bars">
                <div className="sentiment-bar">
                  <div className="sentiment-label">Strong Buy</div>
                  <div className="sentiment-value buy">{sentiment.strongBuy}</div>
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-label">Buy</div>
                  <div className="sentiment-value buy">{sentiment.buy}</div>
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-label">Hold</div>
                  <div className="sentiment-value hold">{sentiment.hold}</div>
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-label">Sell</div>
                  <div className="sentiment-value sell">{sentiment.sell}</div>
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-label">Strong Sell</div>
                  <div className="sentiment-value sell">{sentiment.strongSell}</div>
                </div>
              </div>
            </div>
          )}

          {/* News Card */}
          <div className="stock-card">
            <h3 className="section-title">Recent News</h3>
            {news.length > 0 ? (
              <div className="news-grid">
                {news.slice(0, 6).map((article) => (
                  <div key={article.id} className="news-item">
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="news-title"
                    >
                      {article.title}
                    </a>
                    <div className="news-meta">
                      {article.source} • {formatNewsDate(article.date)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">No recent news</div>
            )}
          </div>
        </>
      )}

      {/* Empty State */}
      {!loading && !quote && !error && (
        <div className="empty-state">
          Search for a stock to get started
        </div>
      )}
    </div>
  )
}
