// This endpoint gets the current price and day change for a stock
// Example: /api/quote?symbol=AAPL returns current price info

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  try {
    // Fetch both quote and company profile in parallel
    const [quoteRes, profileRes] = await Promise.all([
      fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`),
      fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`)
    ])

    if (!quoteRes.ok) {
      if (quoteRes.status === 429) {
        return Response.json({ error: 'Rate limit exceeded. Please wait a moment.' }, { status: 429 })
      }
      return Response.json({ error: 'Failed to get stock quote' }, { status: 500 })
    }

    const quote = await quoteRes.json()
    const profile = await profileRes.json()

    // Check if we got valid data (c = current price)
    if (!quote.c || quote.c === 0) {
      return Response.json({ error: 'Stock not found or no price data available' }, { status: 404 })
    }

    return Response.json({
      symbol: symbol,
      name: profile.name || symbol,
      exchange: profile.exchange || 'US',
      price: quote.c,           // Current price
      change: quote.d,          // Dollar change
      changePercent: quote.dp,  // Percent change
      high: quote.h,            // Day high
      low: quote.l,             // Day low
      open: quote.o,            // Open price
      prevClose: quote.pc       // Previous close
    })
  } catch (error) {
    return Response.json({ error: 'Failed to get quote. Please try again.' }, { status: 500 })
  }
}
