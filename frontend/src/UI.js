// UI.js
import React, { useState } from "react";
import App from "./App";              // your main app page
import bgImage from "./assests/Aii.jpg"; // change path/name if needed

function HomePage({ onContinue }) {
  return (
    <div
      style={{
        minHeight: "100%",
        width: "100%",
        display: "flex",
        alignItems: "center",
       // justifyContent: "center",
        color: "white",
        fontFamily: "system-ui, sans-serif",
        backgroundImage: `linear-gradient(
          to bottom right,
          rgba(0, 0, 0, 0.7),
          rgba(15, 23, 42, 0.9)
        ), url(${bgImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div style={{ textAlign: "left", maxWidth: "600px", padding: "2rem" }}>
        <p
          style={{
            letterSpacing: "0.2em",
            fontSize: "0.8rem",
            textTransform: "uppercase",
            marginBottom: "0.75rem",
            opacity: 0.8,
          }}
        >
          Predict. Plan. Grow.
        </p>

        <h1
          style={{
            fontSize: "3rem",
            lineHeight: 1.1,
            marginBottom: "1rem",
            fontWeight: 600,
          }}
        >
          AI Sales Forecast
          <br />
          System
        </h1>

        <p
          style={{
            fontSize: "1rem",
            maxWidth: "420px",
            marginBottom: "2rem",
            opacity: 0.9,
          }}
        >
          Explore what your future sales might look like with intelligent,
          data-driven predictions.
        </p>

        <button
          onClick={onContinue}
          style={{
            padding: "0.9rem 2.6rem",
            fontSize: "1rem",
            borderRadius: "999px",
            border: "none",
            cursor: "pointer",
            background: "linear-gradient(135deg, #fbbf24, #f97316)",
            color: "#111827",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Start Forecasting
        </button>
      </div>
    </div>
  );
}

export default function UI() {
  const [showApp, setShowApp] = useState(false);

  // After clicking the button, show your main App component
  if (showApp) {
    return <App />;
  }

  // Initial landing screen
  return <HomePage onContinue={() => setShowApp(true)} />;
}
