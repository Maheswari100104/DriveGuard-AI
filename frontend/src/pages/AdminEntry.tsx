import React from "react";

interface AdminEntryProps {
  onNewAdmin: () => void;
  onExistingAdmin: () => void;
  onBack: () => void;
}

const AdminEntry: React.FC<AdminEntryProps> = ({
  onNewAdmin,
  onExistingAdmin,
  onBack,
}) => {
  return (
    <div style={styles.page}>
      {/* Background effects */}
      <div style={styles.backgroundGlowTop} />
      <div style={styles.backgroundGlowBottom} />

      <div style={styles.card}>
        {/* =================================================
            BACK
        ================================================= */}

        <button
          type="button"
          onClick={onBack}
          style={styles.backButton}
          onMouseEnter={(event) => {
            event.currentTarget.style.color = "#38bdf8";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.color = "#64748b";
          }}
        >
          ← Back
        </button>

        {/* =================================================
            HEADER
        ================================================= */}

        <div style={styles.header}>
          <div style={styles.logoBox}>
            <span style={styles.logoText}>DG</span>
          </div>

          <div style={styles.eyebrow}>
            FLEET ADMINISTRATION
          </div>

          <h1 style={styles.title}>
            Admin
          </h1>

          <p style={styles.subtitle}>
            How would you like to continue?
          </p>
        </div>

        {/* =================================================
            OPTIONS
        ================================================= */}

        <div style={styles.options}>
          {/* =================================================
              NEW ADMIN
          ================================================= */}

          <button
            type="button"
            onClick={onNewAdmin}
            style={styles.option}
            onMouseEnter={(event) => {
              event.currentTarget.style.borderColor =
                "rgba(37, 99, 235, 0.75)";

              event.currentTarget.style.background =
                "rgba(15, 35, 75, 0.9)";

              event.currentTarget.style.transform =
                "translateY(-2px)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.borderColor =
                "rgba(51, 65, 85, 0.65)";

              event.currentTarget.style.background =
                "rgba(15, 23, 42, 0.72)";

              event.currentTarget.style.transform =
                "translateY(0)";
            }}
          >
            <div style={styles.optionIcon}>
              ✨
            </div>

            <div style={styles.optionContent}>
              <h2 style={styles.optionTitle}>
                New Admin
              </h2>

              <p style={styles.optionText}>
                Create a new fleet administrator
                account and configure your
                DriveGuard organization.
              </p>
            </div>

            <span style={styles.arrow}>
              →
            </span>
          </button>

          {/* =================================================
              EXISTING ADMIN
          ================================================= */}

          <button
            type="button"
            onClick={onExistingAdmin}
            style={styles.option}
            onMouseEnter={(event) => {
              event.currentTarget.style.borderColor =
                "rgba(37, 99, 235, 0.75)";

              event.currentTarget.style.background =
                "rgba(15, 35, 75, 0.9)";

              event.currentTarget.style.transform =
                "translateY(-2px)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.borderColor =
                "rgba(51, 65, 85, 0.65)";

              event.currentTarget.style.background =
                "rgba(15, 23, 42, 0.72)";

              event.currentTarget.style.transform =
                "translateY(0)";
            }}
          >
            <div style={styles.optionIcon}>
              🔐
            </div>

            <div style={styles.optionContent}>
              <h2 style={styles.optionTitle}>
                Already Registered
              </h2>

              <p style={styles.optionText}>
                Login with your existing admin
                email and password.
              </p>
            </div>

            <span style={styles.arrow}>
              →
            </span>
          </button>
        </div>

        {/* =================================================
            SYSTEM STATUS
        ================================================= */}

        <div style={styles.status}>
          <span style={styles.statusDot} />

          <div>
            <strong style={styles.statusTitle}>
              System Online
            </strong>

            <span style={styles.statusText}>
              AI safety services active
            </span>
          </div>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div style={styles.footer}>
          DriveGuard AI • Fleet Safety System
        </div>
      </div>
    </div>
  );
};

