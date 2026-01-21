// This endpoint gets dividend yield data from Yahoo Finance

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  try {
    // Yahoo Finance API for stock summary including dividend yield
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${symbol}?modules=summaryDetail`

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    })

    if (!response.ok) {
      console.log('Yahoo Finance dividend error:', response.status)
      return Response.json({ hasDividend: false })
    }

    const data = await response.json()
    const summaryDetail = data?.quoteSummary?.result?.[0]?.summaryDetail

    if (!summaryDetail) {
      return Response.json({ hasDividend: false })
    }

    // dividendYield is returned as a decimal (e.g., 0.0052 for 0.52%)
    const dividendYield = summaryDetail.dividendYield?.raw
    const trailingAnnualDividendYield = summaryDetail.trailingAnnualDividendYield?.raw

    // Use dividendYield if available, otherwise use trailingAnnualDividendYield
    const yield_ = dividendYield || trailingAnnualDividendYield

    if (!yield_ || yield_ === 0) {
      return Response.json({ hasDividend: false })
    }

    // Convert to percentage
    const yieldPercent = (yield_ * 100).toFixed(2)

    return Response.json({
      hasDividend: true,
      dividendYield: yieldPercent
    })
  } catch (error) {
    console.log('Dividend fetch error:', error.message)
    return Response.json({ hasDividend: false })
  }
}
