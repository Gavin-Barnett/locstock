import './globals.css'

export const metadata = {
  title: 'LocStock - Stock Tracker',
  description: 'Search and track US stocks',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
