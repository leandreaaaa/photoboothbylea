import "./globals.css";

export const metadata = {
  title: "friendzmas by lea",
  description: "little moments, printed memories.",
};

export const viewport = {
  themeColor: "#f4ece0",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
