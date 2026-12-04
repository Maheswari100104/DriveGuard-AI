import {
  useState,
  type ReactNode,
} from "react";

interface AdminRegisterProps {
  onRegistered: () => void;
  onBack: () => void;
}

interface AdminRegisterResponse {
  id: number;
  email: string;
  message: string;
}

function AdminRegister({
  onRegistered,
  onBack,
}: AdminRegisterProps) {
  // =====================================================
  // STATE
  // =====================================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =====================================================
  // PASSWORD REQUIREMENTS
  // =====================================================

  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  const passwordIsValid =
    passwordRules.length &&
    passwordRules.uppercase &&
    passwordRules.lowercase &&
    passwordRules.number &&
    passwordRules.special &&
    passwordsMatch;

  // =====================================================
  // REGISTER
  // =====================================================

  const handleSubmit = async (
  event: React.SyntheticEvent<HTMLFormElement>
) => {
    event.preventDefault();

    setError("");

    // ---------------------------------------------------
    // EMAIL VALIDATION
    // ---------------------------------------------------

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    // ---------------------------------------------------
    // PASSWORD VALIDATION
    // ---------------------------------------------------

    if (!password) {
      setError("Please enter a password.");
      return;
    }

    if (!passwordRules.length) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (!passwordRules.uppercase) {
      setError(
        "Password must contain at least one uppercase letter."
      );
      return;
    }

    if (!passwordRules.lowercase) {
      setError(
        "Password must contain at least one lowercase letter."
      );
      return;
    }

    if (!passwordRules.number) {
      setError(
        "Password must contain at least one number."
      );
      return;
    }

    if (!passwordRules.special) {
      setError(
        "Password must contain at least one special character."
      );
      return;
    }

    // ---------------------------------------------------
    // CONFIRM PASSWORD
    // ---------------------------------------------------

    if (!confirmPassword) {
      setError("Please confirm your password.");
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    // ---------------------------------------------------
    // START LOADING
    // ---------------------------------------------------

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/admin/register",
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
        }
      );

      const data =
        (await response.json()) as
          | AdminRegisterResponse
          | {
              detail?:
                | string
                | Array<{
                    msg?: string;
                  }>;
            };

      // -------------------------------------------------
      // BACKEND ERROR
      // -------------------------------------------------

      if (!response.ok) {
        const detail =
          "detail" in data
            ? data.detail
            : undefined;

        const message = Array.isArray(detail)
          ? detail
              .map(
                (
                  validationError: {
                    msg?: string;
                  }
                ) =>
                  validationError.msg ||
                  "Invalid input."
              )
              .join(", ")
          : detail ||
            "Admin registration failed.";

        setError(message);
        return;
      }

      // -------------------------------------------------
      // SUCCESS
      // -------------------------------------------------

      const adminData =
        data as AdminRegisterResponse;

      // -------------------------------------------------
      // SAVE ACCOUNT INFORMATION
      // -------------------------------------------------

      localStorage.setItem(
        "driveguard_admin_user_id",
        String(adminData.id)
      );

      localStorage.setItem(
        "driveguard_admin_email",
        adminData.email
      );

      localStorage.setItem(
        "driveguard_admin_login_email",
        adminData.email
      );

      // -------------------------------------------------
      // NEW ADMIN
      // Account created.
      // Profile is NOT created yet.
      // -------------------------------------------------

      localStorage.setItem(
        "driveguard_admin_logged_in",
        "true"
      );

      localStorage.setItem(
        "driveguard_admin_profile_complete",
        "false"
      );

      localStorage.setItem(
        "driveguard_admin_identity_ready",
        "false"
      );

      localStorage.setItem(
        "driveguard_admin_authentication_status",
        "verified"
      );

      // -------------------------------------------------
      // REMOVE OLD PROFILE DATA
      // -------------------------------------------------

      localStorage.removeItem(
        "driveguard_admin_profile"
      );

      localStorage.removeItem(
        "driveguard_admin_name"
      );

      localStorage.removeItem(
        "driveguard_admin_phone"
      );

      localStorage.removeItem(
        "driveguard_admin_company"
      );

      localStorage.removeItem(
        "driveguard_admin_address"
      );

      // -------------------------------------------------
      // GO TO ADMIN DETAILS
      // -------------------------------------------------

      onRegistered();
    } catch (err) {
      console.error(
        "Admin registration error:",
        err
      );

      setError(
        "Unable to connect to the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // PASSWORD REQUIREMENT COMPONENT
  // =====================================================

  const Rule = ({
    valid,
    children,
  }: {
    valid: boolean;
    children: ReactNode;
  }) => {
    return (
      <div
        className={
          valid
            ? "password-rule valid"
            : "password-rule"
        }
      >
        <span className="rule-icon">
          {valid ? "✓" : "○"}
        </span>

        <span>{children}</span>
      </div>
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="admin-register-page">
      {/* Background glow */}
      <div className="background-glow-top" />
      <div className="background-glow-bottom" />

      <div className="admin-register-card">

        {/* =================================================
            BACK
        ================================================= */}

        <button
          type="button"
          className="admin-register-back"
          onClick={onBack}
          disabled={loading}
        >
          ← Back
        </button>

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="admin-register-header">

          <div className="admin-register-logo">
            <span>DG</span>
          </div>

          <div className="admin-register-eyebrow">
            FLEET ADMINISTRATION
          </div>

          <h1>Create Admin Account</h1>

          <p>
            Create your DriveGuard AI administrator
            account to manage your fleet.
          </p>

        </div>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div className="admin-register-error">
            <span className="error-icon">
              !
            </span>

            <span>{error}</span>
          </div>
        )}

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="admin-register-form"
        >

          {/* =================================================
              EMAIL
          ================================================= */}

          <div className="form-group">

            <label htmlFor="email">
              Email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="Enter your email"
              disabled={loading}
              autoComplete="email"
            />

          </div>

          {/* =================================================
              PASSWORD
          ================================================= */}

          <div className="form-group">

            <label htmlFor="password">
              Password
            </label>

            <div className="password-input-wrapper">

              <input
                id="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                placeholder="Create a strong password"
                disabled={loading}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                tabIndex={-1}
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? "◉" : "◉"}
              </button>

            </div>

            {/* =================================================
                PASSWORD REQUIREMENTS
            ================================================= */}

            <div className="password-requirements">

              <div className="requirements-column">

                <Rule
                  valid={passwordRules.length}
                >
                  At least 8 characters
                </Rule>

                <Rule
                  valid={
                    passwordRules.lowercase
                  }
                >
                  At least one lowercase letter
                </Rule>

                <Rule
                  valid={
                    passwordRules.special
                  }
                >
                  At least one special character
                </Rule>

              </div>

              <div className="requirements-column">

                <Rule
                  valid={
                    passwordRules.uppercase
                  }
                >
                  At least one uppercase letter
                </Rule>

                <Rule
                  valid={
                    passwordRules.number
                  }
                >
                  At least one number
                </Rule>

              </div>

            </div>

          </div>

          {/* =================================================
              CONFIRM PASSWORD
          ================================================= */}

          <div className="form-group">

            <label htmlFor="confirmPassword">
              Confirm password
            </label>

            <div className="password-input-wrapper">

              <input
                id="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(
                    event.target.value
                  )
                }
                placeholder="Re-enter your password"
                disabled={loading}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
                tabIndex={-1}
                aria-label={
                  showConfirmPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showConfirmPassword
                  ? "◉"
                  : "◉"}
              </button>

            </div>

            {/* PASSWORD MATCH */}

            {confirmPassword.length > 0 && (
              <div
                className={
                  passwordsMatch
                    ? "password-match valid"
                    : "password-match"
                }
              >
                <span>
                  {passwordsMatch
                    ? "✓"
                    : "○"}
                </span>

                <span>
                  Passwords match
                </span>
              </div>
            )}

          </div>

          {/* =================================================
              CREATE ACCOUNT
          ================================================= */}

          <button
            type="submit"
            className="admin-register-button"
            disabled={
              loading ||
              !passwordIsValid ||
              !email.includes("@")
            }
          >
            {loading
              ? "Creating Account..."
              : "Create Admin Account"}
          </button>

          {/* =================================================
              SIGN IN
          ================================================= */}

          <button
            type="button"
            className="admin-login-button"
            onClick={onBack}
            disabled={loading}
          >
            Already have an account?{" "}
            <span>Sign In</span>
          </button>

        </form>

        {/* =================================================
            SYSTEM STATUS
        ================================================= */}

        <div className="system-status">

          <span className="status-dot" />

          <div>
            <strong>
              System Online
            </strong>

            <span>
              AI safety services active
            </span>
          </div>

        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="admin-register-footer">
          DriveGuard AI • Fleet Safety System
        </div>

      </div>

      {/* =====================================================
          STYLES
      ===================================================== */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        .admin-register-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 24px;
          background:
            radial-gradient(
              circle at top right,
              rgba(37, 99, 235, 0.18),
              transparent 35%
            ),
            radial-gradient(
              circle at bottom left,
              rgba(14, 165, 233, 0.10),
              transparent 35%
            ),
            #050914;
          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
          color: #f8fafc;
        }

        .background-glow-top {
          position: absolute;
          width: 420px;
          height: 420px;
          top: -220px;
          right: -180px;
          border-radius: 50%;
          background:
            radial-gradient(
              circle,
              rgba(37, 99, 235, 0.16),
              transparent 70%
            );
          pointer-events: none;
        }

        .background-glow-bottom {
          position: absolute;
          width: 380px;
          height: 380px;
          bottom: -220px;
          left: -180px;
          border-radius: 50%;
          background:
            radial-gradient(
              circle,
              rgba(14, 165, 233, 0.12),
              transparent 70%
            );
          pointer-events: none;
        }

        .admin-register-card {
          width: 100%;
          max-width: 650px;
          position: relative;
          z-index: 1;
          padding: 38px;
          border-radius: 22px;
          border:
            1px solid rgba(37, 99, 235, 0.35);
          background:
            linear-gradient(
              145deg,
              rgba(15, 23, 42, 0.97),
              rgba(7, 14, 30, 0.97)
            );
          box-shadow:
            0 30px 80px rgba(0, 0, 0, 0.55),
            0 0 50px rgba(37, 99, 235, 0.08);
        }

        .admin-register-back {
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          font-size: 14px;
          padding: 0;
          transition: color 0.2s ease;
        }

        .admin-register-back:hover {
          color: #38bdf8;
        }

        .admin-register-back:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .admin-register-header {
          text-align: center;
          margin-top: 8px;
          margin-bottom: 30px;
        }

        .admin-register-logo {
          width: 72px;
          height: 72px;
          margin: 20px auto 18px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          background:
            linear-gradient(
              145deg,
              #17366f,
              #0f244c
            );
          border:
            1px solid rgba(59, 130, 246, 0.35);
          box-shadow:
            0 12px 35px rgba(37, 99, 235, 0.22);
        }

        .admin-register-logo span {
          color: #60a5fa;
          font-size: 24px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .admin-register-eyebrow {
          color: #38bdf8;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          margin-bottom: 8px;
        }

        .admin-register-header h1 {
          margin: 0;
          color: #f8fafc;
          font-size: 30px;
          font-weight: 750;
          letter-spacing: -0.5px;
        }

        .admin-register-header p {
          max-width: 470px;
          margin: 10px auto 0;
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.5;
        }

        .admin-register-error {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          padding: 12px 14px;
          border-radius: 12px;
          border:
            1px solid rgba(248, 113, 113, 0.30);
          background:
            rgba(127, 29, 29, 0.18);
          color: #fca5a5;
          font-size: 13px;
          line-height: 1.4;
        }

        .error-icon {
          width: 22px;
          height: 22px;
          min-width: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(239, 68, 68, 0.18);
          color: #f87171;
          font-weight: 800;
        }

        .admin-register-form {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group label {
          color: #e2e8f0;
          font-size: 13px;
          font-weight: 600;
        }

        .form-group input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          border:
            1px solid rgba(51, 65, 85, 0.9);
          border-radius: 10px;
          outline: none;
          background: rgba(15, 23, 42, 0.85);
          color: #f8fafc;
          font-size: 13px;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .form-group input::placeholder {
          color: #64748b;
        }

        .form-group input:focus {
          border-color: #38bdf8;
          background: rgba(15, 28, 50, 0.95);
          box-shadow:
            0 0 0 3px rgba(56, 189, 248, 0.10);
        }

        .form-group input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .password-input-wrapper {
          position: relative;
          width: 100%;
        }

        .password-input-wrapper input {
          padding-right: 48px;
        }

        .eye-button {
          position: absolute;
          right: 9px;
          top: 50%;
          transform: translateY(-50%);
          width: 32px;
          height: 32px;
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
        }

        .eye-button:hover {
          color: #38bdf8;
        }

        .password-requirements {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 22px;
          margin-top: 2px;
        }

        .requirements-column {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .password-rule {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #64748b;
          font-size: 10px;
          line-height: 1.4;
          white-space: nowrap;
          transition: color 0.2s ease;
        }

        .password-rule.valid {
          color: #38d9c7;
          font-weight: 700;
        }

        .rule-icon {
          width: 14px;
          min-width: 14px;
          text-align: center;
          font-size: 11px;
          font-weight: 700;
        }

        .password-match {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 3px;
          color: #64748b;
          font-size: 10px;
        }

        .password-match.valid {
          color: #38d9c7;
          font-weight: 700;
        }

        .admin-register-button {
          width: 100%;
          height: 47px;
          margin-top: 2px;
          border: none;
          border-radius: 11px;
          background:
            linear-gradient(
              90deg,
              #2563eb,
              #0ea5e9
            );
          color: white;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition:
            transform 0.2s ease,
            opacity 0.2s ease,
            box-shadow 0.2s ease;
          box-shadow:
            0 10px 25px rgba(37, 99, 235, 0.18);
        }

        .admin-register-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow:
            0 14px 30px rgba(37, 99, 235, 0.25);
        }

        .admin-register-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          box-shadow: none;
        }

        .admin-login-button {
          width: 100%;
          height: 43px;
          border:
            1px solid rgba(51, 65, 85, 0.9);
          border-radius: 10px;
          background: transparent;
          color: #94a3b8;
          font-size: 12px;
          cursor: pointer;
          transition:
            background 0.2s ease,
            color 0.2s ease,
            border-color 0.2s ease;
        }

        .admin-login-button span {
          color: #38bdf8;
          font-weight: 700;
        }

        .admin-login-button:hover:not(:disabled) {
          background:
            rgba(30, 64, 175, 0.12);
          border-color:
            rgba(56, 189, 248, 0.35);
          color: #e2e8f0;
        }

        .admin-login-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .system-status {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 25px;
          padding: 13px 15px;
          border-radius: 12px;
          border:
            1px solid rgba(34, 197, 94, 0.16);
          background:
            rgba(34, 197, 94, 0.05);
        }

        .status-dot {
          width: 8px;
          height: 8px;
          min-width: 8px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow:
            0 0 10px rgba(34, 197, 94, 0.7);
        }

        .system-status strong {
          display: block;
          color: #e2e8f0;
          font-size: 12px;
        }

        .system-status span:not(.status-dot) {
          display: block;
          margin-top: 2px;
          color: #64748b;
          font-size: 11px;
        }

        .admin-register-footer {
          margin-top: 18px;
          padding-top: 17px;
          border-top:
            1px solid rgba(51, 65, 85, 0.35);
          text-align: center;
          color: #475569;
          font-size: 11px;
        }

        @media (max-width: 600px) {
          .admin-register-page {
            padding: 20px 14px;
          }

          .admin-register-card {
            padding: 28px 21px;
            border-radius: 18px;
          }

          .admin-register-header h1 {
            font-size: 26px;
          }

          .password-requirements {
            grid-template-columns: 1fr;
          }

          .admin-register-logo {
            width: 64px;
            height: 64px;
          }
        }

      `}</style>
    </div>
  );
}

export default AdminRegister;