import { useState } from "react";

interface ResetPasswordProps {
  token: string;
  onComplete: () => void;
}

function LockIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="5"
        y="10"
        width="14"
        height="10"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <path
        d="M8 10V7.5C8 5.57 9.57 4 11.5 4H12.5C14.43 4 16 5.57 16 7.5V10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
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
          d="M2.5 12C4.3 8.8 7.6 6.5 12 6.5C16.4 6.5 19.7 8.8 21.5 12C19.7 15.2 16.4 17.5 12 17.5C7.6 17.5 4.3 15.2 2.5 12Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />

        <circle
          cx="12"
          cy="12"
          r="2.7"
          stroke="currentColor"
          strokeWidth="1.7"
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
        d="M3 3L21 21"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      <path
        d="M10.6 6.7C11.05 6.57 11.52 6.5 12 6.5C16.4 6.5 19.7 8.8 21.5 12C20.72 13.38 19.68 14.59 18.43 15.52"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      <path
        d="M6.1 8.15C4.67 9.15 3.47 10.47 2.5 12C4.3 15.2 7.6 17.5 12 17.5C13.07 17.5 14.07 17.34 15 17.05"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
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

interface RuleProps {
  valid: boolean;
  children: React.ReactNode;
}

function Rule({
  valid,
  children,
}: RuleProps) {
  return (
    <div
      className={
        valid
          ? "driveguard-password-rule valid"
          : "driveguard-password-rule"
      }
    >
      <span className="driveguard-rule-dot">
        {valid ? "✓" : "•"}
      </span>

      <span>{children}</span>
    </div>
  );
}

