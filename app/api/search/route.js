// This endpoint searches for stocks by ticker or company name
// Example: /api/search?q=apple returns matching stocks

export async function GET(request) {
  // Get the search query from the URL
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')

  // If no query provided, return empty results
  if (!query) {
    return Response.json({ results: [] })
  }

  try {
    // Call Finnhub API (the key stays secret on the server)
    const response = await fetch(
      `https://finnhub.io/api/v1/search?q=${encodeURIComponent(query)}&token=${process.env.FINNHUB_API_KEY}`
    )

    // Check if Finnhub returned an error
    if (!response.ok) {
      if (response.status === 429) {
        return Response.json({ error: 'Rate limit exceeded. Please wait a moment.' }, { status: 429 })
      }
      return Response.json({ error: 'Failed to search stocks' }, { status: 500 })
    }

    const data = await response.json()

    // Filter to only US stocks (exchanges like NYSE, NASDAQ)
    const usStocks = (data.result || []).filter(stock =>
      stock.type === 'Common Stock' &&
      (stock.displaySymbol.indexOf('.') === -1) // US stocks don't have dots in symbols
    ).slice(0, 10) // Limit to 10 results

    return Response.json({ results: usStocks })
  } catch (error) {
    return Response.json({ error: 'Search failed. Please try again.' }, { status: 500 })
  }
}
