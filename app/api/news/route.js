// This endpoint gets recent news articles about a stock
// Example: /api/news?symbol=AAPL returns recent Apple news

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return Response.json({ error: 'Symbol is required' }, { status: 400 })
  }

  // Get news from the last 7 days
  const today = new Date()
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

  const toDate = today.toISOString().split('T')[0]
  const fromDate = weekAgo.toISOString().split('T')[0]

  try {
    const response = await fetch(
      `https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${fromDate}&to=${toDate}&token=${process.env.FINNHUB_API_KEY}`
    )

    if (!response.ok) {
      if (response.status === 429) {
        return Response.json({ error: 'Rate limit exceeded. Please wait a moment.' }, { status: 429 })
      }
      return Response.json({ error: 'Failed to get news' }, { status: 500 })
    }

    const data = await response.json()

    // Diversify sources - try to get articles from different sources
    const allArticles = (data || []).map(article => ({
      id: article.id,
      title: article.headline,
      source: article.source,
      url: article.url,
      date: article.datetime * 1000,
      summary: article.summary
    }))

    // Pick one article per source first, then fill remaining slots
    const seenSources = new Set()
    const diverseArticles = []

    // First pass: one article per unique source
    for (const article of allArticles) {
      if (!seenSources.has(article.source) && diverseArticles.length < 6) {
        seenSources.add(article.source)
        diverseArticles.push(article)
      }
    }

    // Second pass: fill remaining slots if we don't have 6 yet
    for (const article of allArticles) {
      if (diverseArticles.length >= 6) break
      if (!diverseArticles.find(a => a.id === article.id)) {
        diverseArticles.push(article)
      }
    }

    return Response.json({ articles: diverseArticles })
  } catch (error) {
    return Response.json({ error: 'Failed to get news. Please try again.' }, { status: 500 })
  }
}
