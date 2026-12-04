import { useEffect, useState } from "react";
import type { FormEvent } from "react";

interface TrustedPersonData {
  name: string;
  email: string;
  phone: string;
  relationship: string;
  enabled: boolean;
  escalationSeconds: number;
  alertMethod: "admin_dashboard";
}

interface AdminProfile {
  id?: number;
  email: string;
  fullName: string;
  companyName: string;
  phone: string;
  address: string;
}

interface TrustedPersonProps {
  onComplete: () => void;
  onBack: () => void;
}

const API_BASE_URL = "http://127.0.0.1:8000";

const STORAGE_KEY = "driveguard_emergency_contact";

const ADMIN_STORAGE_KEY =
  "driveguard_emergency_admin";

const ADMIN_NAME_STORAGE_KEY =
  "driveguard_emergency_admin_name";

const ADMIN_EMAIL_STORAGE_KEY =
  "driveguard_emergency_admin_email";

const ADMIN_ID_STORAGE_KEY =
  "driveguard_admin_user_id";

function readJson<T>(key: string): T | null {
  try {
    const value = localStorage.getItem(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function TrustedPerson({
  onComplete,
  onBack,
}: TrustedPersonProps) {
  // =========================================================
  // ADMIN SEARCH
  // =========================================================

  const [adminUsername, setAdminUsername] =
    useState(() => {
      return (
        localStorage.getItem(
          ADMIN_NAME_STORAGE_KEY,
        ) || ""
      );
    });

  const [adminEmail, setAdminEmail] =
    useState(() => {
      return (
        localStorage.getItem(
          ADMIN_EMAIL_STORAGE_KEY,
        ) || ""
      );
    });

  const [foundAdmin, setFoundAdmin] =
    useState<AdminProfile | null>(() => {
      return readJson<AdminProfile>(
        ADMIN_STORAGE_KEY,
      );
    });

  const [searching, setSearching] =
    useState(false);

  const [searchError, setSearchError] =
    useState("");

  // =========================================================
  // EMERGENCY SETTINGS
  // =========================================================

  const savedContact =
    readJson<Partial<TrustedPersonData>>(
      STORAGE_KEY,
    );

  const [enabled, setEnabled] = useState(
    savedContact?.enabled ?? true,
  );

  const [escalationSeconds, setEscalationSeconds] =
    useState(
      savedContact?.escalationSeconds || 30,
    );

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [showSuccess, setShowSuccess] =
    useState(false);

  // =========================================================
  // RESTORE SAVED PAGE STATE
  // =========================================================

  useEffect(() => {
    const savedContact =
      readJson<Partial<TrustedPersonData>>(
        STORAGE_KEY,
      );

    if (savedContact) {
      if (
        typeof savedContact.enabled ===
        "boolean"
      ) {
        setEnabled(savedContact.enabled);
      }

      if (
        typeof savedContact.escalationSeconds ===
        "number"
      ) {
        setEscalationSeconds(
          savedContact.escalationSeconds,
        );
      }
    }

    const savedAdmin =
      readJson<AdminProfile>(
        ADMIN_STORAGE_KEY,
      );

    if (
      savedAdmin &&
      savedAdmin.email &&
      savedAdmin.fullName
    ) {
      setFoundAdmin(savedAdmin);

      setAdminUsername(
        savedAdmin.fullName,
      );

      setAdminEmail(
        savedAdmin.email,
      );
    }
  }, []);

  // =========================================================
  // PERSIST ADMIN SEARCH FIELDS
  // =========================================================

  useEffect(() => {
    if (adminUsername.trim()) {
      localStorage.setItem(
        ADMIN_NAME_STORAGE_KEY,
        adminUsername,
      );
    } else {
      localStorage.removeItem(
        ADMIN_NAME_STORAGE_KEY,
      );
    }
  }, [adminUsername]);

  useEffect(() => {
    if (adminEmail.trim()) {
      localStorage.setItem(
        ADMIN_EMAIL_STORAGE_KEY,
        adminEmail,
      );
    } else {
      localStorage.removeItem(
        ADMIN_EMAIL_STORAGE_KEY,
      );
    }
  }, [adminEmail]);

  // =========================================================
  // SAVE ADMIN PROFILE LOCALLY
  // =========================================================

  const persistAdminProfile = (
    admin: AdminProfile,
  ) => {
    localStorage.setItem(
      ADMIN_STORAGE_KEY,
      JSON.stringify(admin),
    );

    localStorage.setItem(
      ADMIN_NAME_STORAGE_KEY,
      admin.fullName,
    );

    localStorage.setItem(
      ADMIN_EMAIL_STORAGE_KEY,
      admin.email,
    );

    if (admin.id) {
      localStorage.setItem(
        ADMIN_ID_STORAGE_KEY,
        String(admin.id),
      );
    }
  };

  // =========================================================
  // FIND ADMIN
  // =========================================================

  const handleFindAdmin = async () => {
    setSearchError("");
    setError("");
    setFoundAdmin(null);

    const username =
      adminUsername.trim();

    const email =
      adminEmail.trim().toLowerCase();

    if (!username) {
      setSearchError(
        "Please enter the Fleet Admin name.",
      );
      return;
    }

    if (!email) {
      setSearchError(
        "Please enter the Fleet Admin email.",
      );
      return;
    }

    setSearching(true);

    try {
      const query = new URLSearchParams({
        email,
        full_name: username,
      });

      const response = await fetch(
        `${API_BASE_URL}/admin/find?${query.toString()}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        },
      );

      let data: unknown = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        let message =
          "We couldn't find a Fleet Admin with those details.";

        if (
          typeof data === "object" &&
          data !== null &&
          "detail" in data &&
          typeof (
            data as {
              detail?: unknown;
            }
          ).detail === "string"
        ) {
          message = (
            data as {
              detail: string;
            }
          ).detail;
        }

        throw new Error(message);
      }

      if (
        typeof data !== "object" ||
        data === null
      ) {
        throw new Error(
          "The Fleet Admin response was invalid.",
        );
      }

      const adminData = data as {
        id?: number;
        email?: string;
        full_name?: string;
        company_name?: string;
        phone?: string;
        address?: string;
      };

      if (
        !adminData.email ||
        !adminData.full_name
      ) {
        throw new Error(
          "The Fleet Admin profile is incomplete.",
        );
      }

      const admin: AdminProfile = {
        id: adminData.id,
        email: adminData.email
          .trim()
          .toLowerCase(),
        fullName:
          adminData.full_name.trim(),
        companyName:
          adminData.company_name?.trim() ||
          "",
        phone:
          adminData.phone?.trim() ||
          "",
        address:
          adminData.address?.trim() ||
          "",
      };

      setFoundAdmin(admin);

      // Save immediately so the admin
      // remains available after refresh.
      persistAdminProfile(admin);

      setAdminUsername(
        admin.fullName,
      );

      setAdminEmail(
        admin.email,
      );
    } catch (searchException) {
      setSearchError(
        searchException instanceof Error
          ? searchException.message
          : "Unable to find the Fleet Admin. Please try again.",
      );
    } finally {
      setSearching(false);
    }
  };

  // =========================================================
  // SAVE TRUSTED PERSON / EMERGENCY CONFIGURATION
  // =========================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");

    if (!foundAdmin) {
      setError(
        "Please find and confirm a Fleet Admin before continuing.",
      );
      return;
    }

    /*
     * Store the narrowed value in a local constant.
     *
     * This prevents TypeScript errors such as:
     * "'foundAdmin' is possibly 'null'"
     */
    const admin = foundAdmin;

    const userId =
      localStorage.getItem(
        "driveguard_user_id",
      );

    if (!userId) {
      setError(
        "Your driver login session could not be found. Please sign in again.",
      );
      return;
    }

    const numericUserId =
      Number(userId);

    if (
      !Number.isFinite(
        numericUserId,
      ) ||
      numericUserId <= 0
    ) {
      setError(
        "Your driver login session is invalid. Please sign in again.",
      );
      return;
    }

    setLoading(true);

    try {
      // =====================================================
      // SAVE TO BACKEND
      // =====================================================

      const response = await fetch(
        `${API_BASE_URL}/trusted-person`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
            Accept: "application/json",
          },

          body: JSON.stringify({
            user_id:
              numericUserId,

            name:
              admin.fullName,

            email:
              admin.email
                .trim()
                .toLowerCase(),

            phone:
              admin.phone,

            relationship:
              "Fleet Administrator",

            enabled,

            escalation_seconds:
              escalationSeconds,

            /*
             * Dashboard-only emergency routing.
             * No SMS, phone call or Exotel.
             */
            alert_method:
              "admin_dashboard",
          }),
        },
      );

      let data: unknown = null;

      try {
        data =
          await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        let message =
          "Unable to save the Fleet Admin.";

        if (
          typeof data === "object" &&
          data !== null &&
          "detail" in data &&
          typeof (
            data as {
              detail?: unknown;
            }
          ).detail === "string"
        ) {
          message = (
            data as {
              detail: string;
            }
          ).detail;
        }

        throw new Error(message);
      }

      // =====================================================
      // SAVE LOCAL CONFIGURATION
      // =====================================================

      const trustedPersonData:
        TrustedPersonData = {
        name:
          admin.fullName,

        email:
          admin.email
            .trim()
            .toLowerCase(),

        phone:
          admin.phone,

        relationship:
          "Fleet Administrator",

        enabled,

        escalationSeconds,

        alertMethod:
          "admin_dashboard",
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(
          trustedPersonData,
        ),
      );

      // Keep admin profile available
      // throughout the application.
      persistAdminProfile(admin);

      localStorage.setItem(
        "driveguard_emergency_admin",
        JSON.stringify(admin),
      );

      localStorage.setItem(
        "driveguard_emergency_admin_email",
        admin.email,
      );

      localStorage.setItem(
        "driveguard_emergency_admin_name",
        admin.fullName,
      );

      localStorage.setItem(
        "driveguard_emergency_alert_method",
        "admin_dashboard",
      );

      localStorage.setItem(
        "driveguard_emergency_enabled",
        String(enabled),
      );

      localStorage.setItem(
        "driveguard_emergency_escalation_seconds",
        String(
          escalationSeconds,
        ),
      );

      // =====================================================
      // SUCCESS
      // =====================================================

      setLoading(false);

      setShowSuccess(true);

      /*
       * Give the user time to see the
       * successful dashboard setup message.
       */
      window.setTimeout(() => {
        onComplete();
      }, 1800);
    } catch (submitError) {
      setLoading(false);

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to save emergency configuration.",
      );
    }
  };

  // =========================================================
  // SUCCESS SCREEN
  // =========================================================

  if (showSuccess) {
    return (
      <>
        <style>{`
          .success-page {
            min-height: 100vh;
            background:
              radial-gradient(
                circle at 50% 0%,
                rgba(37, 99, 235, 0.18),
                transparent 42%
              ),
              #08111f;

            color: #f8fafc;

            display: flex;
            align-items: center;
            justify-content: center;

            padding: 24px;
            box-sizing: border-box;
          }

          .success-card {
            width: 100%;
            max-width: 520px;

            background:
              rgba(15, 27, 47, 0.96);

            border:
              1px solid
              rgba(34, 197, 94, 0.35);

            border-radius: 16px;

            padding: 38px 30px;

            text-align: center;

            box-sizing: border-box;

            box-shadow:
              0 25px 70px
              rgba(0, 0, 0, 0.35);
          }

          .success-icon {
            width: 70px;
            height: 70px;

            margin:
              0 auto 20px;

            border-radius: 50%;

            display: flex;
            align-items: center;
            justify-content: center;

            background:
              rgba(34, 197, 94, 0.12);

            border:
              1px solid
              rgba(34, 197, 94, 0.45);

            color: #4ade80;

            font-size: 30px;
            font-weight: 900;
          }

          .success-eyebrow {
            color: #4ade80;

            font-size: 9px;
            font-weight: 800;

            letter-spacing: 1.5px;

            margin-bottom: 9px;
          }

          .success-title {
            margin: 0;

            font-size: 25px;

            line-height: 1.2;

            font-weight: 800;
          }

          .success-description {
            margin:
              12px auto 0;

            max-width: 420px;

            color: #94a3b8;

            font-size: 11px;

            line-height: 1.7;
          }

          .success-admin {
            margin-top: 22px;

            padding: 14px;

            border-radius: 9px;

            background:
              rgba(2, 6, 23, 0.35);

            border:
              1px solid #20304a;
          }

          .success-admin-label {
            color: #64748b;

            font-size: 7px;

            text-transform:
              uppercase;

            letter-spacing: 1px;

            margin-bottom: 5px;
          }

          .success-admin-name {
            color: #e2e8f0;

            font-size: 11px;

            font-weight: 800;
          }

          .success-admin-email {
            color: #60a5fa;

            font-size: 9px;

            margin-top: 4px;
          }

          .success-loading {
            margin-top: 20px;

            color: #64748b;

            font-size: 8px;
          }
        `}</style>

        <div className="success-page">
          <div className="success-card">

            <div className="success-icon">
              ✓
            </div>

            <div className="success-eyebrow">
              DRIVEGUARD AI
            </div>

            <h1 className="success-title">
              Dashboard Setup Completed
              Successfully
            </h1>

            <p className="success-description">
              Your emergency configuration
              has been registered successfully.
              Critical driver safety alerts will
              now be routed to the Fleet Admin
              Dashboard.
            </p>

            <div className="success-admin">

              <div className="success-admin-label">
                Fleet Administrator
              </div>

              <div className="success-admin-name">
  {foundAdmin?.fullName}
</div>

<div className="success-admin-email">
  {foundAdmin?.email}
</div>

            </div>

            <div className="success-loading">
              Opening your Driver Dashboard...
            </div>

          </div>
        </div>
      </>
    );
  }

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <>
      <style>{`
        .trusted-page {
          min-height: 100vh;

          background:
            radial-gradient(
              circle at 50% -20%,
              rgba(37, 99, 235, 0.10),
              transparent 40%
            ),
            #08111f;

          color: #f8fafc;

          padding: 32px 24px;

          box-sizing: border-box;
        }

        .trusted-shell {
          width: 100%;

          max-width: 720px;

          margin: 0 auto;
        }

        .trusted-top {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          margin-bottom: 38px;
        }

        .trusted-brand {
          display: flex;

          align-items: center;

          gap: 12px;
        }

        .trusted-logo {
          width: 34px;
          height: 34px;

          border-radius: 9px;

          background:
            linear-gradient(
              135deg,
              #1d4ed8,
              #0ea5e9
            );

          display: flex;

          align-items: center;
          justify-content: center;

          font-size: 12px;

          font-weight: 800;

          box-shadow:
            0 8px 24px
            rgba(37, 99, 235, 0.25);
        }

        .trusted-brand-title {
          font-size: 8px;

          letter-spacing: 2px;

          font-weight: 800;

          color: #dbeafe;
        }

        .trusted-brand-subtitle {
          margin-top: 3px;

          font-size: 7px;

          letter-spacing: 1.7px;

          color: #64748b;
        }

        .trusted-progress {
          display: flex;

          align-items: center;

          gap: 7px;
        }

        .progress-dot {
          width: 18px;
          height: 18px;

          border:
            1px solid #1e9bcf;

          border-radius: 50%;

          display: flex;

          align-items: center;
          justify-content: center;

          font-size: 9px;

          color: #67e8f9;
        }

        .progress-dot.active {
          background: #2563eb;

          border-color:
            #3b82f6;

          color: white;
        }

        .progress-line {
          width: 17px;
          height: 1px;

          background: #155e75;
        }

        .trusted-eyebrow {
          color: #38bdf8;

          font-size: 9px;

          font-weight: 800;

          letter-spacing: 1.3px;

          margin-bottom: 7px;
        }

        .trusted-title {
          font-size: 25px;

          line-height: 1.2;

          margin: 0;

          font-weight: 800;
        }

        .trusted-description {
          color: #94a3b8;

          font-size: 11px;

          line-height: 1.7;

          margin:
            9px 0 24px;

          max-width: 650px;
        }

        .trusted-card {
          background:
            rgba(15, 27, 47, 0.92);

          border:
            1px solid #1e293b;

          border-radius: 10px;

          padding: 18px;

          margin-bottom: 15px;

          box-sizing: border-box;
        }

        .trusted-card-header {
          margin-bottom: 17px;
        }

        .trusted-card-title {
          font-size: 12px;

          font-weight: 800;

          color: #f8fafc;
        }

        .trusted-card-subtitle {
          display: block;

          margin-top: 5px;

          font-size: 9px;

          color: #64748b;

          line-height: 1.5;
        }

        .admin-search-grid {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 12px;
        }

        .trusted-field {
          display: flex;

          flex-direction: column;

          gap: 7px;
        }

        .trusted-field label {
          color: #94a3b8;

          font-size: 8px;

          font-weight: 800;

          letter-spacing: 1px;

          text-transform:
            uppercase;
        }

        .trusted-field input,
        .trusted-field select {
          width: 100%;

          height: 44px;

          box-sizing:
            border-box;

          border:
            1px solid #263750;

          border-radius: 8px;

          background: #071225;

          color: #f8fafc;

          padding: 0 13px;

          outline: none;

          font-size: 11px;
        }

        .trusted-field input:focus,
        .trusted-field select:focus {
          border-color:
            #2563eb;

          box-shadow:
            0 0 0 3px
            rgba(37, 99, 235, 0.10);
        }

        .find-admin-button {
          margin-top: 14px;

          width: 100%;

          height: 43px;

          border: 0;

          border-radius: 8px;

          background: #2563eb;

          color: white;

          font-size: 11px;

          font-weight: 800;

          cursor: pointer;
        }

        .find-admin-button:hover {
          background: #1d4ed8;
        }

        .find-admin-button:disabled {
          opacity: 0.6;

          cursor: not-allowed;
        }

        .search-error,
        .form-error {
          margin-top: 12px;

          border:
            1px solid
            rgba(239, 68, 68, 0.35);

          background:
            rgba(127, 29, 29, 0.18);

          color: #fca5a5;

          border-radius: 8px;

          padding: 11px 12px;

          font-size: 10px;

          line-height: 1.5;
        }

        .admin-found {
          margin-top: 16px;

          border:
            1px solid
            rgba(34, 197, 94, 0.45);

          background:
            linear-gradient(
              135deg,
              rgba(15, 55, 42, 0.55),
              rgba(8, 28, 35, 0.75)
            );

          border-radius: 10px;

          padding: 15px;
        }

        .admin-found-header {
          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 10px;

          margin-bottom: 14px;
        }

        .admin-found-title {
          display: flex;

          align-items: center;

          gap: 10px;
        }

        .admin-avatar {
          width: 34px;
          height: 34px;

          border-radius: 9px;

          background: #123c6f;

          color: #60a5fa;

          display: flex;

          align-items: center;
          justify-content: center;

          font-weight: 800;

          font-size: 12px;
        }

        .admin-found-name {
          font-size: 12px;

          font-weight: 800;
        }

        .admin-found-role {
          margin-top: 3px;

          font-size: 8px;

          color: #94a3b8;
        }

        .admin-status {
          padding: 5px 8px;

          border-radius: 5px;

          border:
            1px solid
            rgba(34, 197, 94, 0.35);

          background:
            rgba(34, 197, 94, 0.10);

          color: #4ade80;

          font-size: 7px;

          font-weight: 800;

          letter-spacing: 0.6px;

          white-space:
            nowrap;
        }

        .admin-details {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 8px;
        }

        .admin-detail {
          background:
            rgba(2, 6, 23, 0.35);

          border:
            1px solid #20304a;

          border-radius: 7px;

          padding: 10px;
        }

        .admin-detail.full {
          grid-column:
            1 / -1;
        }

        .admin-detail-label {
          display: block;

          color: #64748b;

          font-size: 7px;

          text-transform:
            uppercase;

          letter-spacing: 0.8px;

          margin-bottom: 5px;
        }

        .admin-detail-value {
          display: block;

          color: #e2e8f0;

          font-size: 10px;

          font-weight: 700;

          word-break:
            break-word;
        }

        .verified-message {
          margin-top: 12px;

          color: #86efac;

          font-size: 9px;

          line-height: 1.5;
        }

        .emergency-option {
          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 15px;

          border:
            1px solid #263750;

          background: #0a1528;

          border-radius: 8px;

          padding: 13px;
        }

        .emergency-option strong {
          display: block;

          font-size: 10px;

          color: #e2e8f0;
        }

        .emergency-option span {
          display: block;

          margin-top: 4px;

          color: #64748b;

          font-size: 8px;

          line-height: 1.4;
        }

        .toggle {
          position: relative;

          width: 42px;

          height: 23px;

          flex: 0 0 auto;
        }

        .toggle input {
          opacity: 0;

          width: 0;

          height: 0;
        }

        .toggle-track {
          position: absolute;

          inset: 0;

          background: #334155;

          border-radius: 20px;

          cursor: pointer;

          transition: 0.2s;
        }

        .toggle-track::before {
          content: "";

          position: absolute;

          width: 17px;

          height: 17px;

          left: 3px;

          top: 3px;

          background: white;

          border-radius: 50%;

          transition: 0.2s;
        }

        .toggle input:checked
          + .toggle-track {
          background: #2563eb;
        }

        .toggle input:checked
          + .toggle-track::before {
          transform:
            translateX(19px);
        }

        .delay-wrap {
          margin-top: 13px;
        }

        .routing-card {
          margin-top: 13px;

          border:
            1px solid #173c70;

          background: #0a1730;

          border-radius: 8px;

          padding: 14px;
        }

        .routing-title {
          display: flex;

          align-items: center;

          gap: 8px;

          color: #dbeafe;

          font-size: 10px;

          font-weight: 800;
        }

        .routing-icon {
          width: 23px;

          height: 23px;

          border-radius: 6px;

          background: #123a75;

          color: #60a5fa;

          display: flex;

          align-items: center;

          justify-content: center;

          font-size: 11px;
        }

        .routing-card p {
          margin: 10px 0 0;

          color: #7890ae;

          font-size: 8px;

          line-height: 1.6;
        }

        .routing-status {
          display: inline-flex;

          align-items: center;

          gap: 6px;

          margin-top: 10px;

          padding: 5px 8px;

          border-radius: 5px;

          border:
            1px solid
            rgba(34, 197, 94, 0.25);

          background:
            rgba(34, 197, 94, 0.08);

          color: #4ade80;

          font-size: 7px;

          font-weight: 800;

          letter-spacing: 0.5px;
        }

        .routing-dot {
          width: 6px;

          height: 6px;

          border-radius: 50%;

          background: #22c55e;
        }

        .trusted-actions {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          gap: 12px;

          margin-top: 20px;
        }

        .back-button,
        .continue-button {
          height: 42px;

          border-radius: 7px;

          padding: 0 17px;

          font-size: 10px;

          font-weight: 800;

          cursor: pointer;
        }

        .back-button {
          border:
            1px solid #334155;

          background:
            transparent;

          color: #cbd5e1;
        }

        .continue-button {
          border: 0;

          background:
            linear-gradient(
              90deg,
              #2563eb,
              #0ea5e9
            );

          color: white;

          min-width: 170px;

          box-shadow:
            0 8px 20px
            rgba(37, 99, 235, 0.18);
        }

        .continue-button:disabled,
        .back-button:disabled {
          opacity: 0.55;

          cursor:
            not-allowed;
        }

        .trusted-note {
          margin-top: 16px;

          display: flex;

          gap: 9px;

          color: #64748b;

          font-size: 8px;

          line-height: 1.6;
        }

        .trusted-note-mark {
          width: 16px;

          height: 16px;

          border:
            1px solid #334155;

          border-radius: 50%;

          display: flex;

          align-items: center;

          justify-content: center;

          flex: 0 0 auto;
        }

        @media (max-width: 620px) {
          .trusted-page {
            padding:
              24px 16px;
          }

          .trusted-progress {
            display: none;
          }

          .admin-search-grid,
          .admin-details {
            grid-template-columns:
              1fr;
          }

          .admin-detail.full {
            grid-column:
              auto;
          }

          .trusted-actions {
            flex-direction:
              column-reverse;

            align-items:
              stretch;
          }

          .back-button,
          .continue-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="trusted-page">
        <div className="trusted-shell">

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="trusted-top">

            <div className="trusted-brand">

              <div className="trusted-logo">
                DG
              </div>

              <div>

                <div className="trusted-brand-title">
                  DriveGuard AI
                </div>

                <div className="trusted-brand-subtitle">
                  DRIVER SAFETY SETUP
                </div>

              </div>

            </div>

            <div className="trusted-progress">

              <div className="progress-dot">
                ✓
              </div>

              <div className="progress-line" />

              <div className="progress-dot">
                ✓
              </div>

              <div className="progress-line" />

              <div className="progress-dot active">
                3
              </div>

            </div>

          </div>

          {/* =================================================
              TITLE
          ================================================= */}

          <div className="trusted-eyebrow">
            EMERGENCY & SAFETY
          </div>

          <h1 className="trusted-title">
            Find your Fleet Admin
          </h1>

          <p className="trusted-description">
            Enter the Fleet Admin name and email
            registered with DriveGuard. We will use
            these details to find the administrator
            responsible for your emergency alerts.
          </p>

          <form onSubmit={handleSubmit}>

            {/* =================================================
                FIND ADMIN
            ================================================= */}

            <div className="trusted-card">

              <div className="trusted-card-header">

                <div className="trusted-card-title">
                  Find Registered Fleet Admin
                </div>

                <span className="trusted-card-subtitle">
                  The name and email must match the
                  administrator's registered account.
                </span>

              </div>

              <div className="admin-search-grid">

                <div className="trusted-field">

                  <label htmlFor="admin-username">
                    Admin Name
                  </label>

                  <input
                    id="admin-username"
                    type="text"
                    placeholder="Enter admin name"
                    value={adminUsername}
                    onChange={(event) => {
                      setAdminUsername(
                        event.target.value,
                      );

                      setFoundAdmin(null);

                      setSearchError("");
                    }}
                    disabled={
                      searching ||
                      loading
                    }
                    autoComplete="off"
                  />

                </div>

                <div className="trusted-field">

                  <label htmlFor="admin-email">
                    Admin Email
                  </label>

                  <input
                    id="admin-email"
                    type="email"
                    placeholder="admin@example.com"
                    value={adminEmail}
                    onChange={(event) => {
                      setAdminEmail(
                        event.target.value,
                      );

                      setFoundAdmin(null);

                      setSearchError("");
                    }}
                    disabled={
                      searching ||
                      loading
                    }
                    autoComplete="email"
                  />

                </div>

              </div>

              <button
                type="button"
                className="find-admin-button"
                onClick={handleFindAdmin}
                disabled={
                  searching ||
                  loading
                }
              >
                {searching
                  ? "Finding Fleet Admin..."
                  : "Find Fleet Admin"}
              </button>

              {searchError && (
                <div className="search-error">
                  {searchError}
                </div>
              )}

              {/* =================================================
                  ADMIN FOUND
              ================================================= */}

              {foundAdmin && (
                <div className="admin-found">

                  <div className="admin-found-header">

                    <div className="admin-found-title">

                      <div className="admin-avatar">
                        {foundAdmin.fullName
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div>

                        <div className="admin-found-name">
                          {foundAdmin.fullName}
                        </div>

                        <div className="admin-found-role">
                          Fleet Administrator
                        </div>

                      </div>

                    </div>

                    <div className="admin-status">
                      ADMIN FOUND
                    </div>

                  </div>

                  <div className="admin-details">

                    <div className="admin-detail">

                      <span className="admin-detail-label">
                        Admin Name
                      </span>

                      <span className="admin-detail-value">
                        {foundAdmin.fullName}
                      </span>

                    </div>

                    <div className="admin-detail">

                      <span className="admin-detail-label">
                        Fleet / Company
                      </span>

                      <span className="admin-detail-value">
                        {foundAdmin.companyName ||
                          "Not provided"}
                      </span>

                    </div>

                    <div className="admin-detail full">

                      <span className="admin-detail-label">
                        Registered Email
                      </span>

                      <span className="admin-detail-value">
                        {foundAdmin.email}
                      </span>

                    </div>

                    <div className="admin-detail">

                      <span className="admin-detail-label">
                        Admin Phone
                      </span>

                      <span className="admin-detail-value">
                        {foundAdmin.phone ||
                          "Not provided"}
                      </span>

                    </div>

                    <div className="admin-detail">

                      <span className="admin-detail-label">
                        Relationship
                      </span>

                      <span className="admin-detail-value">
                        Fleet Administrator
                      </span>

                    </div>

                    <div className="admin-detail full">

                      <span className="admin-detail-label">
                        Address
                      </span>

                      <span className="admin-detail-value">
                        {foundAdmin.address ||
                          "Not provided"}
                      </span>

                    </div>

                  </div>

                  <div className="verified-message">
                    ✓ This Fleet Admin was found using
                    the registered name and email.
                    Emergency alerts will be routed to
                    this administrator's DriveGuard
                    dashboard.
                  </div>

                </div>
              )}

            </div>

            {/* =================================================
                EMERGENCY SETTINGS
            ================================================= */}

            {foundAdmin && (
              <div className="trusted-card">

                <div className="trusted-card-header">

                  <div className="trusted-card-title">
                    Emergency Response
                  </div>

                  <span className="trusted-card-subtitle">
                    Choose when a critical driver
                    condition should be escalated to
                    the Fleet Admin.
                  </span>

                </div>

                <div className="emergency-option">

                  <div>

                    <strong>
                      Enable emergency alert escalation
                    </strong>

                    <span>
                      Send a critical safety alert to the
                      Fleet Admin Dashboard.
                    </span>

                  </div>

                  <label className="toggle">

                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(event) =>
                        setEnabled(
                          event.target.checked,
                        )
                      }
                      disabled={loading}
                    />

                    <span className="toggle-track" />

                  </label>

                </div>

                {enabled && (
                  <>
                    <div className="delay-wrap">

                      <div className="trusted-field">

                        <label htmlFor="escalation-delay">
                          Escalation Delay
                        </label>

                        <select
                          id="escalation-delay"
                          value={
                            escalationSeconds
                          }
                          onChange={(event) =>
                            setEscalationSeconds(
                              Number(
                                event.target.value,
                              ),
                            )
                          }
                          disabled={loading}
                        >

                          <option value={15}>
                            15 seconds
                          </option>

                          <option value={30}>
                            30 seconds
                          </option>

                          <option value={60}>
                            60 seconds
                          </option>

                          <option value={90}>
                            90 seconds
                          </option>

                          <option value={120}>
                            120 seconds
                          </option>

                        </select>

                      </div>

                    </div>

                    <div className="routing-card">

                      <div className="routing-title">

                        <div className="routing-icon">
                          ✓
                        </div>

                        Fleet Admin Dashboard

                      </div>

                      <p>
                        If the driver remains critically
                        drowsy for the selected duration,
                        DriveGuard creates an emergency
                        event for the Fleet Admin. The
                        alert can include the driver,
                        vehicle, emergency reason and
                        available location information.
                      </p>

                      <div className="routing-status">

                        <span className="routing-dot" />

                        IN-APP ADMIN ALERT ACTIVE

                      </div>

                    </div>
                  </>
                )}

                {error && (
                  <div className="form-error">
                    {error}
                  </div>
                )}

              </div>
            )}

            {/* =================================================
                ACTIONS
            ================================================= */}

            <div className="trusted-actions">

              <button
                type="button"
                className="back-button"
                onClick={onBack}
                disabled={loading}
              >
                ← Back
              </button>

              <button
                type="submit"
                className="continue-button"
                disabled={
                  loading ||
                  !foundAdmin
                }
              >
                {loading
                  ? "Saving..."
                  : "Save & Continue →"}
              </button>

            </div>

          </form>

          {/* =================================================
              NOTE
          ================================================= */}

          <div className="trusted-note">

            <span className="trusted-note-mark">
              i
            </span>

            <span>
              DriveGuard uses the Fleet Admin Dashboard
              for emergency notifications. No SMS,
              phone call or Exotel service is used.
            </span>

          </div>

        </div>
      </div>
    </>
  );
}

export default TrustedPerson;