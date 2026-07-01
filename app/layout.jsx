import "./globals.css";

export const metadata = {
  title: "JARVIS X5 3D Localization",
  description: "BMW B47D20B exploded engine visualization"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