// =========================================================
// STYLES
// =========================================================

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    background:
      "radial-gradient(circle at top right, rgba(37, 99, 235, 0.18), transparent 35%), radial-gradient(circle at bottom left, rgba(14, 165, 233, 0.10), transparent 35%), #050914",
    padding: "24px",
    boxSizing: "border-box",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  backgroundGlowTop: {
    position: "absolute",
    width: "420px",
    height: "420px",
    top: "-220px",
    right: "-180px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(37, 99, 235, 0.16), transparent 70%)",
    pointerEvents: "none",
  },

  backgroundGlowBottom: {
    position: "absolute",
    width: "380px",
    height: "380px",
    bottom: "-220px",
    left: "-180px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(14, 165, 233, 0.12), transparent 70%)",
    pointerEvents: "none",
  },

  card: {
    width: "100%",
    maxWidth: "650px",
    position: "relative",
    zIndex: 1,
    boxSizing: "border-box",
    padding: "38px",
    borderRadius: "22px",
    border: "1px solid rgba(37, 99, 235, 0.35)",
    background:
      "linear-gradient(145deg, rgba(15, 23, 42, 0.97), rgba(7, 14, 30, 0.97))",
    boxShadow:
      "0 30px 80px rgba(0, 0, 0, 0.55), 0 0 50px rgba(37, 99, 235, 0.08)",
  },

  backButton: {
    border: "none",
    background: "transparent",
    color: "#64748b",
    cursor: "pointer",
    fontSize: "14px",
    padding: 0,
    transition: "color 0.2s ease",
  },

  header: {
    textAlign: "center",
    marginTop: "8px",
  },

  logoBox: {
    width: "72px",
    height: "72px",
    margin: "20px auto 18px",
    borderRadius: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(145deg, #17366f, #0f244c)",
    border: "1px solid rgba(59, 130, 246, 0.35)",
    boxShadow:
      "0 12px 35px rgba(37, 99, 235, 0.22)",
  },

  logoText: {
    color: "#60a5fa",
    fontSize: "24px",
    fontWeight: 800,
    letterSpacing: "1px",
  },

  eyebrow: {
    color: "#38bdf8",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "2px",
    marginBottom: "8px",
  },

  title: {
    margin: 0,
    color: "#f8fafc",
    fontSize: "32px",
    fontWeight: 750,
    letterSpacing: "-0.5px",
  },

  subtitle: {
    textAlign: "center",
    color: "#94a3b8",
    margin: "9px 0 32px",
    fontSize: "14px",
  },

  options: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },

  option: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: "17px",
    textAlign: "left",
    padding: "19px",
    borderRadius: "16px",
    border: "1px solid rgba(51, 65, 85, 0.65)",
    background: "rgba(15, 23, 42, 0.72)",
    color: "#f8fafc",
    cursor: "pointer",
    transition:
      "border-color 0.2s ease, background 0.2s ease, transform 0.2s ease",
    boxSizing: "border-box",
  },

  optionIcon: {
    width: "50px",
    height: "50px",
    minWidth: "50px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(145deg, rgba(30, 64, 175, 0.45), rgba(15, 42, 85, 0.75))",
    border: "1px solid rgba(59, 130, 246, 0.22)",
    fontSize: "23px",
  },

  optionContent: {
    flex: 1,
    minWidth: 0,
  },

  optionTitle: {
    margin: "0 0 5px",
    color: "#f1f5f9",
    fontSize: "17px",
    fontWeight: 700,
  },

  optionText: {
    margin: 0,
    color: "#94a3b8",
    fontSize: "13px",
    lineHeight: 1.5,
  },

  arrow: {
    marginLeft: "auto",
    color: "#38bdf8",
    fontSize: "23px",
    fontWeight: 600,
  },

  status: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "26px",
    padding: "13px 15px",
    borderRadius: "12px",
    border:
      "1px solid rgba(34, 197, 94, 0.16)",
    background:
      "rgba(34, 197, 94, 0.05)",
  },

  statusDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#22c55e",
    boxShadow:
      "0 0 10px rgba(34, 197, 94, 0.7)",
  },

  statusTitle: {
    display: "block",
    color: "#e2e8f0",
    fontSize: "12px",
    fontWeight: 700,
  },

  statusText: {
    display: "block",
    marginTop: "2px",
    color: "#64748b",
    fontSize: "11px",
  },

  footer: {
    marginTop: "18px",
    textAlign: "center",
    color: "#475569",
    fontSize: "11px",
  },
};

export default AdminEntry;