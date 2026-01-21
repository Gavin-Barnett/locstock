// This endpoint gets dividend yield data from Finnhub

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  const apiKey = process.env.FINNHUB_API_KEY

  try {
    // Use Finnhub's basic financials endpoint which includes dividend yield
    const url = `https://finnhub.io/api/v1/stock/metric?symbol=${symbol}&metric=all&token=${apiKey}`

    const response = await fetch(url)

    if (!response.ok) {
      console.log('Finnhub dividend error:', response.status)
      return Response.json({ hasDividend: false })
    }

    const data = await response.json()

    // Finnhub returns dividendYieldIndicatedAnnual as a percentage already
    const dividendYield = data?.metric?.dividendYieldIndicatedAnnual

    if (!dividendYield || dividendYield === 0) {
      return Response.json({ hasDividend: false })
    }

    return Response.json({
      hasDividend: true,
      dividendYield: dividendYield.toFixed(2)
    })
  } catch (error) {
    console.log('Dividend fetch error:', error.message)
    return Response.json({ hasDividend: false })
  }
}
