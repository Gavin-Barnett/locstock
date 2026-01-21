# LockStock

A simple stock tracker app that lets you search for US stocks, view prices, charts, news, and analyst sentiment.

## Setup

### 1. Get a Finnhub API Key

1. Go to [https://finnhub.io/](https://finnhub.io/)
2. Click "Get free API key" and create an account
3. Copy your API key from the dashboard

### 2. Add Your API Key

Open the `.env.local` file and replace `your_api_key_here` with your actual key:

```
FINNHUB_API_KEY=your_actual_key_here
```

### 3. Install Dependencies

Open a terminal in this folder and run:

```bash
npm install
```

### 4. Start the App

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

- **Search**: Find stocks by ticker symbol (like AAPL) or company name (like Apple)
- **Price**: See current price and daily change
- **Chart**: Interactive price chart with 1D, 1W, 1M, 3M, 1Y, 5Y views
- **News**: Recent news articles about the stock
- **Sentiment**: Analyst buy/hold/sell recommendations

## Project Structure

```
lockstock/
├── app/
│   ├── api/              # Server-side API routes (keeps your API key secret)
│   │   ├── search/       # Search for stocks
│   │   ├── quote/        # Get current price
│   │   ├── candles/      # Get price history for charts
│   │   ├── news/         # Get news articles
│   │   └── recommendation/ # Get analyst ratings
│   ├── globals.css       # Styling
│   ├── layout.js         # Page wrapper
│   └── page.js           # Main app page
├── .env.local            # Your secret API key (never commit this!)
├── .gitignore            # Files to ignore in git
└── package.json          # Project dependencies
```

## Troubleshooting

**"Rate limit exceeded"**: Finnhub's free tier has limits. Wait a moment and try again.

**No results when searching**: Make sure you're searching for US stocks (symbols without dots).

**Chart shows "No data"**: Some stocks may not have data for certain time ranges.
