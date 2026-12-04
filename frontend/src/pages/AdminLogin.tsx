import {
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from "react";

interface AdminLoginProps {
  onLogin: () => void;
  onProfileRequired: () => void;
  onOrganizationRequired: () => void;
  onBack: () => void;
}

interface AdminLoginResponse {
  id: number;
  email: string;
  full_name: string;
  company_name?: string;
  phone: string;
  address: string;
  profile_complete: boolean;
  organization_complete?: boolean;
  authentication_status?: string;
  message?: string;
}

function AdminLogin({
  onLogin,
  onProfileRequired,
  onOrganizationRequired,
  onBack,
}: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // =========================================================
  // LOGIN
  // =========================================================

  const handleSubmit = async (
    event: SyntheticEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your admin email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        },
      );

      const data:
        | AdminLoginResponse
        | { detail?: string } = await response.json();

      if (!response.ok) {
        throw new Error(
          "detail" in data && data.detail
            ? data.detail
            : "Admin login failed.",
        );
      }

      const adminData = data as AdminLoginResponse;

      // =====================================================
      // STORE ADMIN ID
      // =====================================================

      localStorage.setItem(
        "driveguard_admin_user_id",
        String(adminData.id),
      );

      localStorage.setItem(
        "driveguard_admin_email",
        adminData.email,
      );

      localStorage.setItem(
        "driveguard_admin_login_email",
        adminData.email,
      );

      // =====================================================
      // STORE ADMIN PERSONAL DETAILS
      // =====================================================

      localStorage.setItem(
        "driveguard_admin_name",
        adminData.full_name || "Fleet Admin",
      );

      localStorage.setItem(
        "driveguard_admin_phone",
        adminData.phone || "",
      );

      localStorage.setItem(
        "driveguard_admin_address",
        adminData.address || "",
      );

      // Compatibility only.
      // Company name is no longer used as Admin Details.
      if (adminData.company_name) {
        localStorage.setItem(
          "driveguard_admin_company",
          adminData.company_name,
        );
      } else {
        localStorage.removeItem(
          "driveguard_admin_company",
        );
      }

      // =====================================================
      // STORE ADMIN PROFILE
      // =====================================================

      localStorage.setItem(
        "driveguard_admin_profile",
        JSON.stringify({
          email: adminData.email,
          fullName: adminData.full_name || "Fleet Admin",
          phone: adminData.phone || "",
          address: adminData.address || "",
        }),
      );

      // =====================================================
      // LOGIN STATUS
      // =====================================================

      localStorage.setItem(
        "driveguard_admin_logged_in",
        "true",
      );

      localStorage.setItem(
        "driveguard_admin_profile_complete",
        String(Boolean(adminData.profile_complete)),
      );

      localStorage.setItem(
        "driveguard_admin_identity_ready",
        "true",
      );

      localStorage.setItem(
        "driveguard_admin_authentication_status",
        "verified",
      );

      // =====================================================
      // ORGANIZATION STATUS
      // =====================================================

      const organizationComplete = Boolean(
        adminData.organization_complete,
      );

      localStorage.setItem(
        "driveguard_admin_organization_complete",
        String(organizationComplete),
      );

      // Never store the password.
      setPassword("");

      // =====================================================
      // NAVIGATION
      // =====================================================

      // 1. Admin personal details incomplete
      if (!adminData.profile_complete) {
        onProfileRequired();
        return;
      }

      // 2. Admin details complete,
      //    but transport organization not created
      if (!organizationComplete) {
        onOrganizationRequired();
        return;
      }

      // 3. Everything complete
      onLogin();
    } catch (loginError) {
      console.error(
        "DriveGuard Admin: login failed:",
        loginError,
      );

      if (loginError instanceof Error) {
        setError(loginError.message);
      } else {
        setError(
          "Unable to connect to the DriveGuard backend.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div style={styles.page}>
      <div style={styles.backgroundGlow} />

      <div style={styles.container}>
        {/* LOGO */}

        <div style={styles.logoArea}>
          <div style={styles.logo}>DG</div>

          <div>
            <div style={styles.brand}>DRIVEGUARD</div>

            <div style={styles.subtitle}>
              FLEET ADMINISTRATION
            </div>
          </div>
        </div>

        {/* LOGIN CARD */}

        <div style={styles.card}>
          <button
            type="button"
            onClick={onBack}
            style={styles.backButton}
            disabled={loading}
          >
            ← Back
          </button>

          <h1 style={styles.title}>
            Admin Login
          </h1>

          <p style={styles.description}>
            Sign in to access your fleet
            administration dashboard.
          </p>

          {/* ERROR */}

          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* EMAIL */}

            <label style={styles.label}>
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="admin@company.com"
              style={styles.input}
              autoComplete="email"
              disabled={loading}
            />

            {/* PASSWORD */}

            <label style={styles.label}>
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              style={styles.input}
              autoComplete="current-password"
              disabled={loading}
            />

            {/* LOGIN BUTTON */}

            <button
              type="submit"
              style={{
                ...styles.loginButton,
                opacity: loading ? 0.7 : 1,
              }}
              disabled={loading}
            >
              {loading
                ? "AUTHENTICATING..."
                : "LOGIN"}
            </button>
          </form>
        </div>

        {/* STATUS */}

        <div style={styles.status}>
          <span style={styles.statusDot} />
          SECURE ADMIN ACCESS
        </div>
      </div>
    </div>
  );
}

