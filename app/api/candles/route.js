// This endpoint gets historical price data for the chart
// Uses Yahoo Finance (free) instead of Finnhub (requires paid subscription for candles)

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')
  const range = searchParams.get('range') || '1M'

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  // Map our range options to Yahoo Finance parameters
  // range: time period, interval: data point frequency
  let yahooRange, yahooInterval

  switch (range) {
    case '1D':
      yahooRange = '1d'
      yahooInterval = '5m'  // 5-minute intervals for 1 day
      break
    case '1W':
      yahooRange = '5d'
      yahooInterval = '15m' // 15-minute intervals for 1 week
      break
    case '1M':
      yahooRange = '1mo'
      yahooInterval = '1d'  // Daily for 1 month
      break
    case '3M':
      yahooRange = '3mo'
      yahooInterval = '1d'
      break
    case '1Y':
      yahooRange = '1y'
      yahooInterval = '1d'
      break
    case '5Y':
      yahooRange = '5y'
      yahooInterval = '1wk' // Weekly for 5 years
      break
    default:
      yahooRange = '1mo'
      yahooInterval = '1d'
  }

  try {
    // Yahoo Finance API endpoint
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=${yahooRange}&interval=${yahooInterval}`

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0'  // Yahoo requires a user agent
      }
    })

    if (!response.ok) {
      console.log('Yahoo Finance error:', response.status)
      return Response.json({ error: 'Failed to get price history' }, { status: 500 })
    }

    const data = await response.json()

    // Check if we got valid data
    const result = data?.chart?.result?.[0]
    if (!result || !result.timestamp || !result.indicators?.quote?.[0]?.close) {
      return Response.json({ error: 'No price data available' }, { status: 404 })
    }

    const timestamps = result.timestamp
    const closes = result.indicators.quote[0].close

    // Transform into chart-friendly format, filtering out null values
    const candles = timestamps
      .map((timestamp, i) => ({
        date: timestamp * 1000,  // Convert to milliseconds
        price: closes[i]
      }))
      .filter(candle => candle.price !== null)  // Remove any gaps in data

    return Response.json({ candles })
  } catch (error) {
    console.log('Candles fetch error:', error.message)
    return Response.json({ error: 'Failed to get price history. Please try again.' }, { status: 500 })
  }
}
