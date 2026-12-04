import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

const API = "http://127.0.0.1:8000";
const EXPIRING_SOON_DAYS = 30;

type LicenceSubmission = {
  user_id: number;
  name?: string;
  email?: string;
  phone?: string;
  license_valid_from?: string | null;
  license_expiry_date?: string | null;
  expiry_status?: string;
  verification_status?: string;
  rejection_reason?: string | null;
  document_url?: string;
};

function getExpiryInfo(expiryDate?: string | null) {
  if (!expiryDate) {
    return {
      label: "Date missing",
      className: "unknown",
      message: "Expiry date not provided",
    };
  }

  const date = new Date(`${expiryDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return {
      label: "Check date",
      className: "unknown",
      message: "Expiry date could not be read",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((date.getTime() - today.getTime()) / 86400000);

  if (days < 0) {
    return {
      label: "Expired",
      className: "expired",
      message: `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`,
    };
  }
  if (days === 0) {
    return {
      label: "Expires today",
      className: "expiring",
      message: "Renewal required today",
    };
  }
  if (days <= EXPIRING_SOON_DAYS) {
    return {
      label: "Expiring soon",
      className: "expiring",
      message: `Expires in ${days} day${days === 1 ? "" : "s"}`,
    };
  }
  return {
    label: "Valid",
    className: "valid",
    message: `${days} days remaining`,
  };
}

function getInitials(value: string) {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "AD";
}

export default function AdminLicenseCheck() {
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState<LicenceSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [adminId, setAdminId] = useState(
    localStorage.getItem("driveguard_admin_user_id") ||
      localStorage.getItem("driveguard_user_id") ||
      localStorage.getItem("user_id") ||
      ""
  );
  const [reason, setReason] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");

  const adminName =
    localStorage.getItem("driveguard_admin_name") || "Administrator";
  const adminCompany =
    localStorage.getItem("driveguard_admin_company") || "Fleet administration";

  const loadSubmissions = useCallback(async () => {
    const currentId = (
      localStorage.getItem("driveguard_admin_user_id") ||
      localStorage.getItem("driveguard_user_id") ||
      localStorage.getItem("user_id") ||
      adminId
    ).trim();

    if (!currentId) {
      setError(
        "Administrator ID was not found. Please sign in again and ensure the login flow saves the authenticated user ID."
      );
      setLoading(false);
      return;
    }

    setAdminId(currentId);
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/license/admin/submissions?admin_user_id=${encodeURIComponent(currentId)}`,
        { headers: { Accept: "application/json" } }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.detail || "Could not load licence submissions.");
      }

      setSubmissions(
        Array.isArray(data) ? data : Array.isArray(data.submissions) ? data.submissions : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const reviewLicence = async (
    userId: number,
    status: "approved" | "rejected"
  ) => {
    const rejectionReason = reason[userId]?.trim() || "";

    if (status === "rejected" && !rejectionReason) {
      setError("Enter a reason before rejecting this licence.");
      return;
    }
    if (
      !window.confirm(
        `Are you sure you want to ${status} this driver's licence?`
      )
    ) {
      return;
    }

    setBusyId(userId);
    setError("");
    setMessage("");

    try {
      const params = new URLSearchParams({ admin_user_id: adminId, status });
      if (status === "rejected") params.set("reason", rejectionReason);

      const response = await fetch(
        `${API}/license/admin/review/${userId}?${params.toString()}`,
        { method: "PATCH", headers: { Accept: "application/json" } }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.detail || "Licence review failed.");
      }

      setMessage(data?.message || `Licence ${status} successfully.`);
      await loadSubmissions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not review this licence."
      );
    } finally {
      setBusyId(null);
    }
  };

  const openDocument = async (userId: number) => {
    try {
      const response = await fetch(
        `${API}/license/admin/document/${userId}?admin_user_id=${encodeURIComponent(adminId)}`,
        { headers: { Accept: "*/*" } }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.detail || "Could not open the licence document.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, "_blank", "noopener,noreferrer");

      if (!opened) {
        URL.revokeObjectURL(url);
        throw new Error(
          "Your browser blocked the document window. Allow pop-ups and try again."
        );
      }

      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open the document."
      );
    }
  };

  const formatDate = (value?: string | null) => {
    if (!value) return "—";
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-IN");
  };

  const statusClass = (value?: string) =>
    (value || "unknown").toLowerCase().replaceAll("_", "-").replaceAll(" ", "-");

  const pendingCount = submissions.filter(
    (item) => (item.verification_status || "").toLowerCase() === "pending"
  ).length;
  const expiredCount = submissions.filter(
    (item) => getExpiryInfo(item.license_expiry_date).className === "expired"
  ).length;
  const expiringCount = submissions.filter(
    (item) => getExpiryInfo(item.license_expiry_date).className === "expiring"
  ).length;

  const filtered = useMemo(
    () =>
      submissions.filter((item) => {
        const query = search.trim().toLowerCase();
        const matchesSearch =
          !query ||
          [item.name, item.email, item.phone, String(item.user_id)].some((value) =>
            (value || "").toLowerCase().includes(query)
          );
        const verification = (item.verification_status || "not submitted")
          .toLowerCase()
          .replaceAll("_", " ");
        const expiry = getExpiryInfo(item.license_expiry_date).className;

        return (
          matchesSearch &&
          (verificationFilter === "all" || verification === verificationFilter) &&
          (expiryFilter === "all" || expiry === expiryFilter)
        );
      }),
    [submissions, search, verificationFilter, expiryFilter]
  );

  return (
    <div className="license-admin-shell">
      <style>{`
        .license-admin-shell {
          --lic-border: #1d293b;
          min-height: 100vh;
          display: flex;
          color: #f4f7ff;
          background: radial-gradient(circle at 75% 0%, rgba(37, 99, 235, .10), transparent 34%), #070b14;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .license-admin-shell, .license-admin-shell * { box-sizing: border-box; }
        .license-admin-shell button, .license-admin-shell input, .license-admin-shell select, .license-admin-shell textarea { font: inherit; }
        .license-admin-shell button { transition: background .18s ease, border-color .18s ease, color .18s ease; }
        .license-admin-shell .license-sidebar {
          position: sticky; top: 0; flex: 0 0 250px; width: 250px; height: 100vh; min-height: 620px;
          display: flex; flex-direction: column; padding: 30px 16px 16px;
          background: #0b1120; border-right: 1px solid #202a3b;
        }
        .license-admin-shell .license-brand { display: flex; align-items: center; gap: 12px; padding: 5px 8px 24px; }
        .license-admin-shell .license-brand-mark {
          display: grid; place-items: center; flex: 0 0 41px; width: 41px; height: 41px; border-radius: 12px;
          color: #fff; font-size: 14px; font-weight: 900; background: linear-gradient(135deg,#367dff,#05b9d5);
        }
        .license-admin-shell .license-brand-name { color: #f8fafc; font-size: 19px; font-weight: 900; line-height: 1.15; letter-spacing: -.4px; }
        .license-admin-shell .license-brand-caption { margin-top: 5px; color: #7993b9; font-size: 9px; font-weight: 800; line-height: 1.6; letter-spacing: 1.8px; }
        .license-admin-shell .license-sidebar-label { margin: 18px 12px 12px; color: #667d9f; font-size: 9px; font-weight: 900; letter-spacing: 1.6px; }
        .license-admin-shell .license-nav { display: grid; gap: 6px; }
        .license-admin-shell .license-nav-item {
          display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 0 12px;
          border: 0; border-left: 3px solid transparent; border-radius: 11px; color: #93a5c0;
          background: transparent; font-size: 12px; font-weight: 750; text-align: left; cursor: pointer;
        }
        .license-admin-shell .license-nav-item:hover { color: #f8fafc; background: #111d31; }
        .license-admin-shell .license-nav-item.active { color: #fff; background: #122348; border-left-color: #3982ff; }
        .license-admin-shell .license-nav-icon { display: inline-grid; place-items: center; width: 20px; flex: 0 0 20px; font-size: 17px; }
        .license-admin-shell .license-sidebar-bottom { display: grid; gap: 10px; margin-top: auto; padding-top: 22px; }
        .license-admin-shell .license-profile-card { display: flex; align-items: center; gap: 10px; padding: 12px 10px; border: 1px solid var(--lic-border); border-radius: 12px; background: #0b1220; min-width: 0; }
        .license-admin-shell .license-profile-avatar { display: grid; place-items: center; flex: 0 0 38px; width: 38px; height: 38px; border-radius: 10px; background: #14294f; color: #91c2ff; font-size: 11px; font-weight: 900; }
        .license-admin-shell .license-profile-copy { min-width: 0; display: grid; gap: 4px; }
        .license-admin-shell .license-profile-copy strong { overflow: hidden; color: #edf4ff; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
        .license-admin-shell .license-profile-copy span { overflow: hidden; color: #7f96ba; font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
        .license-admin-shell .license-signout { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; border: 1px solid var(--lic-border); border-radius: 10px; color: #a4b4cc; background: transparent; font-size: 11px; font-weight: 750; cursor: pointer; }
        .license-admin-shell .license-signout:hover { color: #fff; border-color: #354761; background: #111b2b; }
        .license-admin-shell .license-main { flex: 1; min-width: 0; padding: 35px clamp(18px, 2.5vw, 40px) 42px; }
        .license-admin-shell .license-topbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 28px; }
        .license-admin-shell .license-overline { margin: 0; color: #7993b9; font-size: 9px; font-weight: 900; letter-spacing: 1.8px; }
        .license-admin-shell .license-topbar h1 { margin: 9px 0 8px; color: #f8fafc; font-size: clamp(25px,2.3vw,32px); font-weight: 900; letter-spacing: -.6px; }
        .license-admin-shell .license-subtitle { margin: 0; color: #8ca0bf; font-size: 12px; line-height: 1.6; }
        .license-admin-shell .license-top-actions { display: flex; align-items: center; gap: 9px; flex-shrink: 0; }
        .license-admin-shell .license-admin-chip, .license-admin-shell .license-refresh, .license-admin-shell .license-back-top { min-height: 43px; padding: 10px 12px; border: 1px solid #202b3e; border-radius: 11px; color: #c1cde0; background: #0c1424; }
        .license-admin-shell .license-admin-chip { display: flex; align-items: flex-start; gap: 9px; }
        .license-admin-shell .license-admin-chip strong, .license-admin-shell .license-admin-chip small { display: block; font-size: 10px; white-space: nowrap; }
        .license-admin-shell .license-admin-chip small { margin-top: 4px; color: #7f96ba; }
        .license-admin-shell .license-admin-dot { width: 8px; height: 8px; margin-top: 3px; border-radius: 50%; background: #34d399; }
        .license-admin-shell .license-refresh, .license-admin-shell .license-back-top { cursor: pointer; font-size: 11px; font-weight: 800; }
        .license-admin-shell .license-refresh { font-size: 19px; }
        .license-admin-shell .license-refresh:hover, .license-admin-shell .license-back-top:hover { border-color: #3982ff; color: #fff; }
        .license-admin-shell .license-refresh:disabled { opacity: .55; cursor: wait; }
        .license-admin-shell .license-expiry-alert { display: flex; align-items: center; gap: 14px; margin: 0 0 20px; padding: 15px 18px; border: 1px solid #74451d; border-radius: 14px; background: #21180f; }
        .license-admin-shell .license-expiry-alert-icon { display: grid; place-items: center; flex: 0 0 32px; height: 32px; border-radius: 10px; color: #fbbf24; background: #3b2915; font-weight: 900; }
        .license-admin-shell .license-expiry-alert-copy { flex: 1; min-width: 0; }
        .license-admin-shell .license-expiry-alert-copy strong { color: #ffdf9a; font-size: 12px; }
        .license-admin-shell .license-expiry-alert-copy p { margin: 5px 0 0; color: #c6a77a; font-size: 11px; line-height: 1.5; }
        .license-admin-shell .license-expiry-alert button { border: 1px solid #815321; border-radius: 9px; padding: 9px 12px; color: #ffdf9a; background: #302111; font-size: 10px; font-weight: 800; cursor: pointer; white-space: nowrap; }
        .license-admin-shell .license-expiry-alert button:hover { background: #432d15; }
        .license-admin-shell .license-stat-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 14px; margin-bottom: 20px; }
        .license-admin-shell .license-stat-card, .license-admin-shell .license-panel { border: 1px solid var(--lic-border); border-radius: 17px; background: #0b1220; }
        .license-admin-shell .license-stat-card { min-width: 0; padding: 19px; }
        .license-admin-shell .license-stat-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: #7993b9; font-size: 9px; font-weight: 900; letter-spacing: 1px; }
        .license-admin-shell .license-stat-card > strong { display: block; margin-top: 15px; color: #f8fafc; font-size: 30px; font-weight: 900; }
        .license-admin-shell .license-stat-card > p { margin: 7px 0 0; color: #7f96ba; font-size: 10px; line-height: 1.5; }
        .license-admin-shell .license-stat-icon { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; font-size: 16px; }
        .license-admin-shell .license-stat-icon.blue { color: #76aaff; background: #14294f; }
        .license-admin-shell .license-stat-icon.amber { color: #fbbf24; background: #302515; }
        .license-admin-shell .license-stat-icon.green { color: #34d399; background: #10332b; }
        .license-admin-shell .license-stat-icon.red { color: #fb7185; background: #3b1825; }
        .license-admin-shell .license-panel { overflow: hidden; }
        .license-admin-shell .license-panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 22px 24px; border-bottom: 1px solid #1b2638; }
        .license-admin-shell .license-panel-heading h2 { margin: 0; color: #f8fafc; font-size: 15px; }
        .license-admin-shell .license-panel-heading p { margin: 7px 0 0; color: #8ca0bf; font-size: 11px; }
        .license-admin-shell .license-attention-pill { display: inline-flex; align-items: center; gap: 7px; padding: 8px 11px; border-radius: 20px; font-size: 9px; font-weight: 900; white-space: nowrap; }
        .license-admin-shell .license-attention-pill > span { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
        .license-admin-shell .license-attention-pill.attention { color: #fbbf24; background: #302515; }
        .license-admin-shell .license-attention-pill.clear { color: #34d399; background: #10332b; }
        .license-admin-shell .license-panel-tools { display: flex; align-items: flex-end; gap: 13px; padding: 20px 24px; }
        .license-admin-shell .license-panel-intro { flex: 1; min-width: 180px; }
        .license-admin-shell .license-section-kicker { color: #7993b9; font-size: 9px; font-weight: 900; letter-spacing: 1.5px; }
        .license-admin-shell .license-panel-intro p { margin: 7px 0 0; color: #7f96ba; font-size: 10px; line-height: 1.5; }
        .license-admin-shell .license-admin-id, .license-admin-shell .license-search { display: grid; gap: 7px; min-width: 145px; color: #91a4c2; font-size: 10px; font-weight: 750; }
        .license-admin-shell .license-search { flex: 1; min-width: 190px; }
        .license-admin-shell .license-admin-id select, .license-admin-shell .license-search input, .license-admin-shell .license-review textarea { width: 100%; min-height: 38px; padding: 10px 11px; border: 1px solid #27354b; border-radius: 9px; color: #e5edf8; background: #080f1d; font-size: 11px; outline: none; }
        .license-admin-shell .license-admin-id select option { background: #080f1d; }
        .license-admin-shell .license-search input::placeholder, .license-admin-shell .license-review textarea::placeholder { color: #637895; }
        .license-admin-shell .license-admin-id select:focus, .license-admin-shell .license-search input:focus, .license-admin-shell .license-review textarea:focus { border-color: #3982ff; box-shadow: 0 0 0 3px #19315a; }
        .license-admin-shell .license-table-wrap { overflow: auto; margin: 0 20px 20px; border: 1px solid var(--lic-border); border-radius: 12px; }
        .license-admin-shell .license-table { width: 100%; min-width: 1080px; border-collapse: collapse; text-align: left; }
        .license-admin-shell .license-table th { padding: 13px 12px; color: #7993b9; background: #0e1728; font-size: 9px; letter-spacing: .07em; text-transform: uppercase; white-space: nowrap; }
        .license-admin-shell .license-table td { padding: 14px 12px; border-top: 1px solid #172337; color: #b2c0d6; font-size: 11px; vertical-align: top; }
        .license-admin-shell .license-table td strong, .license-admin-shell .license-table td small { display: block; }
        .license-admin-shell .license-table td strong { color: #edf4ff; }
        .license-admin-shell .license-table td small { margin-top: 5px; color: #7287a8; overflow-wrap: anywhere; line-height: 1.45; }
        .license-admin-shell .license-table tbody tr:hover { background: rgba(34, 52, 79, .22); }
        .license-admin-shell .license-row-expired { background: rgba(127,29,29,.12); }
        .license-admin-shell .license-date-warning { color: #fda4af !important; }
        .license-admin-shell .license-status { display: inline-block; padding: 5px 8px; border-radius: 20px; color: #a8b6cc; background: #1a2639; font-size: 9px; font-weight: 850; text-transform: capitalize; white-space: nowrap; }
        .license-admin-shell .license-status.approved, .license-admin-shell .license-status.valid { color: #6ee7b7; background: #10332b; }
        .license-admin-shell .license-status.pending, .license-admin-shell .license-status.expiring { color: #fcd34d; background: #302515; }
        .license-admin-shell .license-status.rejected, .license-admin-shell .license-status.expired, .license-admin-shell .license-status.invalid { color: #fda4af; background: #3b1825; }
        .license-admin-shell .license-status.not-submitted, .license-admin-shell .license-status.unknown { color: #a8b6cc; background: #1a2639; }
        .license-admin-shell .license-document-btn { padding: 0; border: 0; color: #75aaff; background: transparent; font-size: 11px; font-weight: 800; cursor: pointer; white-space: nowrap; }
        .license-admin-shell .license-document-btn:hover { text-decoration: underline; }
        .license-admin-shell .license-review { display: grid; gap: 8px; min-width: 175px; }
        .license-admin-shell .license-review textarea { min-height: 50px; resize: vertical; }
        .license-admin-shell .license-review-actions { display: flex; gap: 7px; }
        .license-admin-shell .license-approve, .license-admin-shell .license-reject { padding: 8px 10px; border: 0; border-radius: 8px; color: white; font-size: 10px; font-weight: 800; cursor: pointer; }
        .license-admin-shell .license-approve { background: #087b59; }
        .license-admin-shell .license-approve:hover { background: #09976d; }
        .license-admin-shell .license-reject { background: #a92d4a; }
        .license-admin-shell .license-reject:hover { background: #c43757; }
        .license-admin-shell .license-approve:disabled, .license-admin-shell .license-reject:disabled { opacity: .55; cursor: wait; }
        .license-admin-shell .license-reviewed { color: #7f96ba; }
        .license-admin-shell .license-reason { color: #fda4af !important; }
        .license-admin-shell .license-alert { margin: 0 24px 16px; padding: 12px 13px; border-radius: 9px; font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
        .license-admin-shell .license-alert.error { color: #fda4af; background: #29131d; border: 1px solid #572433; }
        .license-admin-shell .license-alert.success { color: #6ee7b7; background: #0d2824; border: 1px solid #175344; }
        .license-admin-shell .license-empty { display: grid; justify-items: center; gap: 10px; padding: 45px 20px; color: #8095b4; text-align: center; }
        .license-admin-shell .license-empty strong { color: #e8f0fc; font-size: 12px; }
        .license-admin-shell .license-empty p { margin: 0; font-size: 11px; }
        .license-admin-shell .license-empty-icon { font-size: 32px; }
        .license-admin-shell .license-loader { width: 23px; height: 23px; border: 2px solid #27354b; border-top-color: #3982ff; border-radius: 50%; animation: license-spin .8s linear infinite; }
        @keyframes license-spin { to { transform: rotate(360deg); } }
        .license-admin-shell .license-panel-footer { display: flex; justify-content: space-between; gap: 15px; padding: 15px 24px; border-top: 1px solid #1b2638; color: #637a9d; font-size: 10px; }
        .license-admin-shell .license-panel-footer button { border: 0; color: #7eabed; background: transparent; font-size: 10px; font-weight: 750; cursor: pointer; }
        .license-admin-shell .license-panel-footer button:hover { color: #fff; }
        @media (max-width: 1200px) {
          .license-admin-shell .license-sidebar { flex-basis: 225px; width: 225px; }
          .license-admin-shell .license-stat-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .license-admin-shell .license-panel-tools { flex-wrap: wrap; }
          .license-admin-shell .license-panel-intro { flex-basis: 100%; }
        }
        @media (max-width: 760px) {
          .license-admin-shell { display: block; }
          .license-admin-shell .license-sidebar { position: relative; width: 100%; height: auto; min-height: 0; padding: 16px; border-right: 0; border-bottom: 1px solid #202a3b; }
          .license-admin-shell .license-brand { padding-bottom: 12px; }
          .license-admin-shell .license-sidebar-label { margin: 10px 4px; }
          .license-admin-shell .license-nav { display: flex; overflow-x: auto; padding-bottom: 3px; }
          .license-admin-shell .license-nav-item { flex: 0 0 auto; width: auto; min-height: 40px; padding: 0 11px; white-space: nowrap; }
          .license-admin-shell .license-sidebar-bottom { display: none; }
          .license-admin-shell .license-main { padding: 22px 14px 30px; }
          .license-admin-shell .license-topbar { align-items: flex-start; flex-direction: column; }
          .license-admin-shell .license-top-actions { width: 100%; }
          .license-admin-shell .license-admin-chip { display: none; }
          .license-admin-shell .license-panel-heading { align-items: flex-start; flex-direction: column; padding: 20px; }
          .license-admin-shell .license-panel-tools { align-items: stretch; flex-direction: column; padding: 18px 20px; }
          .license-admin-shell .license-search, .license-admin-shell .license-admin-id { min-width: 0; width: 100%; }
          .license-admin-shell .license-expiry-alert { align-items: flex-start; flex-wrap: wrap; }
          .license-admin-shell .license-table-wrap { margin: 0 12px 14px; }
          .license-admin-shell .license-alert { margin-right: 12px; margin-left: 12px; }
          .license-admin-shell .license-panel-footer { flex-direction: column; padding: 15px 20px; }
        }
        @media (max-width: 420px) {
          .license-admin-shell .license-stat-grid { grid-template-columns: 1fr; }
          .license-admin-shell .license-stat-card { padding: 15px; }
          .license-admin-shell .license-expiry-alert button { width: 100%; }
          .license-admin-shell .license-review-actions { flex-wrap: wrap; }
        }
      `}</style>

      <aside className="license-sidebar">
        <div className="license-brand">
          <div className="license-brand-mark">DG</div>
          <div>
            <div className="license-brand-name">DriveGuard AI</div>
            <div className="license-brand-caption">FLEET<br />ADMINISTRATION</div>
          </div>
        </div>

        <p className="license-sidebar-label">OPERATIONS</p>
        <nav className="license-nav" aria-label="Admin navigation">
          <button type="button" className="license-nav-item" onClick={() => navigate("/admin/dashboard")}>
            <span className="license-nav-icon">▦</span>Fleet Overview
          </button>
          <button type="button" className="license-nav-item" onClick={() => navigate("/admin/dashboard?section=contact")}>
            <span className="license-nav-icon">♙</span>Driver Contacts
          </button>
          <button type="button" className="license-nav-item" onClick={() => navigate("/admin/dashboard?section=tasks")}>
            <span className="license-nav-icon">▤</span>Task Assignment
          </button>
          <button type="button" className="license-nav-item active" aria-current="page">
            <span className="license-nav-icon">▣</span>License Check
          </button>
          <button type="button" className="license-nav-item" onClick={() => navigate("/admin/alerts")}>
            <span className="license-nav-icon">⚠</span>Alert Messages
          </button>
        </nav>

        <div className="license-sidebar-bottom">
          <div className="license-profile-card">
            <div className="license-profile-avatar">{getInitials(adminName)}</div>
            <div className="license-profile-copy">
              <strong>{adminName}</strong>
              <span>{adminCompany}</span>
            </div>
          </div>
          <button
            className="license-signout"
            type="button"
            onClick={() => navigate("/admin/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </div>
      </aside>

      <main className="license-main">
        <header className="license-topbar">
          <div>
            <p className="license-overline">DRIVEGUARD AI / ADMINISTRATION</p>
            <h1>Licence Verification</h1>
            <p className="license-subtitle">
              Verify driver documents and catch expired licences before they become a safety risk.
            </p>
          </div>
          <div className="license-top-actions">
            <div className="license-admin-chip">
              <span className="license-admin-dot" />
              <span><strong>{adminName}</strong><small>{adminCompany}</small></span>
            </div>
            <button className="license-refresh" type="button" onClick={() => void loadSubmissions()} disabled={loading} aria-label="Refresh submissions" title="Refresh submissions">↻</button>
            <button className="license-back-top" type="button" onClick={() => navigate("/admin/dashboard")}>← Back</button>
          </div>
        </header>

        {(expiredCount > 0 || expiringCount > 0) && (
          <section className="license-expiry-alert" aria-live="polite">
            <div className="license-expiry-alert-icon">!</div>
            <div className="license-expiry-alert-copy">
              <strong>Licence expiry attention required</strong>
              <p>
                {expiredCount > 0 && <>{expiredCount} licence{expiredCount === 1 ? " has" : "s have"} expired. </>}
                {expiringCount > 0 && <>{expiringCount} licence{expiringCount === 1 ? " expires" : "s expire"} within {EXPIRING_SOON_DAYS} days. </>}
                Review these drivers and request renewal where needed.
              </p>
            </div>
            <button type="button" onClick={() => setExpiryFilter("expired")}>View expired</button>
          </section>
        )}

        <section className="license-stat-grid" aria-label="Licence statistics">
          <article className="license-stat-card">
            <div className="license-stat-top"><span>TOTAL SUBMISSIONS</span><span className="license-stat-icon blue">▣</span></div>
            <strong>{submissions.length}</strong><p>Driver documents received</p>
          </article>
          <article className="license-stat-card">
            <div className="license-stat-top"><span>PENDING REVIEW</span><span className="license-stat-icon amber">◷</span></div>
            <strong>{pendingCount}</strong><p>Awaiting administrator decision</p>
          </article>
          <article className="license-stat-card">
            <div className="license-stat-top"><span>EXPIRED LICENCES</span><span className="license-stat-icon red">!</span></div>
            <strong>{expiredCount}</strong><p>Renewal action required</p>
          </article>
          <article className="license-stat-card">
            <div className="license-stat-top"><span>EXPIRING IN 30 DAYS</span><span className="license-stat-icon amber">◷</span></div>
            <strong>{expiringCount}</strong><p>Follow up before expiry</p>
          </article>
        </section>

        <section className="license-panel">
          <div className="license-panel-heading">
            <div>
              <h2>Driver licence review queue</h2>
              <p>Open each document, confirm the details and record your decision.</p>
            </div>
            <span className={`license-attention-pill ${pendingCount ? "attention" : "clear"}`}>
              <span />{pendingCount ? `${pendingCount} PENDING REVIEW` : "NO PENDING REVIEWS"}
            </span>
          </div>

          <div className="license-panel-tools">
            <div className="license-panel-intro">
              <span className="license-section-kicker">DOCUMENT REVIEW</span>
              <p>Search drivers and filter by verification or expiry status.</p>
            </div>
            <label className="license-search">
              Search drivers
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, email, phone or user ID" />
            </label>
            <label className="license-admin-id">
              Verification
              <select value={verificationFilter} onChange={(event) => setVerificationFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="not submitted">Not submitted</option>
              </select>
            </label>
            <label className="license-admin-id">
              Expiry status
              <select value={expiryFilter} onChange={(event) => setExpiryFilter(event.target.value)}>
                <option value="all">All expiry statuses</option>
                <option value="expired">Expired</option>
                <option value="expiring">Expiring soon</option>
                <option value="valid">Valid</option>
                <option value="unknown">Date missing</option>
              </select>
            </label>
          </div>

          {error && <div className="license-alert error" role="alert">{error}</div>}
          {message && <div className="license-alert success" role="status">{message}</div>}

          {loading ? (
            <div className="license-empty"><span className="license-loader" /><strong>Loading licence submissions...</strong></div>
          ) : filtered.length === 0 ? (
            <div className="license-empty">
              <span className="license-empty-icon">▤</span>
              <strong>No matching licence submissions</strong>
              <p>Try changing the search or filters.</p>
            </div>
          ) : (
            <div className="license-table-wrap">
              <table className="license-table">
                <thead>
                  <tr>
                    <th>Driver</th><th>Valid from</th><th>Expiry date</th><th>Expiry status</th><th>Verification</th><th>Document</th><th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const expiry = getExpiryInfo(item.license_expiry_date);
                    const verificationStatus = (item.verification_status || "not submitted").replaceAll("_", " ");
                    return (
                      <tr key={item.user_id} className={expiry.className === "expired" ? "license-row-expired" : ""}>
                        <td>
                          <strong>{item.name || `Driver #${item.user_id}`}</strong>
                          <small>{item.email || item.phone || "No contact details"}</small>
                        </td>
                        <td>{formatDate(item.license_valid_from)}</td>
                        <td>
                          <strong className={expiry.className === "expired" || expiry.className === "expiring" ? "license-date-warning" : ""}>{formatDate(item.license_expiry_date)}</strong>
                          <small>{expiry.message}</small>
                        </td>
                        <td><span className={`license-status ${expiry.className}`}>{expiry.label}</span></td>
                        <td>
                          <span className={`license-status ${statusClass(item.verification_status)}`}>{verificationStatus}</span>
                          {item.rejection_reason && <small className="license-reason">Reason: {item.rejection_reason}</small>}
                        </td>
                        <td><button type="button" className="license-document-btn" onClick={() => void openDocument(item.user_id)}>View document ↗</button></td>
                        <td>
                          {item.verification_status === "pending" ? (
                            <div className="license-review">
                              <textarea
                                value={reason[item.user_id] || ""}
                                onChange={(event) => setReason((previous) => ({ ...previous, [item.user_id]: event.target.value }))}
                                placeholder="Reason required if rejecting"
                                rows={2}
                                aria-label={`Rejection reason for ${item.name || `driver ${item.user_id}`}`}
                              />
                              <div className="license-review-actions">
                                <button type="button" className="license-approve" disabled={busyId === item.user_id} onClick={() => void reviewLicence(item.user_id, "approved")}>
                                  {busyId === item.user_id ? "Saving..." : "✓ Approve"}
                                </button>
                                <button type="button" className="license-reject" disabled={busyId === item.user_id} onClick={() => void reviewLicence(item.user_id, "rejected")}>Reject</button>
                              </div>
                            </div>
                          ) : <span className="license-reviewed">✓ Reviewed</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <footer className="license-panel-footer">
            <span>DriveGuard AI · Licence verification workspace</span>
            <button type="button" onClick={() => navigate("/admin/dashboard")}>← Return to Fleet Overview</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
