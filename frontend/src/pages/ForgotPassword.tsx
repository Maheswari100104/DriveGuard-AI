import { useState } from "react";

interface ForgotPasswordProps {
  onBack: () => void;
  onResetReady?: (token: string, email: string) => void;
}

function MailIcon() {
  return (
    <svg
      width="24"
      height="24"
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
        strokeWidth="1.8"
      />

      <path
        d="M3 7L10.4 12.2C11.35 12.87 12.65 12.87 13.6 12.2L21 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M19 12H5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      <path
        d="M11 6L5 12L11 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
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

function ForgotPassword({
  onBack,
  onResetReady,
}: ForgotPasswordProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  return (
    <>
      <style>{`
        .driveguard-forgot-page {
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

        .driveguard-forgot-card {
          width: 100%;
          max-width: 430px;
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

        .driveguard-forgot-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .driveguard-forgot-icon {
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

        .driveguard-forgot-header h1 {
          margin: 0;
          color: #f8fafc;
          font-size: 29px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }

        .driveguard-forgot-header p {
          max-width: 340px;
          margin: 10px auto 0;
          color: #94a3b8;
          font-size: 13px;
          line-height: 1.6;
        }

        .driveguard-forgot-form {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .driveguard-forgot-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .driveguard-forgot-field label {
          color: #e2e8f0;
          font-size: 13px;
          font-weight: 600;
        }

        .driveguard-forgot-field input {
          width: 100%;
          height: 48px;
          padding: 0 14px;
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

        .driveguard-forgot-field input::placeholder {
          color: #64748b;
        }

        .driveguard-forgot-field input:focus {
          border-color: #3b82f6;
          background: #111c31;

          box-shadow:
            0 0 0 3px
            rgba(59, 130, 246, 0.14);
        }

        .driveguard-forgot-error {
          padding: 12px 14px;

          border:
            1px solid
            rgba(239, 68, 68, 0.35);

          border-radius: 10px;

          background:
            rgba(127, 29, 29, 0.22);

          color: #fca5a5;

          font-size: 12px;
          line-height: 1.4;
        }

        .driveguard-forgot-submit {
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

        .driveguard-forgot-submit:hover:not(:disabled) {
          transform: translateY(-1px);

          box-shadow:
            0 10px 25px
            rgba(37, 99, 235, 0.3);
        }

        .driveguard-forgot-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .driveguard-forgot-back {
          width: 100%;
          height: 46px;
          margin-top: 12px;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;

          border:
            1px solid #334155;

          border-radius: 10px;

          background: transparent;
          color: #94a3b8;

          font-family: inherit;
          font-size: 13px;
          font-weight: 600;

          cursor: pointer;

          transition:
            color 0.2s ease,
            border-color 0.2s ease,
            background 0.2s ease;
        }

        .driveguard-forgot-back:hover {
          color: #ffffff;
          border-color: #475569;

          background:
            rgba(148, 163, 184, 0.04);
        }

        .driveguard-forgot-security {
          margin-top: 25px;
          padding-top: 20px;

          border-top:
            1px solid
            rgba(148, 163, 184, 0.12);

          text-align: center;
        }

        .driveguard-forgot-security strong {
          display: block;
          color: #cbd5e1;
          font-size: 11px;
        }

        .driveguard-forgot-security span {
          display: block;
          margin-top: 5px;

          color: #64748b;
          font-size: 10px;
          line-height: 1.5;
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
          font-size: 22px;
        }

        .driveguard-reset-success p {
          margin: 10px 0 0;
          color: #94a3b8;
          font-size: 13px;
          line-height: 1.6;
        }

        .driveguard-reset-email {
          display: inline-block;
          margin-top: 5px;
          color: #dbeafe;
          font-weight: 600;
        }

        .driveguard-reset-token {
          margin-top: 18px;
          padding: 12px;

          border:
            1px solid
            rgba(59, 130, 246, 0.2);

          border-radius: 10px;

          background:
            rgba(59, 130, 246, 0.06);

          color: #93c5fd;

          font-size: 11px;
          line-height: 1.5;

          word-break: break-all;

          text-align: left;
        }

        .driveguard-reset-token strong {
          display: block;
          margin-bottom: 5px;
          color: #dbeafe;
        }

        .driveguard-reset-note {
          margin-top: 20px;
          padding: 12px 14px;

          border-radius: 10px;

          background:
            rgba(59, 130, 246, 0.07);

          border:
            1px solid
            rgba(59, 130, 246, 0.15);

          color: #94a3b8;

          font-size: 11px;
          line-height: 1.5;
        }

        @media (max-width: 520px) {
          .driveguard-forgot-page {
            padding: 16px;
          }

          .driveguard-forgot-card {
            padding: 30px 22px;
          }

          .driveguard-forgot-header h1 {
            font-size: 26px;
          }
        }
      `}</style>

      <div className="driveguard-forgot-page">
        <div className="driveguard-forgot-card">

          {!submitted ? (
            <>
              <div className="driveguard-forgot-header">
                <div className="driveguard-forgot-icon">
                  <MailIcon />
                </div>

                <h1>
                  Forgot your password?
                </h1>

                <p>
                  Enter the email address associated
                  with your DriveGuard AI account and
                  we'll help you reset your password.
                </p>
              </div>

              <form
                className="driveguard-forgot-form"
                onSubmit={async (event) => {
                  event.preventDefault();

                  setError("");

                  const trimmedEmail =
                    email.trim();

                  if (!trimmedEmail) {
                    setError(
                      "Please enter your email address."
                    );
                    return;
                  }

                  setLoading(true);

                  try {
                    const response =
                      await fetch(
                        "http://127.0.0.1:8000/auth/forgot-password",
                        {
                          method: "POST",

                          headers: {
                            "Content-Type":
                              "application/json",
                          },

                          body: JSON.stringify({
                            email: trimmedEmail,
                          }),
                        }
                      );

                    const data =
                      await response.json();

                    if (!response.ok) {
                      throw new Error(
                        data.detail ||
                          "Unable to process your request."
                      );
                    }

                    /*
                     * Development mode:
                     * the backend currently returns
                     * the reset token so we can test
                     * the complete flow locally.
                     */
                    if (
                      data.reset_token &&
                      onResetReady
                    ) {
                      onResetReady(
                        data.reset_token,
                        trimmedEmail
                      );
                    }

                    setSubmitted(true);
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
                <div className="driveguard-forgot-field">
                  <label htmlFor="forgot-email">
                    Email address
                  </label>

                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }
                    placeholder="Enter your email"
                    autoComplete="email"
                    disabled={loading}
                  />
                </div>

                {error && (
                  <div className="driveguard-forgot-error">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="driveguard-forgot-submit"
                  disabled={loading}
                >
                  {loading
                    ? "Sending..."
                    : "Send Reset Link"}
                </button>
              </form>

              <button
                type="button"
                className="driveguard-forgot-back"
                onClick={onBack}
                disabled={loading}
              >
                <ArrowLeftIcon />
                Back to Sign In
              </button>

              <div className="driveguard-forgot-security">
                <strong>
                  🔒 Your account security matters
                </strong>

                <span>
                  Never share your password or
                  reset token with anyone.
                </span>
              </div>
            </>
          ) : (
            <div className="driveguard-reset-success">

              <div className="driveguard-reset-success-icon">
                <CheckIcon />
              </div>

              <h2>
                Check your email
              </h2>

              <p>
                If an account exists for
                <span className="driveguard-reset-email">
                  {" "}
                  {email}
                </span>
                , password reset instructions
                are available.
              </p>

              <div className="driveguard-reset-note">
                Your password reset request was
                successfully processed.
              </div>

              <button
                type="button"
                className="driveguard-forgot-back"
                onClick={onBack}
              >
                <ArrowLeftIcon />
                Back to Sign In
              </button>

            </div>
          )}

        </div>
      </div>
    </>
  );
}

export default ForgotPassword;