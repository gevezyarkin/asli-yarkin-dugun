// src/app/layout.js
export const metadata = {
  title: 'Aslı & Yarkın — Düğün Daveti',
  description: 'Düğün RSVP Sistemi',
}

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
