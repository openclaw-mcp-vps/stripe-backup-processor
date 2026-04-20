import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = {
  width: 1200,
  height: 630
};

export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          background: "#0d1117",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px",
          color: "#f3f8ff"
        }}
      >
        <div style={{ fontSize: 34, color: "#ffd166", letterSpacing: 3 }}>STRIPE-BACKUP-PROCESSOR</div>
        <div style={{ fontSize: 72, lineHeight: 1.1, width: "85%", fontWeight: 700 }}>
          Payment continuity when Stripe suspends your account.
        </div>
        <div style={{ fontSize: 30, color: "#8cdac8" }}>Square + PayPal failover • Real-time webhook routing • Zero downtime</div>
      </div>
    ),
    {
      ...size
    }
  );
}
