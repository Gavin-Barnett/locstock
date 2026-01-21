// This endpoint gets analyst recommendations (buy/hold/sell ratings)
// Example: /api/recommendation?symbol=AAPL returns analyst sentiment

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  try {
    const response = await fetch(
      `https://finnhub.io/api/v1/stock/recommendation?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`
    )

    if (!response.ok) {
      if (response.status === 429) {
        return Response.json({ error: 'Rate limit exceeded. Please wait a moment.' }, { status: 429 })
      }
      return Response.json({ error: 'Failed to get recommendations' }, { status: 500 })
    }

    const data = await response.json()

    // Get the most recent recommendation (first in array)
    if (!data || data.length === 0) {
      return Response.json({
        buy: 0,
        hold: 0,
        sell: 0,
        strongBuy: 0,
        strongSell: 0
      })
    }

    const latest = data[0]

    return Response.json({
      buy: latest.buy || 0,
      hold: latest.hold || 0,
      sell: latest.sell || 0,
      strongBuy: latest.strongBuy || 0,
      strongSell: latest.strongSell || 0,
      period: latest.period
    })
  } catch (error) {
    return Response.json({ error: 'Failed to get recommendations. Please try again.' }, { status: 500 })
  }
}
