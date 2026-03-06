export const metadata = {
  title: 'Feedback Portal',
  description: 'Share your work, effortlessly.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
