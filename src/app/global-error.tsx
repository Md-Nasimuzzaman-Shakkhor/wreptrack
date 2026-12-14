"use client";

/** Last resort: the whole layout failed, so this page brings its own <html> and plain styles. */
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
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 16,
          padding: 24,
          background: "#08090B",
          color: "#F4F4F4",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 40, letterSpacing: 1 }}>REP FAILED.</h1>
        <p style={{ margin: 0, color: "#929BA5", lineHeight: 1.5 }}>
          WRepTrack hit an unexpected problem. Your saved workouts are safe.
        </p>
        {error.digest && (
          <p style={{ margin: 0, color: "#929BA5", fontSize: 12 }}>Reference: {error.digest}</p>
        )}
        <button
          type="button"
          onClick={reset}
          style={{
            height: 52,
            border: "1px solid #C8CDD3",
            background: "#C8CDD3",
            color: "#08090B",
            fontWeight: 700,
            fontSize: 16,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
