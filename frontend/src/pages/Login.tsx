import { useState } from "react";

interface LoginProps {
  onLogin: () => void;
  onRegister: () => void;
  onForgotPassword: () => void;
}

/* =========================================================
   ICONS
========================================================= */

function EyeIcon({ hidden }: { hidden: boolean }) {
  if (hidden) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M3 3L21 21"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <path
          d="M10.6 10.7C10.2 11.1 10 11.5 10 12C10 13.1 10.9 14 12 14C12.5 14 12.9 13.8 13.3 13.4"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <path
          d="M9.9 5.2C10.6 5 11.3 4.9 12 4.9C17.2 4.9 20.7 8.6 22 12C21.5 13.4 20.5 15 19.2 16.3"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <path
          d="M6.1 6.2C4.5 7.5 3.4 9.4 2 12C3.3 15.4 6.8 19.1 12 19.1C13.7 19.1 15.2 18.7 16.5 18"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M2.5 12C3.8 8.5 7.3 5 12 5C16.7 5 20.2 8.5 21.5 12C20.2 15.5 16.7 19 12 19C7.3 19 3.8 15.5 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      <circle
        cx="12"
        cy="12"
        r="3"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="M3.5 7L12 13L20.5 7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="10"
        width="16"
        height="10"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="M8 10V7.5C8 5.3 9.8 3.5 12 3.5C14.2 3.5 16 5.3 16 7.5V10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      <circle
        cx="12"
        cy="15"
        r="1"
        fill="currentColor"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M12 3L19 6V11.5C19 16.1 16.2 19.2 12 21C7.8 19.2 5 16.1 5 11.5V6L12 3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="M8.5 12L10.8 14.3L15.7 9.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* =========================================================
   LOGIN COMPONENT
========================================================= */

function Login({
  onLogin,
  onRegister,
  onForgotPassword,
}: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* =======================================================
     LOGIN HANDLER
  ======================================================= */

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: trimmedEmail,
            password,
          }),
        }
      );

      let data: any = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.message ||
            "Login failed. Please check your email and password."
        );
      }

      /* ---------------------------------------------------
         Store Driver session
      --------------------------------------------------- */

      localStorage.setItem(
        "driveguard_logged_in",
        "true"
      );

      if (data.id !== undefined && data.id !== null) {
        localStorage.setItem(
          "driveguard_user_id",
          String(data.id)
        );
      }

      if (data.email) {
        localStorage.setItem(
          "driveguard_user_email",
          data.email
        );
      } else {
        localStorage.setItem(
          "driveguard_user_email",
          trimmedEmail
        );
      }

      localStorage.setItem(
        "driveguard_user_name",
        data.full_name ||
          data.fullName ||
          ""
      );

      /* ---------------------------------------------------
         Store token if backend returns one
      --------------------------------------------------- */

      if (data.access_token) {
        localStorage.setItem(
          "driveguard_access_token",
          data.access_token
        );
      }

      if (data.token) {
        localStorage.setItem(
          "driveguard_access_token",
          data.token
        );
      }

      /* ---------------------------------------------------
         Continue to Driver flow
      --------------------------------------------------- */

      onLogin();
    } catch (error) {
      console.error(
        "DriveGuard driver login error:",
        error
      );

      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError(
          "Unable to connect to the DriveGuard server."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     UI
  ======================================================= */

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        .driveguard-login-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 28px;

          background:
            radial-gradient(
              circle at 15% 15%,
              rgba(37, 99, 235, 0.16),
              transparent 30%
            ),
            radial-gradient(
              circle at 85% 80%,
              rgba(14, 165, 233, 0.10),
              transparent 32%
            ),
            #060a12;

          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;

          color: #f8fafc;
        }

        .driveguard-login-wrapper {
          width: 100%;
          max-width: 1080px;

          display: grid;
          grid-template-columns: 1fr 430px;

          gap: 70px;
          align-items: center;
        }

        /* =================================================
           LEFT INFORMATION PANEL
        ================================================= */

        .driveguard-login-intro {
          padding: 20px 0;
        }

        .driveguard-brand {
          display: inline-flex;
          align-items: center;
          gap: 12px;

          margin-bottom: 28px;
        }

        .driveguard-brand-icon {
          width: 48px;
          height: 48px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 14px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          font-size: 24px;

          box-shadow:
            0 10px 30px rgba(37, 99, 235, 0.25);
        }

        .driveguard-brand-text {
          display: flex;
          flex-direction: column;
        }

        .driveguard-brand-name {
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.3px;
        }

        .driveguard-brand-role {
          margin-top: 2px;

          color: #64748b;

          font-size: 11px;
          font-weight: 600;

          letter-spacing: 0.8px;
          text-transform: uppercase;
        }

        .driveguard-login-intro h2 {
          margin: 0;

          max-width: 570px;

          font-size: clamp(36px, 5vw, 58px);
          line-height: 1.05;

          letter-spacing: -2px;
          font-weight: 800;
        }

        .driveguard-login-intro h2 span {
          background:
            linear-gradient(
              135deg,
              #60a5fa,
              #22d3ee
            );

          -webkit-background-clip: text;
          background-clip: text;

          color: transparent;
        }

        .driveguard-login-intro-description {
          max-width: 520px;

          margin: 22px 0 0;

          color: #94a3b8;

          font-size: 16px;
          line-height: 1.7;
        }

        /* =================================================
           SAFETY FEATURES
        ================================================= */

        .driveguard-feature-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));

          gap: 12px;

          max-width: 520px;

          margin-top: 34px;
        }

        .driveguard-feature {
          display: flex;
          align-items: center;
          gap: 11px;

          padding: 13px 14px;

          border: 1px solid rgba(148, 163, 184, 0.10);
          border-radius: 12px;

          background: rgba(15, 23, 42, 0.55);

          color: #cbd5e1;

          font-size: 13px;
          font-weight: 600;
        }

        .driveguard-feature-icon {
          width: 32px;
          height: 32px;

          flex-shrink: 0;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 9px;

          background: rgba(37, 99, 235, 0.12);

          color: #60a5fa;
        }

        /* =================================================
           LOGIN CARD
        ================================================= */

        .driveguard-login-card {
          width: 100%;

          padding: 36px;

          border: 1px solid rgba(148, 163, 184, 0.15);
          border-radius: 22px;

          background:
            linear-gradient(
              180deg,
              rgba(15, 23, 42, 0.98),
              rgba(10, 16, 28, 0.98)
            );

          box-shadow:
            0 30px 80px rgba(0, 0, 0, 0.45),
            0 0 40px rgba(37, 99, 235, 0.07);
        }

        .driveguard-login-header {
          margin-bottom: 28px;
        }

        .driveguard-login-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;

          margin-bottom: 15px;

          padding: 6px 10px;

          border: 1px solid rgba(96, 165, 250, 0.18);
          border-radius: 999px;

          background: rgba(37, 99, 235, 0.08);

          color: #93c5fd;

          font-size: 11px;
          font-weight: 700;

          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .driveguard-status-dot {
          width: 6px;
          height: 6px;

          border-radius: 50%;

          background: #22c55e;

          box-shadow:
            0 0 10px rgba(34, 197, 94, 0.7);
        }

        .driveguard-login-header h1 {
          margin: 0;

          color: #f8fafc;

          font-size: 28px;
          line-height: 1.2;
          font-weight: 800;

          letter-spacing: -0.7px;
        }

        .driveguard-login-header p {
          margin: 9px 0 0;

          color: #64748b;

          font-size: 13px;
          line-height: 1.5;
        }

        /* =================================================
           FORM
        ================================================= */

        .driveguard-login-form {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .driveguard-form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .driveguard-form-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .driveguard-form-group label {
          color: #cbd5e1;

          font-size: 13px;
          font-weight: 700;
        }

        .driveguard-input-wrapper {
          position: relative;
        }

        .driveguard-input-icon {
          position: absolute;

          left: 14px;
          top: 50%;

          transform: translateY(-50%);

          display: flex;
          align-items: center;

          color: #475569;

          pointer-events: none;
        }

        .driveguard-form-group input {
          width: 100%;
          height: 50px;

          padding: 0 14px 0 44px;

          border: 1px solid #293548;
          border-radius: 11px;

          outline: none;

          background: #0b1321;
          color: #f8fafc;

          font-family: inherit;
          font-size: 14px;

          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            box-shadow 0.2s ease;
        }

        .driveguard-form-group input::placeholder {
          color: #475569;
        }

        .driveguard-form-group input:hover:not(:disabled) {
          border-color: #3a4a61;
        }

        .driveguard-form-group input:focus {
          border-color: #3b82f6;

          background: #0d1728;

          box-shadow:
            0 0 0 3px rgba(59, 130, 246, 0.12);
        }

        .driveguard-form-group input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* =================================================
           PASSWORD
        ================================================= */

        .driveguard-password-wrapper {
          position: relative;
        }

        .driveguard-password-wrapper input {
          padding-right: 50px;
        }

        .driveguard-password-toggle {
          position: absolute;

          top: 50%;
          right: 7px;

          width: 38px;
          height: 38px;

          transform: translateY(-50%);

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 0;

          border: none;
          border-radius: 8px;

          background: transparent;

          color: #64748b;

          cursor: pointer;

          transition:
            color 0.2s ease,
            background 0.2s ease;
        }

        .driveguard-password-toggle:hover:not(:disabled) {
          color: #93c5fd;

          background:
            rgba(59, 130, 246, 0.08);
        }

        .driveguard-password-toggle:focus-visible {
          outline: 2px solid #3b82f6;
          outline-offset: 2px;
        }

        .driveguard-password-toggle:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* =================================================
           FORGOT PASSWORD
        ================================================= */

        .driveguard-forgot {
          align-self: flex-end;

          margin-top: -2px;

          padding: 0;

          border: none;

          background: transparent;

          color: #60a5fa;

          font-family: inherit;
          font-size: 12px;
          font-weight: 700;

          cursor: pointer;
        }

        .driveguard-forgot:hover {
          color: #93c5fd;
          text-decoration: underline;
        }

        /* =================================================
           ERROR
        ================================================= */

        .driveguard-login-error {
          display: flex;
          align-items: flex-start;
          gap: 9px;

          padding: 12px 13px;

          border: 1px solid rgba(239, 68, 68, 0.25);
          border-radius: 10px;

          background: rgba(127, 29, 29, 0.18);

          color: #fca5a5;

          font-size: 13px;
          line-height: 1.45;
        }

        .driveguard-error-icon {
          flex-shrink: 0;

          font-size: 15px;
        }

        /* =================================================
           SIGN IN BUTTON
        ================================================= */

        .driveguard-login-button {
          width: 100%;
          height: 50px;

          margin-top: 3px;

          border: none;
          border-radius: 11px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: #ffffff;

          font-family: inherit;
          font-size: 14px;
          font-weight: 800;

          cursor: pointer;

          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            opacity 0.2s ease;
        }

        .driveguard-login-button:hover:not(:disabled) {
          transform: translateY(-1px);

          box-shadow:
            0 12px 28px rgba(37, 99, 235, 0.28);
        }

        .driveguard-login-button:active:not(:disabled) {
          transform: translateY(0);
        }

        .driveguard-login-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* =================================================
           DIVIDER
        ================================================= */

        .driveguard-divider {
          display: flex;
          align-items: center;

          gap: 12px;

          margin: 24px 0 18px;
        }

        .driveguard-divider::before,
        .driveguard-divider::after {
          content: "";

          flex: 1;

          height: 1px;

          background: #202c3e;
        }

        .driveguard-divider span {
          color: #475569;

          font-size: 10px;
          font-weight: 700;

          text-transform: uppercase;

          letter-spacing: 0.8px;
        }

        /* =================================================
           REGISTER
        ================================================= */

        .driveguard-register-button {
          width: 100%;
          height: 48px;

          border: 1px solid #293548;
          border-radius: 11px;

          background: #0b1321;

          color: #cbd5e1;

          font-family: inherit;
          font-size: 13px;
          font-weight: 700;

          cursor: pointer;

          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            color 0.2s ease;
        }

        .driveguard-register-button:hover {
          border-color: #3b82f6;

          background: #0e1829;

          color: #e2e8f0;
        }

        /* =================================================
           SECURITY NOTE
        ================================================= */

        .driveguard-security-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;

          margin-top: 20px;

          color: #475569;

          font-size: 10px;
          font-weight: 600;
        }

        .driveguard-security-note svg {
          color: #22c55e;
        }

        /* =================================================
           FOOTER
        ================================================= */

        .driveguard-login-footer {
          margin-top: 22px;
          padding-top: 18px;

          border-top:
            1px solid rgba(148, 163, 184, 0.08);

          text-align: center;
        }

        .driveguard-login-footer span {
          color: #334155;

          font-size: 10px;
        }

        /* =================================================
           RESPONSIVE
        ================================================= */

        @media (max-width: 900px) {
          .driveguard-login-wrapper {
            max-width: 500px;

            grid-template-columns: 1fr;

            gap: 25px;
          }

          .driveguard-login-intro {
            text-align: center;
          }

          .driveguard-brand {
            justify-content: center;
          }

          .driveguard-login-intro h2 {
            margin: 0 auto;
          }

          .driveguard-login-intro-description {
            margin-left: auto;
            margin-right: auto;
          }

          .driveguard-feature-list {
            margin-left: auto;
            margin-right: auto;
          }
        }

        @media (max-width: 520px) {
          .driveguard-login-page {
            padding: 16px;
          }

          .driveguard-login-card {
            padding: 28px 22px;
            border-radius: 18px;
          }

          .driveguard-login-intro {
            padding: 5px 0;
          }

          .driveguard-login-intro h2 {
            font-size: 34px;
            letter-spacing: -1.3px;
          }

          .driveguard-login-intro-description {
            font-size: 14px;
          }

          .driveguard-feature-list {
            grid-template-columns: 1fr;
          }

          .driveguard-feature:nth-child(n + 3) {
            display: none;
          }
        }
      `}</style>

      <div className="driveguard-login-page">
        <div className="driveguard-login-wrapper">

          {/* =================================================
              LEFT SIDE
          ================================================= */}

          <section className="driveguard-login-intro">

            <div className="driveguard-brand">
              <div className="driveguard-brand-icon">
                🚗
              </div>

              <div className="driveguard-brand-text">
                <div className="driveguard-brand-name">
                  DriveGuard AI
                </div>

                <div className="driveguard-brand-role">
                  Driver Safety Platform
                </div>
              </div>
            </div>

            <h2>
              Drive safer.
              <br />
              <span>Stay protected.</span>
            </h2>

            <p className="driveguard-login-intro-description">
              Your intelligent driving companion that
              continuously monitors driver safety,
              detects drowsiness, and helps keep you
              connected when it matters most.
            </p>

            <div className="driveguard-feature-list">

              <div className="driveguard-feature">
                <div className="driveguard-feature-icon">
                  <ShieldIcon />
                </div>

                <span>
                  AI Safety Monitoring
                </span>
              </div>

              <div className="driveguard-feature">
                <div className="driveguard-feature-icon">
                  <span>📷</span>
                </div>

                <span>
                  Drowsiness Detection
                </span>
              </div>

              <div className="driveguard-feature">
                <div className="driveguard-feature-icon">
                  <span>📍</span>
                </div>

                <span>
                  Emergency Location
                </span>
              </div>

              <div className="driveguard-feature">
                <div className="driveguard-feature-icon">
                  <span>🚨</span>
                </div>

                <span>
                  Smart Alerts
                </span>
              </div>

            </div>
          </section>

          {/* =================================================
              LOGIN CARD
          ================================================= */}

          <main className="driveguard-login-card">

            <div className="driveguard-login-header">

              <div className="driveguard-login-badge">
                <span className="driveguard-status-dot" />
                Driver Portal
              </div>

              <h1>
                Welcome back
              </h1>

              <p>
                Sign in to access your Driver Dashboard
              </p>

            </div>

            <form
              className="driveguard-login-form"
              onSubmit={handleSubmit}
            >

              {/* EMAIL */}

              <div className="driveguard-form-group">

                <label htmlFor="driveguard-email">
                  Email Address
                </label>

                <div className="driveguard-input-wrapper">

                  <span className="driveguard-input-icon">
                    <MailIcon />
                  </span>

                  <input
                    id="driveguard-email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="Enter your email"
                    autoComplete="email"
                    disabled={loading}
                  />

                </div>

              </div>

              {/* PASSWORD */}

              <div className="driveguard-form-group">

                <div className="driveguard-form-label-row">

                  <label htmlFor="driveguard-password">
                    Password
                  </label>

                </div>

                <div className="driveguard-password-wrapper">

                  <span className="driveguard-input-icon">
                    <LockIcon />
                  </span>

                  <input
                    id="driveguard-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className="driveguard-password-toggle"
                    onClick={() =>
                      setShowPassword(
                        (current) => !current
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    title={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    disabled={loading}
                  >
                    <EyeIcon
                      hidden={!showPassword}
                    />
                  </button>

                </div>

                <button
                  type="button"
                  className="driveguard-forgot"
                  onClick={onForgotPassword}
                  disabled={loading}
                >
                  Forgot password?
                </button>

              </div>

              {/* ERROR */}

              {error && (
                <div
                  className="driveguard-login-error"
                  role="alert"
                >
                  <span className="driveguard-error-icon">
                    ⚠
                  </span>

                  <span>{error}</span>
                </div>
              )}

              {/* LOGIN */}

              <button
                type="submit"
                className="driveguard-login-button"
                disabled={loading}
              >
                {loading
                  ? "Signing in..."
                  : "Sign In to Driver Portal"}
              </button>

            </form>

            {/* DIVIDER */}

            <div className="driveguard-divider">
              <span>New Driver</span>
            </div>

            {/* REGISTER */}

            <button
              type="button"
              className="driveguard-register-button"
              onClick={onRegister}
              disabled={loading}
            >
              Create Driver Account
            </button>

            {/* SECURITY */}

            <div className="driveguard-security-note">
              <ShieldIcon />
              Your account is protected by DriveGuard AI
            </div>

            {/* FOOTER */}

            <div className="driveguard-login-footer">
              <span>
                DriveGuard AI • Intelligent Driver Safety
              </span>
            </div>

          </main>

        </div>
      </div>
    </>
  );
}

export default Login;