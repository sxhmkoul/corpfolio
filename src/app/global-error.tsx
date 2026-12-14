"use client";

/**
 * Replaces the root layout when it fails, so it can't rely on globals.css or
 * the app font: everything it needs is inline.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#ecefec",
          color: "#18202b",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <title>Something went wrong · Corpfolio</title>
        <main style={{ maxWidth: 520, padding: 24 }}>
          <h1 style={{ fontSize: 32, lineHeight: 1.15, margin: 0 }}>Corpfolio didn&apos;t load</h1>
          <p style={{ fontSize: 18, lineHeight: 1.5, color: "#5a6472" }}>
            Something went wrong on our side. Your data is safe. Try again in a moment.
          </p>
          {digest && <p style={{ fontSize: 14, color: "#6b7580" }}>Reference: {digest}</p>}
          <button
            onClick={() => retry()}
            style={{
              marginTop: 16,
              height: 48,
              padding: "0 20px",
              border: 0,
              borderRadius: 6,
              background: "#0d5c48",
              color: "#fff",
              fontSize: 17,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
