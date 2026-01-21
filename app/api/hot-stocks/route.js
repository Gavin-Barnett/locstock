// This endpoint returns popular stocks with strong buy ratings
// We use a curated list of well-known stocks and fetch their current data

export async function GET() {
  // Popular stocks to check - these are high-volume, commonly tracked stocks
  const popularSymbols = [
    'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'AMD',
    'NFLX', 'CRM', 'ORCL', 'ADBE', 'INTC', 'CSCO', 'QCOM', 'AVGO',
    'UBER', 'SHOP', 'SQ', 'PYPL', 'COIN', 'PLTR', 'SNOW', 'NET'
  ]

  try {
    // Fetch recommendations and quotes for all stocks in parallel
    const stockDataPromises = popularSymbols.map(async (symbol) => {
      try {
        const [recRes, quoteRes] = await Promise.all([
          fetch(`https://finnhub.io/api/v1/stock/recommendation?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`),
          fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`)
        ])

        if (!recRes.ok || !quoteRes.ok) return null

        const recData = await recRes.json()
        const quoteData = await quoteRes.json()

        // Get latest recommendation
        if (!recData || recData.length === 0) return null

        const latest = recData[0]
        const totalAnalysts = latest.strongBuy + latest.buy + latest.hold + latest.sell + latest.strongSell

        if (totalAnalysts === 0) return null

        // Calculate sentiment score (higher = more bullish)
        const score = (
          latest.strongBuy * 5 +
          latest.buy * 4 +
          latest.hold * 3 +
          latest.sell * 2 +
          latest.strongSell * 1
        ) / totalAnalysts

        return {
          symbol,
          score,
          strongBuy: latest.strongBuy,
          price: quoteData.c,
          change: quoteData.d,
          changePercent: quoteData.dp
        }
      } catch {
        return null
      }
    })

    const results = await Promise.all(stockDataPromises)

    // Filter out nulls, sort by score (highest first), take top 10
    const hotStocks = results
      .filter(stock => stock !== null && stock.score >= 3.5) // Only stocks with Buy or better
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(stock => ({
        symbol: stock.symbol,
        change: stock.change,
        changePercent: stock.changePercent
      }))

    return Response.json({ stocks: hotStocks })
  } catch (error) {
    console.log('Hot stocks error:', error.message)
    return Response.json({ stocks: [] })
  }
}