// =============================================================
// STYLES
// =============================================================

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at top, #16253f 0%, #080d16 42%, #05080d 100%)",
    color: "#ffffff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "30px 20px",
    boxSizing: "border-box",
    position: "relative",
  },

  backgroundGlow: {
    position: "fixed",
    width: "500px",
    height: "500px",
    borderRadius: "50%",
    background: "rgba(37, 132, 255, 0.08)",
    filter: "blur(100px)",
    top: "-220px",
    left: "50%",
    transform: "translateX(-50%)",
    pointerEvents: "none",
  },

  container: {
    width: "100%",
    maxWidth: "430px",
    position: "relative",
    zIndex: 1,
  },

  logoArea: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    marginBottom: "28px",
  },

  logo: {
    width: "48px",
    height: "48px",
    borderRadius: "12px",
    background:
      "linear-gradient(135deg, #198cff, #0c5fd7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    fontWeight: 900,
    letterSpacing: "1px",
    boxShadow:
      "0 10px 30px rgba(25, 140, 255, 0.28)",
  },

  brand: {
    fontSize: "16px",
    fontWeight: 800,
    letterSpacing: "2px",
  },

  subtitle: {
    color: "#71809a",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "2px",
    marginTop: "3px",
  },

  card: {
    background: "rgba(13, 20, 32, 0.94)",
    border:
      "1px solid rgba(255,255,255,0.08)",
    borderRadius: "18px",
    padding: "30px",
    boxShadow:
      "0 25px 80px rgba(0,0,0,0.42)",
    backdropFilter: "blur(18px)",
  },

  backButton: {
    border: "none",
    background: "transparent",
    color: "#8291a9",
    cursor: "pointer",
    padding: "0",
    fontSize: "13px",
    marginBottom: "18px",
  },

  title: {
    margin: "0",
    fontSize: "30px",
    fontWeight: 800,
    letterSpacing: "-0.5px",
  },

  description: {
    color: "#7f8da4",
    fontSize: "14px",
    marginTop: "8px",
    marginBottom: "26px",
    lineHeight: 1.5,
  },

  label: {
    display: "block",
    color: "#b6c0d0",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "7px",
    marginTop: "16px",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    border:
      "1px solid rgba(255,255,255,0.1)",
    borderRadius: "10px",
    background: "#0a111c",
    color: "#ffffff",
    padding: "13px 14px",
    fontSize: "14px",
    outline: "none",
  },

  loginButton: {
    width: "100%",
    border: "none",
    borderRadius: "10px",
    background:
      "linear-gradient(135deg, #198cff, #0d68dc)",
    color: "#ffffff",
    fontWeight: 800,
    fontSize: "13px",
    letterSpacing: "0.8px",
    padding: "14px",
    marginTop: "28px",
    cursor: "pointer",
    boxShadow:
      "0 12px 30px rgba(25, 140, 255, 0.2)",
  },

  error: {
    background:
      "rgba(239, 68, 68, 0.1)",
    border:
      "1px solid rgba(239, 68, 68, 0.3)",
    color: "#ff8d8d",
    borderRadius: "9px",
    padding: "11px 13px",
    fontSize: "13px",
    lineHeight: 1.4,
    marginBottom: "16px",
  },

  status: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "8px",
    color: "#607089",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1.5px",
    marginTop: "22px",
  },

  statusDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "#32d583",
    boxShadow:
      "0 0 10px rgba(50, 213, 131, 0.7)",
  },
};

export default AdminLogin;