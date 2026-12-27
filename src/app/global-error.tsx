"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#0b0f0e",
          color: "#e7ece9",
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          minHeight: "100vh",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: "2.5rem", fontWeight: 800 }}>ChemQuest</div>
        <h2 style={{ fontSize: "1.1rem", margin: 0 }}>
          A critical error occurred
        </h2>
        <p style={{ maxWidth: "26rem", fontSize: "0.85rem", opacity: 0.7 }}>
          The application failed to start. Reloading usually fixes this.
          {error?.digest ? ` (ref: ${error.digest})` : ""}
        </p>
        <button
          onClick={reset}
          style={{
            background: "#10b981",
            color: "#04140f",
            border: "none",
            borderRadius: "999px",
            padding: "0.6rem 1.6rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Reload ChemQuest
        </button>
      </body>
    </html>
  );
}
