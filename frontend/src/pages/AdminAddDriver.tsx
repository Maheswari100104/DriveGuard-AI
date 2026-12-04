
import {
  useState,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "http://127.0.0.1:8000";

type FormData = {
  full_name: string;
  email: string;
  age: string;
  phone: string;
  driving_experience: string;
  vehicle: string;
  vehicle_registration: string;
  license_valid_from: string;
  license_expiry_date: string;
};

interface DriverCreateResponse {
  message?: string;
  temporary_password?: string;
  driver?: {
    id?: number;
    user_id?: number;
    full_name?: string;
    email?: string;
  };
  data?: {
    id?: number;
    user_id?: number;
    full_name?: string;
    email?: string;
  };
  detail?: unknown;
}

function ArrowLeftIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function AdminAddDriver() {
  const navigate = useNavigate();

  const [form, setForm] = useState<FormData>({
    full_name: "",
    email: "",
    age: "",
    phone: "",
    driving_experience: "",
    vehicle: "",
    vehicle_registration: "",
    license_valid_from: "",
    license_expiry_date: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [temporaryPassword, setTemporaryPassword] =
    useState("");

  const adminName =
    localStorage.getItem("driveguard_admin_name") ||
    "Fleet Administrator";

  const adminCompany =
    localStorage.getItem("driveguard_admin_company") ||
    "DriveGuard Fleet";

  const updateField = (
    field: keyof FormData,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  /* =========================================================
     VALIDATE FORM
  ========================================================= */

  const validateForm = (): string => {
    if (!form.full_name.trim()) {
      return "Please enter the driver's full name.";
    }

    if (!form.email.trim()) {
      return "Please enter the driver's email.";
    }

    // AGE VALIDATION
    const MINIMUM_AGE = 18;
    const MAXIMUM_AGE = 100;

    const age = Number(form.age);

    if (
      !form.age.trim() ||
      !Number.isInteger(age) ||
      age < MINIMUM_AGE ||
      age > MAXIMUM_AGE
    ) {
      return (
        `Driver age must be a whole number between ` +
        `${MINIMUM_AGE} and ${MAXIMUM_AGE}.`
      );
    }

    // PHONE NUMBER VALIDATION
    // Accepts a 10-digit Indian mobile number,
    // optionally prefixed with +91.
    // Spaces and hyphens are ignored.

    if (!form.phone.trim()) {
      return "Please enter the driver's phone number.";
    }

    const normalizedPhone = form.phone
      .trim()
      .replace(/[\s-]/g, "");

    const digitsOnly = normalizedPhone.replace(
      /^\+91/,
      ""
    );

    if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      return (
        "Enter a valid 10-digit Indian mobile number. " +
        "You can include the +91 country code."
      );
    }

    if (!form.driving_experience.trim()) {
      return (
        "Please enter the driver's driving experience."
      );
    }

    // LICENSE DATE VALIDATION

    if (!form.license_valid_from) {
      return (
        "Please select the license valid-from date."
      );
    }

    if (!form.license_expiry_date) {
      return (
        "Please select the license expiry date."
      );
    }

    if (
      form.license_expiry_date <=
      form.license_valid_from
    ) {
      return (
        "License expiry date must be after the valid-from date."
      );
    }

    if (!form.vehicle.trim()) {
      return "Please enter the vehicle.";
    }

    if (!form.vehicle_registration.trim()) {
      return (
        "Please enter the vehicle registration number."
      );
    }

    return "";
  };

  /* =========================================================
     HANDLE SUBMIT
  ========================================================= */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setTemporaryPassword("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const adminUserId = localStorage.getItem(
      "driveguard_admin_user_id"
    );

    if (!adminUserId) {
      setError(
        "Admin user ID not found. Please login again."
      );
      return;
    }

    const age = Number(form.age);

    // Send the phone number without spaces or hyphens.
    // The optional +91 prefix is preserved.

    const normalizedPhone = form.phone
      .trim()
      .replace(/[\s-]/g, "");

    setLoading(true);

    try {
      const url =
        `${API_BASE_URL}/admin/drivers` +
        `?admin_user_id=${encodeURIComponent(
          adminUserId
        )}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          age,
          phone: normalizedPhone,
          driving_experience:
            form.driving_experience.trim(),
          vehicle: form.vehicle.trim(),
          vehicle_registration:
            form.vehicle_registration
              .trim()
              .toUpperCase(),
          license_valid_from:
            form.license_valid_from,
          license_expiry_date:
            form.license_expiry_date,
        }),
      });

      let data: DriverCreateResponse = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      /* BACKEND ERROR */

      if (!response.ok) {
        let errorMessage =
          "Unable to add the driver to the fleet.";

        if (typeof data.detail === "string") {
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorMessage = data.detail
            .map((item) => {
              if (typeof item === "string") {
                return item;
              }

              if (
                typeof item === "object" &&
                item !== null &&
                "msg" in item
              ) {
                return String(
                  (
                    item as {
                      msg?: unknown;
                    }
                  ).msg || "Invalid input."
                );
              }

              return "Invalid input.";
            })
            .join(", ");
        }

        throw new Error(errorMessage);
      }

      /* SUCCESS */

      setSuccess(
        "Driver added successfully to the fleet."
      );

      if (data.temporary_password) {
        setTemporaryPassword(
          data.temporary_password
        );
      }

      // Clear the form after successful creation.

      setForm({
        full_name: "",
        email: "",
        age: "",
        phone: "",
        driving_experience: "",
        vehicle: "",
        vehicle_registration: "",
        license_valid_from: "",
        license_expiry_date: "",
      });
    } catch (requestError) {
      console.error(
        "DriveGuard Admin: failed to add driver:",
        requestError
      );

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to add the driver."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="add-driver-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .add-driver-page {
          min-height: 100vh;
          background:
            radial-gradient(
              circle at 80% 0%,
              rgba(37, 99, 235, 0.12),
              transparent 30%
            ),
            radial-gradient(
              circle at 10% 100%,
              rgba(6, 182, 212, 0.08),
              transparent 28%
            ),
            #070b14;
          color: #f8fafc;
          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
          padding: 28px;
        }

        .add-driver-container {
          max-width: 1000px;
          margin: 0 auto;
        }

        .topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 30px;
        }

        .topbar-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .back-button {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          background: rgba(15, 23, 42, 0.82);
          color: #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .back-button:hover {
          background: rgba(30, 41, 59, 0.95);
        }

        .brand-title {
          margin: 0;
          font-size: 25px;
          font-weight: 800;
        }

        .brand-subtitle {
          margin: 5px 0 0;
          color: #94a3b8;
          font-size: 14px;
        }

        .admin-badge {
          padding: 10px 14px;
          border-radius: 12px;
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(148, 163, 184, 0.15);
          text-align: right;
        }

        .admin-name {
          font-size: 13px;
          font-weight: 700;
        }

        .admin-company {
          margin-top: 3px;
          color: #64748b;
          font-size: 11px;
        }

        .page-header {
          margin-bottom: 25px;
        }

        .page-header h2 {
          margin: 0;
          font-size: 30px;
          letter-spacing: -0.7px;
        }

        .page-header p {
          margin: 8px 0 0;
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.6;
        }

        .form-card {
          background: rgba(15, 23, 42, 0.76);
          border: 1px solid rgba(148, 163, 184, 0.12);
          border-radius: 20px;
          overflow: hidden;
        }

        .section-header {
          padding: 22px 25px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.1);
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .section-icon {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          background: rgba(37, 99, 235, 0.13);
          color: #60a5fa;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .section-title h3 {
          margin: 0;
          font-size: 15px;
        }

        .section-title p {
          margin: 3px 0 0;
          color: #64748b;
          font-size: 12px;
        }

        .form-card form {
          padding: 25px;
        }

        .form-section {
          margin-bottom: 30px;
        }

        .form-section:last-of-type {
          margin-bottom: 10px;
        }

        .form-section-title {
          margin-bottom: 17px;
          font-size: 13px;
          color: #cbd5e1;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 18px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .form-group.full {
          grid-column: 1 / -1;
        }

        .form-group label {
          color: #cbd5e1;
          font-size: 12px;
          font-weight: 700;
        }

        .form-group input {
          width: 100%;
          height: 46px;
          border-radius: 10px;
          border: 1px solid rgba(148, 163, 184, 0.17);
          background: rgba(2, 6, 23, 0.45);
          color: #f8fafc;
          outline: none;
          padding: 0 13px;
          font-size: 13px;
          color-scheme: dark;
        }

        .form-group input::placeholder {
          color: #475569;
        }

        .form-group input:focus {
          border-color: rgba(59, 130, 246, 0.65);
          box-shadow:
            0 0 0 3px rgba(37, 99, 235, 0.08);
        }

        .field-help {
          color: #64748b;
          font-size: 11px;
        }

        .message {
          padding: 13px 15px;
          border-radius: 11px;
          margin-bottom: 20px;
          font-size: 13px;
        }

        .error-message {
          border: 1px solid rgba(239, 68, 68, 0.2);
          background: rgba(127, 29, 29, 0.18);
          color: #fca5a5;
        }

        .success-message {
          border: 1px solid rgba(16, 185, 129, 0.2);
          background: rgba(6, 78, 59, 0.2);
          color: #6ee7b7;
        }

        .temporary-password {
          margin-top: 14px;
          padding: 14px;
          border-radius: 11px;
          background: rgba(37, 99, 235, 0.08);
          border: 1px solid rgba(59, 130, 246, 0.2);
        }

        .temporary-password-label {
          color: #93c5fd;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.7px;
        }

        .temporary-password-value {
          margin-top: 8px;
          font-family: monospace;
          font-size: 17px;
          font-weight: 800;
          color: #f8fafc;
          letter-spacing: 1px;
          word-break: break-all;
        }

        .temporary-password-note {
          margin-top: 7px;
          color: #94a3b8;
          font-size: 11px;
          line-height: 1.5;
        }

        .form-footer {
          margin-top: 25px;
          padding-top: 22px;
          border-top: 1px solid rgba(148, 163, 184, 0.1);
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }

        .cancel-button {
          height: 46px;
          padding: 0 18px;
          border-radius: 11px;
          border: 1px solid rgba(148, 163, 184, 0.16);
          background: rgba(30, 41, 59, 0.65);
          color: #cbd5e1;
          font-weight: 700;
          cursor: pointer;
        }

        .cancel-button:hover {
          background: rgba(51, 65, 85, 0.7);
        }

        .submit-button {
          height: 46px;
          padding: 0 20px;
          border-radius: 11px;
          border: none;
          background: #2563eb;
          color: white;
          font-weight: 800;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .submit-button:hover {
          background: #1d4ed8;
        }

        .submit-button:disabled,
        .cancel-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        @media (max-width: 700px) {
          .add-driver-page {
            padding: 18px;
          }

          .admin-badge {
            display: none;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .form-group.full {
            grid-column: auto;
          }

          .form-footer {
            flex-direction: column-reverse;
          }

          .submit-button,
          .cancel-button {
            width: 100%;
            justify-content: center;
          }
        }
          
.form-group select {
  width: 100%;
  height: 46px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.17);
  background: #0b1525;
  color: #f8fafc;
  outline: none;
  padding: 0 13px;
  font-size: 13px;
  cursor: pointer;
  color-scheme: dark;
}

.form-group select:focus {
  border-color: rgba(59, 130, 246, 0.65);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.08);
}

.form-group select option {
  background: #0b1525;
  color: #f8fafc;
  padding: 12px;
}

.form-group select option:checked {
  background: #2563eb;
  color: #ffffff;
}

      `}</style>

      <div className="add-driver-container">

        {/* TOP BAR */}

        <div className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="back-button"
              onClick={() =>
                navigate(
                  "/admin/dashboard?section=contact"
                )
              }
              aria-label="Back to drivers"
              disabled={loading}
            >
              <ArrowLeftIcon />
            </button>

            <div>
              <h1 className="brand-title">
                DriveGuard AI
              </h1>

              <p className="brand-subtitle">
                Fleet Driver Management
              </p>
            </div>
          </div>

          <div className="admin-badge">
            <div className="admin-name">
              {adminName}
            </div>

            <div className="admin-company">
              {adminCompany}
            </div>
          </div>
        </div>

        {/* PAGE HEADER */}

        <div className="page-header">
          <h2>Add Driver</h2>

          <p>
            Create a driver account and add the
            driver to your DriveGuard fleet.
          </p>
        </div>

        {/* FORM CARD */}

        <div className="form-card">
          <div className="section-header">
            <div className="section-icon">
              <UserIcon />
            </div>

            <div className="section-title">
              <h3>Driver Registration</h3>

              <p>
                Enter the driver's personal and
                vehicle information.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>

            {/* ERROR */}

            {error && (
              <div
                className="message error-message"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* SUCCESS */}

            {success && (
              <div
                className="message success-message"
                role="status"
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <CheckIcon />
                  <span>{success}</span>
                </div>

                {temporaryPassword && (
                  <div className="temporary-password">
                    <div className="temporary-password-label">
                      Temporary Driver Password
                    </div>

                    <div className="temporary-password-value">
                      {temporaryPassword}
                    </div>

                    <div className="temporary-password-note">
                      Save this password securely
                      and provide it to the driver.
                      It is shown here only after
                      account creation.
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DRIVER INFORMATION */}

            <div className="form-section">
              <div className="form-section-title">
                Driver Information
              </div>

              <div className="form-grid">

                <div className="form-group full">
                  <label htmlFor="full_name">
                    Full Name
                  </label>

                  <input
                    id="full_name"
                    type="text"
                    value={form.full_name}
                    onChange={(event) =>
                      updateField(
                        "full_name",
                        event.target.value
                      )
                    }
                    placeholder="Enter driver's full name"
                    disabled={loading}
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">
                    Email Address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField(
                        "email",
                        event.target.value
                      )
                    }
                    placeholder="driver@example.com"
                    disabled={loading}
                    autoComplete="email"
                    required
                  />
                </div>

                {/* AGE: MINIMUM 18, MAXIMUM 100 */}

                <div className="form-group">
                  <label htmlFor="age">
                    Age
                  </label>

                  <input
                    id="age"
                    type="number"
                    min="18"
                    max="100"
                    step="1"
                    value={form.age}
                    onChange={(event) =>
                      updateField(
                        "age",
                        event.target.value
                      )
                    }
                    placeholder="e.g. 32"
                    disabled={loading}
                    required
                  />

                  <div className="field-help">
                    Driver must be between 18 and 100 years old.
                  </div>
                </div>

                {/* PHONE NUMBER */}

                <div className="form-group">
                  <label htmlFor="phone">
                    Phone Number
                  </label>

                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(event) =>
                      updateField(
                        "phone",
                        event.target.value
                      )
                    }
                    placeholder="+91 XXXXX XXXXX"
                    disabled={loading}
                    autoComplete="tel"
                    required
                  />

                  <div className="field-help">
                    Enter a valid 10-digit Indian mobile number.
                  </div>
                </div>

                
<div className="form-group">
  <label htmlFor="driving_experience">
    Driving Experience
  </label>

  <select
    id="driving_experience"
    value={form.driving_experience}
    onChange={(event) =>
      updateField(
        "driving_experience",
        event.target.value
      )
    }
    disabled={loading}
    required
  >
    <option value="">
      Select your experience
    </option>

    <option value="Less than 1 year">
      Less than 1 year
    </option>

    <option value="1–3 years">
      1–3 years
    </option>

    <option value="3–5 years">
      3–5 years
    </option>

    <option value="5–10 years">
      5–10 years
    </option>

    <option value="10+ years">
      10+ years
    </option>
  </select>
</div>


              </div>
            </div>

            {/* LICENSE INFORMATION */}

            <div className="form-section">
              <div className="form-section-title">
                License Information
              </div>

              <div className="form-grid">

                <div className="form-group">
                  <label htmlFor="license_valid_from">
                    License Valid From
                  </label>

                  <input
                    id="license_valid_from"
                    type="date"
                    value={form.license_valid_from}
                    max={
                      form.license_expiry_date ||
                      undefined
                    }
                    onChange={(event) =>
                      updateField(
                        "license_valid_from",
                        event.target.value
                      )
                    }
                    disabled={loading}
                    required
                  />

                  <div className="field-help">
                    Select the date from the calendar.
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="license_expiry_date">
                    License Expiry Date
                  </label>

                  <input
                    id="license_expiry_date"
                    type="date"
                    value={form.license_expiry_date}
                    min={
                      form.license_valid_from
                        ? getNextDate(
                            form.license_valid_from
                          )
                        : undefined
                    }
                    onChange={(event) =>
                      updateField(
                        "license_expiry_date",
                        event.target.value
                      )
                    }
                    disabled={loading}
                    required
                  />

                  <div className="field-help">
                    Choose an expiry date after the valid-from date.
                  </div>
                </div>

              </div>
            </div>

            {/* VEHICLE INFORMATION */}

            <div className="form-section">
              <div className="form-section-title">
                Vehicle Information
              </div>

              <div className="form-grid">

                <div className="form-group">
                  <label htmlFor="vehicle">
                    Vehicle
                  </label>

                  <input
                    id="vehicle"
                    type="text"
                    value={form.vehicle}
                    onChange={(event) =>
                      updateField(
                        "vehicle",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Toyota Innova"
                    disabled={loading}
                    required
                  />

                  <div className="field-help">
                    Vehicle make and model
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="vehicle_registration">
                    Vehicle Registration
                  </label>

                  <input
                    id="vehicle_registration"
                    type="text"
                    value={form.vehicle_registration}
                    onChange={(event) =>
                      updateField(
                        "vehicle_registration",
                        event.target.value.toUpperCase()
                      )
                    }
                    placeholder="e.g. TN 69 AB 1234"
                    disabled={loading}
                    required
                  />

                  <div className="field-help">
                    Registration number assigned to this vehicle
                  </div>
                </div>

              </div>
            </div>

            {/* BUTTONS */}

            <div className="form-footer">
              <button
                type="button"
                className="cancel-button"
                onClick={() =>
                  navigate(
                    "/admin/dashboard?section=contact"
                  )
                }
                disabled={loading}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                <CheckIcon />

                {loading
                  ? "Adding Driver..."
                  : "Add Driver to Fleet"}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   DATE HELPER
   Returns the next calendar date in YYYY-MM-DD format.
========================================================= */

function getNextDate(dateString: string): string {
  const [year, month, day] = dateString
    .split("-")
    .map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + 1)
  );

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export default AdminAddDriver;