function ResetPassword({
  token,
  onComplete,
}: ResetPasswordProps) {
  const [password, setPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  const hasMinimumLength =
    password.length >= 8;

  const hasUppercase =
    /[A-Z]/.test(password);

  const hasLowercase =
    /[a-z]/.test(password);

  const hasNumber =
    /[0-9]/.test(password);

  const hasSpecial =
    /[^A-Za-z0-9]/.test(password);

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  const passwordValid =
    hasMinimumLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSpecial &&
    new TextEncoder().encode(password).length <= 72;

  return (
    <>
      <style>{`
        .driveguard-reset-page {
          min-height: 100vh;
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 24px;
          box-sizing: border-box;

          background:
            radial-gradient(
              circle at top right,
              rgba(37, 99, 235, 0.18),
              transparent 35%
            ),
            radial-gradient(
              circle at bottom left,
              rgba(14, 165, 233, 0.12),
              transparent 35%
            ),
            #070b14;
        }

        .driveguard-reset-card {
          width: 100%;
          max-width: 460px;

          padding: 42px;

          box-sizing: border-box;

          border:
            1px solid
            rgba(148, 163, 184, 0.18);

          border-radius: 20px;

          background:
            rgba(15, 23, 42, 0.95);

          box-shadow:
            0 25px 70px
            rgba(0, 0, 0, 0.45),
            0 0 40px
            rgba(37, 99, 235, 0.08);
        }

        .driveguard-reset-header {
          text-align: center;

          margin-bottom: 28px;
        }

        .driveguard-reset-icon {
          width: 68px;
          height: 68px;

          margin: 0 auto 18px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 18px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: #ffffff;

          box-shadow:
            0 12px 30px
            rgba(37, 99, 235, 0.3);
        }

        .driveguard-reset-header h1 {
          margin: 0;

          color: #f8fafc;

          font-size: 28px;
          font-weight: 700;

          letter-spacing: -0.5px;
        }

        .driveguard-reset-header p {
          margin: 10px auto 0;

          color: #94a3b8;

          font-size: 13px;

          line-height: 1.6;
        }

        .driveguard-reset-form {
          display: flex;
          flex-direction: column;

          gap: 17px;
        }

        .driveguard-reset-field {
          display: flex;
          flex-direction: column;

          gap: 8px;
        }

        .driveguard-reset-field label {
          color: #e2e8f0;

          font-size: 13px;
          font-weight: 600;
        }

        .driveguard-password-wrapper {
          position: relative;
        }

        .driveguard-password-wrapper input {
          width: 100%;
          height: 48px;

          padding:
            0 48px 0 14px;

          box-sizing: border-box;

          border:
            1px solid #334155;

          border-radius: 10px;

          outline: none;

          background: #0f172a;

          color: #f8fafc;

          font-family: inherit;
          font-size: 14px;

          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .driveguard-password-wrapper input::placeholder {
          color: #64748b;
        }

        .driveguard-password-wrapper input:focus {
          border-color: #3b82f6;

          background: #111c31;

          box-shadow:
            0 0 0 3px
            rgba(59, 130, 246, 0.14);
        }

        .driveguard-password-toggle {
          position: absolute;

          top: 50%;
          right: 12px;

          transform: translateY(-50%);

          width: 30px;
          height: 30px;

          display: flex;
          align-items: center;
          justify-content: center;

          border: none;

          background: transparent;

          color: #64748b;

          cursor: pointer;
        }

        .driveguard-password-toggle:hover {
          color: #cbd5e1;
        }

        .driveguard-password-rules {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 7px 12px;

          padding: 13px;

          border:
            1px solid
            rgba(148, 163, 184, 0.12);

          border-radius: 10px;

          background:
            rgba(2, 6, 23, 0.35);
        }

        .driveguard-password-rule {
          display: flex;
          align-items: center;

          gap: 6px;

          color: #64748b;

          font-size: 10px;
        }

        .driveguard-password-rule.valid {
          color: #5eead4;
        }

        .driveguard-rule-dot {
          width: 15px;
          height: 15px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 10px;
          font-weight: 700;
        }

        .driveguard-reset-error {
          padding: 12px 14px;

          border:
            1px solid
            rgba(239, 68, 68, 0.35);

          border-radius: 10px;

          background:
            rgba(127, 29, 29, 0.22);

          color: #fca5a5;

          font-size: 12px;

          line-height: 1.45;
        }

        .driveguard-reset-submit {
          width: 100%;
          height: 50px;

          margin-top: 2px;

          border: none;
          border-radius: 10px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: #ffffff;

          font-family: inherit;

          font-size: 14px;
          font-weight: 700;

          cursor: pointer;

          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            opacity 0.2s ease;
        }

        .driveguard-reset-submit:hover:not(:disabled) {
          transform: translateY(-1px);

          box-shadow:
            0 10px 25px
            rgba(37, 99, 235, 0.3);
        }

        .driveguard-reset-submit:disabled {
          opacity: 0.5;

          cursor: not-allowed;
        }

        .driveguard-reset-success {
          text-align: center;
        }

        .driveguard-reset-success-icon {
          width: 68px;
          height: 68px;

          margin: 0 auto 20px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 50%;

          background:
            rgba(45, 212, 191, 0.1);

          border:
            1px solid
            rgba(45, 212, 191, 0.3);

          color: #5eead4;
        }

        .driveguard-reset-success h2 {
          margin: 0;

          color: #f8fafc;

          font-size: 23px;
        }

        .driveguard-reset-success p {
          margin: 10px 0 0;

          color: #94a3b8;

          font-size: 13px;

          line-height: 1.6;
        }

        .driveguard-reset-login {
          width: 100%;
          height: 48px;

          margin-top: 24px;

          border: none;

          border-radius: 10px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: #ffffff;

          font-family: inherit;

          font-size: 13px;
          font-weight: 700;

          cursor: pointer;
        }

        @media (max-width: 520px) {
          .driveguard-reset-page {
            padding: 16px;
          }

          .driveguard-reset-card {
            padding: 30px 22px;
          }

          .driveguard-password-rules {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="driveguard-reset-page">
        <div className="driveguard-reset-card">

          {!success ? (
            <>
              <div className="driveguard-reset-header">
                <div className="driveguard-reset-icon">
                  <LockIcon />
                </div>

                <h1>
                  Create new password
                </h1>

                <p>
                  Choose a strong new password
                  for your DriveGuard AI account.
                </p>
              </div>

              <form
                className="driveguard-reset-form"
                onSubmit={async (event) => {
                  event.preventDefault();

                  setError("");

                  if (!passwordValid) {
                    setError(
                      "Please meet all password requirements."
                    );
                    return;
                  }

                  if (!passwordsMatch) {
                    setError(
                      "Passwords do not match."
                    );
                    return;
                  }

                  if (!token) {
                    setError(
                      "This password reset link is invalid."
                    );
                    return;
                  }

                  setLoading(true);

                  try {
                    const response =
                      await fetch(
                        "http://127.0.0.1:8000/auth/reset-password",
                        {
                          method: "POST",

                          headers: {
                            "Content-Type":
                              "application/json",
                          },

                          body: JSON.stringify({
                            token,
                            new_password: password,
                          }),
                        }
                      );

                    const data =
                      await response.json();

                    if (!response.ok) {
                      throw new Error(
                        data.detail ||
                          "Unable to reset password."
                      );
                    }

                    setSuccess(true);
                  } catch (requestError) {
                    setError(
                      requestError instanceof Error
                        ? requestError.message
                        : "Unable to connect to the server."
                    );
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <div className="driveguard-reset-field">
                  <label htmlFor="new-password">
                    New password
                  </label>

                  <div className="driveguard-password-wrapper">
                    <input
                      id="new-password"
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
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="driveguard-password-toggle"
                      onClick={() =>
                        setShowPassword(
                          (value) => !value
                        )
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      <EyeIcon
                        open={showPassword}
                      />
                    </button>
                  </div>
                </div>

                <div className="driveguard-password-rules">
                  <Rule
                    valid={hasMinimumLength}
                  >
                    At least 8 characters
                  </Rule>

                  <Rule
                    valid={hasUppercase}
                  >
                    One uppercase letter
                  </Rule>

                  <Rule
                    valid={hasLowercase}
                  >
                    One lowercase letter
                  </Rule>

                  <Rule
                    valid={hasNumber}
                  >
                    One number
                  </Rule>

                  <Rule
                    valid={hasSpecial}
                  >
                    One special character
                  </Rule>

                  <Rule
                    valid={
                      password.length > 0 &&
                      new TextEncoder()
                        .encode(password)
                        .length <= 72
                    }
                  >
                    Maximum 72 bytes
                  </Rule>
                </div>

                <div className="driveguard-reset-field">
                  <label htmlFor="confirm-password">
                    Confirm new password
                  </label>

                  <div className="driveguard-password-wrapper">
                    <input
                      id="confirm-password"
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
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="driveguard-password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(
                          (value) => !value
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      <EyeIcon
                        open={
                          showConfirmPassword
                        }
                      />
                    </button>
                  </div>
                </div>

                {confirmPassword.length > 0 &&
                  !passwordsMatch && (
                    <div className="driveguard-reset-error">
                      Passwords do not match.
                    </div>
                  )}

                {error && (
                  <div className="driveguard-reset-error">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="driveguard-reset-submit"
                  disabled={
                    loading ||
                    !passwordValid ||
                    !passwordsMatch
                  }
                >
                  {loading
                    ? "Updating password..."
                    : "Reset Password"}
                </button>
              </form>
            </>
          ) : (
            <div className="driveguard-reset-success">

              <div className="driveguard-reset-success-icon">
                <CheckIcon />
              </div>

              <h2>
                Password updated
              </h2>

              <p>
                Your DriveGuard AI password has
                been successfully changed.
              </p>

              <button
                type="button"
                className="driveguard-reset-login"
                onClick={onComplete}
              >
                Continue to Sign In
              </button>

            </div>
          )}

        </div>
      </div>
    </>
  );
}

export default ResetPassword;