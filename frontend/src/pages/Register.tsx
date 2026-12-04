import { useState } from "react";

interface RegisterProps {
  onRegistered: () => void;
  onBack: () => void;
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

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5 12.5L9.5 17L19 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* =========================================================
   STEPPER
========================================================= */

function Stepper({ currentStep }: { currentStep: number }) {
  const steps = [
    "Account",
    "Personal",
    "Transport",
    "Vehicle",
        "Licence",

  ];

  return (
    <div className="driveguard-stepper">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const completed = stepNumber < currentStep;
        const active = stepNumber === currentStep;

        return (
          <div
            className="driveguard-step-wrapper"
            key={step}
          >
            <div className="driveguard-step-item">
              <div
                className={`
                  driveguard-step-circle
                  ${active ? "active" : ""}
                  ${completed ? "completed" : ""}
                `}
              >
                {completed ? (
                  <CheckIcon />
                ) : (
                  stepNumber
                )}
              </div>

              <span
                className={`
                  driveguard-step-label
                  ${active ? "active" : ""}
                  ${completed ? "completed" : ""}
                `}
              >
                {step}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className={`
                  driveguard-step-line
                  ${completed ? "completed" : ""}
                `}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* =========================================================
   REGISTER
========================================================= */

function Register({
  onRegistered,
  onBack,
}: RegisterProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [currentStep, setCurrentStep] = useState(1);

  /* =======================================================
     PASSWORD VALIDATION
  ======================================================= */

  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const passwordValid =
    passwordRules.length &&
    passwordRules.uppercase &&
    passwordRules.lowercase &&
    passwordRules.number &&
    passwordRules.special;

  /* =======================================================
     PASSWORD RULE
  ======================================================= */

  const Rule = ({
    valid,
    children,
  }: {
    valid: boolean;
    children: React.ReactNode;
  }) => (
    <div
      className={
        valid
          ? "driveguard-rule valid"
          : "driveguard-rule"
      }
    >
      <span>
        {valid ? "✓" : "○"}
      </span>

      {children}
    </div>
  );

  /* =======================================================
     STEP 1 VALIDATION
  ======================================================= */

  const validateAccount = () => {
    setError("");

    if (!email.trim()) {
      setError(
        "Please enter your email address."
      );
      return false;
    }

    if (!passwordValid) {
      setError(
        "Please satisfy all password requirements."
      );
      return false;
    }

    if (!confirmPassword) {
      setError(
        "Please confirm your password."
      );
      return false;
    }

    if (password !== confirmPassword) {
      setError(
        "Passwords do not match."
      );
      return false;
    }

    return true;
  };

  /* =======================================================
     CREATE ACCOUNT
  ======================================================= */

  const handleCreateAccount = async () => {
    if (!validateAccount()) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/auth/register",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: email.trim(),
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
            "Registration failed. Please try again."
        );
      }

      /*
       * Save the newly created user's basic
       * information temporarily.
       *
       * The following onboarding pages can use
       * this information when saving the profile.
       */

      if (data.id !== undefined && data.id !== null) {
        localStorage.setItem(
          "driveguard_user_id",
          String(data.id)
        );
      }

      localStorage.setItem(
        "driveguard_user_email",
        email.trim()
      );

      localStorage.setItem(
        "driveguard_logged_in",
        "true"
      );

      /*
       * Mark account as created, but NOT the
       * complete driver profile.
       */

      localStorage.setItem(
        "driveguard_account_created",
        "true"
      );

      localStorage.removeItem(
        "driveguard_profile_complete"
      );

      /*
       * Continue to Personal Details.
       */

      setCurrentStep(2);

      onRegistered();
    } catch (error) {
      console.error(
        "DriveGuard registration error:",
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

        /* =================================================
           PAGE
        ================================================= */

        .driveguard-register-page {
          min-height: 100vh;
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 28px;

          box-sizing: border-box;

          background:
            radial-gradient(
              circle at 15% 15%,
              rgba(37, 99, 235, 0.15),
              transparent 30%
            ),
            radial-gradient(
              circle at 85% 85%,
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

        /* =================================================
           CARD
        ================================================= */

        .driveguard-register-card {
          width: 100%;
          max-width: 580px;

          padding: 38px;

          border:
            1px solid
            rgba(148, 163, 184, 0.15);

          border-radius: 22px;

          background:
            linear-gradient(
              180deg,
              rgba(15, 23, 42, 0.98),
              rgba(10, 16, 28, 0.98)
            );

          box-shadow:
            0 30px 80px rgba(0, 0, 0, 0.45),
            0 0 40px rgba(37, 99, 235, 0.06);
        }

        /* =================================================
           BRAND
        ================================================= */

        .driveguard-register-brand {
          display: flex;
          align-items: center;
          justify-content: center;

          gap: 11px;

          margin-bottom: 25px;
        }

        .driveguard-register-logo {
          width: 46px;
          height: 46px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 13px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          font-size: 22px;

          box-shadow:
            0 10px 28px
            rgba(37, 99, 235, 0.25);
        }

        .driveguard-register-brand-name {
          font-size: 19px;
          font-weight: 800;
        }

        .driveguard-register-brand-subtitle {
          margin-top: 2px;

          color: #64748b;

          font-size: 10px;
          font-weight: 700;

          text-transform: uppercase;
          letter-spacing: 0.7px;
        }

        /* =================================================
           HEADER
        ================================================= */

        .driveguard-register-header {
          text-align: center;

          margin-bottom: 25px;
        }

        .driveguard-register-header h1 {
          margin: 0;

          color: #f8fafc;

          font-size: 27px;
          font-weight: 800;

          letter-spacing: -0.7px;
        }

        .driveguard-register-header p {
          margin: 8px 0 0;

          color: #64748b;

          font-size: 13px;
        }

        /* =================================================
           STEPPER
        ================================================= */

        .driveguard-stepper {
          display: flex;
          align-items: flex-start;

          width: 100%;

          margin-bottom: 32px;
        }

        .driveguard-step-wrapper {
          display: flex;
          align-items: flex-start;

          flex: 1;
        }

        .driveguard-step-item {
          display: flex;
          flex-direction: column;
          align-items: center;

          min-width: 55px;
        }

        .driveguard-step-circle {
          width: 32px;
          height: 32px;

          display: flex;
          align-items: center;
          justify-content: center;

          border:
            1px solid
            #334155;

          border-radius: 50%;

          background: #0b1321;

          color: #64748b;

          font-size: 12px;
          font-weight: 800;

          transition: all 0.2s ease;
        }

        .driveguard-step-circle.active {
          border-color: #3b82f6;

          background: #2563eb;

          color: white;

          box-shadow:
            0 0 0 4px
            rgba(59, 130, 246, 0.10);
        }

        .driveguard-step-circle.completed {
          border-color: #2563eb;

          background: rgba(37, 99, 235, 0.18);

          color: #60a5fa;
        }

        .driveguard-step-label {
          margin-top: 7px;

          color: #475569;

          font-size: 10px;
          font-weight: 700;
        }

        .driveguard-step-label.active {
          color: #93c5fd;
        }

        .driveguard-step-label.completed {
          color: #60a5fa;
        }

        .driveguard-step-line {
          height: 1px;

          flex: 1;

          margin:
            16px 7px 0;

          background: #263244;

          transition:
            background 0.2s ease;
        }

        .driveguard-step-line.completed {
          background: #2563eb;
        }

        /* =================================================
           FORM
        ================================================= */

        .driveguard-register-form {
          display: flex;
          flex-direction: column;

          gap: 18px;
        }

        .driveguard-register-field {
          display: flex;
          flex-direction: column;

          gap: 8px;
        }

        .driveguard-register-field label {
          color: #cbd5e1;

          font-size: 13px;
          font-weight: 700;
        }

        .driveguard-register-field input {
          width: 100%;
          height: 50px;

          padding: 0 14px;

          border:
            1px solid
            #293548;

          border-radius: 11px;

          outline: none;

          background: #0b1321;
          color: #f8fafc;

          font-family: inherit;

          font-size: 14px;

          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .driveguard-register-field input::placeholder {
          color: #475569;
        }

        .driveguard-register-field input:focus {
          border-color: #3b82f6;

          background: #0d1728;

          box-shadow:
            0 0 0 3px
            rgba(59, 130, 246, 0.12);
        }

        .driveguard-register-field input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* =================================================
           PASSWORD
        ================================================= */

        .driveguard-register-password {
          position: relative;
        }

        .driveguard-register-password input {
          padding-right: 52px;
        }

        .driveguard-register-eye {
          position: absolute;

          right: 7px;
          top: 50%;

          transform: translateY(-50%);

          width: 38px;
          height: 38px;

          display: flex;
          align-items: center;
          justify-content: center;

          border: none;
          border-radius: 8px;

          background: transparent;

          color: #64748b;

          cursor: pointer;
        }

        .driveguard-register-eye:hover {
          color: #93c5fd;

          background:
            rgba(59, 130, 246, 0.08);
        }

        /* =================================================
           PASSWORD RULES
        ================================================= */

        .driveguard-password-rules {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 7px 14px;

          margin-top: 3px;
        }

        .driveguard-rule {
          display: flex;
          align-items: center;

          gap: 7px;

          color: #475569;

          font-size: 11px;
        }

        .driveguard-rule span {
          font-weight: 800;
        }

        .driveguard-rule.valid {
          color: #94a3b8;
        }

        .driveguard-rule.valid span {
          color: #22c55e;
        }

        /* =================================================
           ERROR
        ================================================= */

        .driveguard-register-error {
          padding: 12px 13px;

          border:
            1px solid
            rgba(239, 68, 68, 0.25);

          border-radius: 10px;

          background:
            rgba(127, 29, 29, 0.18);

          color: #fca5a5;

          font-size: 13px;

          line-height: 1.45;
        }

        /* =================================================
           BUTTON
        ================================================= */

        .driveguard-primary-button {
          width: 100%;
          height: 50px;

          margin-top: 4px;

          border: none;
          border-radius: 11px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: white;

          font-family: inherit;

          font-size: 14px;
          font-weight: 800;

          cursor: pointer;

          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            opacity 0.2s ease;
        }

        .driveguard-primary-button:hover:not(:disabled) {
          transform: translateY(-1px);

          box-shadow:
            0 12px 28px
            rgba(37, 99, 235, 0.28);
        }

        .driveguard-primary-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* =================================================
           BACK BUTTON
        ================================================= */

        .driveguard-back-button {
          width: 100%;
          height: 46px;

          margin-top: 10px;

          border:
            1px solid
            #293548;

          border-radius: 10px;

          background: transparent;

          color: #94a3b8;

          font-family: inherit;

          font-size: 13px;
          font-weight: 700;

          cursor: pointer;
        }

        .driveguard-back-button:hover:not(:disabled) {
          border-color: #475569;

          color: white;

          background:
            rgba(148, 163, 184, 0.04);
        }

        /* =================================================
           INFORMATION CARD
        ================================================= */

        .driveguard-register-info {
          display: flex;
          gap: 12px;

          padding: 14px;

          border:
            1px solid
            rgba(59, 130, 246, 0.12);

          border-radius: 11px;

          background:
            rgba(37, 99, 235, 0.05);

          color: #94a3b8;

          font-size: 12px;

          line-height: 1.5;
        }

        .driveguard-register-info-icon {
          flex-shrink: 0;

          color: #60a5fa;

          font-size: 16px;
        }

        /* =================================================
           FOOTER
        ================================================= */

        .driveguard-register-footer {
          margin-top: 23px;

          padding-top: 18px;

          border-top:
            1px solid
            rgba(148, 163, 184, 0.08);

          text-align: center;

          color: #334155;

          font-size: 10px;
        }

        /* =================================================
           RESPONSIVE
        ================================================= */

        @media (max-width: 600px) {

          .driveguard-register-page {
            padding: 16px;
          }

          .driveguard-register-card {
            padding: 28px 21px;
          }

          .driveguard-password-rules {
            grid-template-columns: 1fr;
          }

          .driveguard-step-label {
            font-size: 9px;
          }

          .driveguard-step-item {
            min-width: 45px;
          }

          .driveguard-step-line {
            margin-left: 4px;
            margin-right: 4px;
          }

        }

      `}</style>

      <div className="driveguard-register-page">

        <div className="driveguard-register-card">

          {/* =================================================
              BRAND
          ================================================= */}

          <div className="driveguard-register-brand">

            <div className="driveguard-register-logo">
              🚗
            </div>

            <div>
              <div className="driveguard-register-brand-name">
                DriveGuard AI
              </div>

              <div className="driveguard-register-brand-subtitle">
                Driver Safety Platform
              </div>
            </div>

          </div>

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="driveguard-register-header">

            <h1>
              Create Driver Account
            </h1>

            <p>
              Set up your account to get started
            </p>

          </div>

          {/* =================================================
              STEPPER
          ================================================= */}

          <Stepper
            currentStep={currentStep}
          />

          {/* =================================================
              STEP 1 — ACCOUNT
          ================================================= */}

          {currentStep === 1 && (
            <>
              <form
                className="driveguard-register-form"
                onSubmit={(event) => {
                  event.preventDefault();

                  handleCreateAccount();
                }}
              >

                {/* EMAIL */}

                <div className="driveguard-register-field">

                  <label htmlFor="register-email">
                    Email Address
                  </label>

                  <input
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }
                    placeholder="Enter your email address"
                    autoComplete="email"
                    disabled={loading}
                  />

                </div>

                {/* PASSWORD */}

                <div className="driveguard-register-field">

                  <label htmlFor="register-password">
                    Password
                  </label>

                  <div className="driveguard-register-password">

                    <input
                      id="register-password"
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
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="driveguard-register-eye"
                      onClick={() =>
                        setShowPassword(
                          (current) =>
                            !current
                        )
                      }
                      disabled={loading}
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      <EyeIcon
                        hidden={!showPassword}
                      />
                    </button>

                  </div>

                  <div className="driveguard-password-rules">

                    <Rule
                      valid={
                        passwordRules.length
                      }
                    >
                      At least 8 characters
                    </Rule>

                    <Rule
                      valid={
                        passwordRules.uppercase
                      }
                    >
                      One uppercase letter
                    </Rule>

                    <Rule
                      valid={
                        passwordRules.lowercase
                      }
                    >
                      One lowercase letter
                    </Rule>

                    <Rule
                      valid={
                        passwordRules.number
                      }
                    >
                      One number
                    </Rule>

                    <Rule
                      valid={
                        passwordRules.special
                      }
                    >
                      One special character
                    </Rule>

                  </div>

                </div>

                {/* CONFIRM PASSWORD */}

                <div className="driveguard-register-field">

                  <label htmlFor="register-confirm-password">
                    Confirm Password
                  </label>

                  <div className="driveguard-register-password">

                    <input
                      id="register-confirm-password"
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
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="driveguard-register-eye"
                      onClick={() =>
                        setShowConfirmPassword(
                          (current) =>
                            !current
                        )
                      }
                      disabled={loading}
                      aria-label={
                        showConfirmPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      <EyeIcon
                        hidden={
                          !showConfirmPassword
                        }
                      />
                    </button>

                  </div>

                </div>

                {/* ERROR */}

                {error && (
                  <div
                    className="driveguard-register-error"
                    role="alert"
                  >
                    {error}
                  </div>
                )}

                {/* CONTINUE */}

                <button
                  type="submit"
                  className="driveguard-primary-button"
                  disabled={loading}
                >
                  {loading
                    ? "Creating Account..."
                    : "Create Account & Continue →"}
                </button>

              </form>

              <button
                type="button"
                className="driveguard-back-button"
                onClick={onBack}
                disabled={loading}
              >
                ← Back to Driver Login
              </button>
            </>
          )}

          {/* =================================================
              STEP 2 INFORMATION
          ================================================= */}

          {currentStep === 2 && (
            <div>

              <div className="driveguard-register-info">

                <div className="driveguard-register-info-icon">
                  👤
                </div>

                <div>
                  Your account has been created.
                  Next, we will collect your personal
                  information to create your Driver
                  Profile.
                </div>

              </div>

              <button
                type="button"
                className="driveguard-primary-button"
                onClick={() => {
                  /*
                   * The actual Personal Details page
                   * will be opened through App.tsx.
                   */
                  onRegistered();
                }}
              >
                Continue to Personal Details →
              </button>

            </div>
          )}

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="driveguard-register-footer">
            DriveGuard AI • Intelligent Driver Safety System
          </div>

        </div>

      </div>
    </>
  );
}

export default Register;