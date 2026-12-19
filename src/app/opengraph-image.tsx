import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Cushion: Stock-Token Loan Protection Desk on Robinhood Chain";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#111214",
          color: "#F4F3EE",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          borderTop: "6px solid #2CC49B",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
              <rect x="6" y="7.5" width="36" height="5" rx="2.5" fill="#F4F3EE" />
              <rect x="6" y="17.5" width="25" height="13" rx="6.5" fill="#2CC49B" />
              <rect x="35" y="17.5" width="7" height="13" rx="3.5" fill="#F0A93B" />
              <rect x="6" y="35.5" width="36" height="5" rx="2.5" fill="#F4F3EE" />
            </svg>
            <span style={{ fontSize: "34px", fontWeight: 800, letterSpacing: "-0.04em" }}>
              cushion
            </span>
          </div>
          <span
            style={{
              fontSize: "16px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#B6BAC4",
              border: "1px solid #2B2F38",
              padding: "10px 18px",
              borderRadius: "999px",
            }}
          >
            Robinhood Chain (4663) · Morpho Blue
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "940px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.04em",
              color: "#F4F3EE",
            }}
          >
            Know when your stock-backed loan is at risk.
          </div>
          <div style={{ fontSize: "24px", lineHeight: 1.45, color: "#B6BAC4" }}>
            Cushion watches loans backed by Robinhood Chain stock tokens and warns you
            early when a stock split, a paused price feed, or a weekend price drop puts
            them at risk.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #2B2F38",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#8E94A2",
          }}
        >
          <span style={{ color: "#2CC49B", fontWeight: 600 }}>
            Non-custodial Morpho Blue setAuthorization · 12% trigger · 28% target
          </span>
          <span>Powered by Quicknode</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
