import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "http://127.0.0.1:8000";

interface AdminEmergencyEvent {
  id: number;
  user_id: number;
  driver?: { name?: string; email?: string; phone?: string; driver_type?: string };
  vehicle?: { name?: string; registration?: string };
  location?: { latitude?: number | null; longitude?: number | null; maps_url?: string | null };
  contact_id?: number | null;
  reason?: string;
  message?: string;
  alert_method?: string;
  status?: string;
  created_at: string;
}



const RESOLVED_ALERT_STATUSES = ["resolved", "closed", "completed", "dismissed", "failed"];

function isActiveAlert(event: AdminEmergencyEvent) {
  return !RESOLVED_ALERT_STATUSES.includes(String(event.status || "").trim().toLowerCase());
}

function formatDateTime(value?: string) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatTime(value?: string) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatCoordinates(latitude?: number | null, longitude?: number | null) {
  if (latitude == null || longitude == null) return "Location unavailable";
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

function getMapsUrl(event: AdminEmergencyEvent) {
  if (event.location?.maps_url) return event.location.maps_url;
  const { latitude, longitude } = event.location || {};
  if (latitude == null || longitude == null) return null;
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function getStatusLabel(event: AdminEmergencyEvent) {
  const status = String(event.status || "").trim().toLowerCase();
  if (RESOLVED_ALERT_STATUSES.includes(status)) return "RESOLVED";
  if (["success", "active"].includes(status)) return "ACTIVE";
  if (status === "partial") return "PARTIAL";
  if (status === "pending") return "PENDING";
  if (status === "acknowledged") return "ACKNOWLEDGED";
  return status ? status.toUpperCase() : "UNKNOWN";
}

function Icon({ name }: { name: "grid" | "users" | "tasks" | "license" | "alert" | "health" | "logout" | "refresh" | "map" | "bell" }) {
  const common = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<typeof name, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    tasks: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    license: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5 16c.7-2 5.3-2 6 0M13 9h5M13 13h5"/></>,
    alert: <><path d="M10.3 3.2 2.5 17a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.2a2 2 0 0 0-3.4 0Z"/><path d="M12 8v5M12 17h.01"/></>,
    health: <path d="M3 12h4l2-7 4 14 2-7h6"/>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    refresh: <><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M20.5 15a9 9 0 0 1-14.9 3.4L1 14"/></>,
    map: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  };
  return <svg {...common} aria-hidden="true">{paths[name]}</svg>;
}

export default function AdminAlerts() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<AdminEmergencyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "resolved">("active");
  const [search, setSearch] = useState("");

  const adminName = localStorage.getItem("driveguard_admin_name") || "Fleet Administrator";
  const adminCompany = localStorage.getItem("driveguard_admin_company") || "DriveGuard Fleet";
  const adminUserId = localStorage.getItem("driveguard_admin_user_id") || localStorage.getItem("driveguard_user_id") || "";

  const loadAlerts = useCallback(async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      setError("");
      if (!adminUserId) throw new Error("Administrator session not found. Please log in again.");

      const response = await fetch(
        `${API_BASE_URL}/emergency/admin/events?admin_user_id=${encodeURIComponent(adminUserId)}`,
        { method: "GET", headers: { Accept: "application/json" } },
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || `Emergency request failed: ${response.status}`);
      }
      
const data = await response.json();

const list = Array.isArray(data)
  ? data
  : Array.isArray(data?.events)
    ? data.events
    : Array.isArray(data?.data)
      ? data.data
      : [];

console.log("Emergency alerts received:", data);
console.log("Parsed alert list:", list);

setEvents(list);

    } catch (requestError) {
      console.error("DriveGuard Admin Alerts:", requestError);
      setError(requestError instanceof Error ? requestError.message : "Unable to refresh emergency alert messages.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [adminUserId]);

  useEffect(() => {
    void loadAlerts();
    const interval = window.setInterval(() => void loadAlerts(false), 5000);
    return () => window.clearInterval(interval);
  }, [loadAlerts]);

  const activeAlerts = useMemo(() => events.filter(isActiveAlert), [events]);
  const resolvedAlerts = useMemo(() => events.filter((event) => !isActiveAlert(event)), [events]);
  const filteredAlerts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter((event) => {
      const active = isActiveAlert(event);
      if (filter === "active" && !active) return false;
      if (filter === "resolved" && active) return false;
      if (!query) return true;
      const searchableText = [
        event.driver?.name || "", event.driver?.email || "", event.driver?.phone || "",
        event.driver?.driver_type || "", event.vehicle?.name || "", event.vehicle?.registration || "",
        event.reason || "", event.message || "", event.status || "", event.alert_method || "",
        String(event.user_id), String(event.id), formatCoordinates(event.location?.latitude, event.location?.longitude),
      ].join(" ").toLowerCase();
      return searchableText.includes(query);
    });
  }, [events, filter, search]);

  const handleDeleteAlert = async (eventId: number) => {
    if (!window.confirm("Are you sure you want to delete this emergency alert?")) return;
    try {
      const response = await fetch(`${API_BASE_URL}/emergency/admin/events/${eventId}`, {
        method: "DELETE", headers: { Accept: "application/json" },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.detail || "Failed to delete emergency alert.");
      setEvents((current) => current.filter((event) => event.id !== eventId));
      setError("");
    } catch (deleteError) {
      console.error("DriveGuard Admin: Failed to delete alert:", deleteError);
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete the emergency alert.");
    }
  };

const handleResolveAlert = async (eventId: number) => {
  if (!window.confirm("Are you sure you want to resolve this emergency alert?")) {
    return;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/emergency/admin/events/${eventId}/resolve`,
      {
        method: "POST",
        headers: { Accept: "application/json" },
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(data?.detail || "Failed to resolve emergency alert.");
    }

    // Refresh the alert list and summary counts.
    await loadAlerts(true);
    setError("");
  } catch (resolveError) {
    console.error("DriveGuard Admin: Failed to resolve alert:", resolveError);

    setError(
      resolveError instanceof Error
        ? resolveError.message
        : "Unable to resolve the emergency alert."
    );
  }
};
  const handleLogout = () => {
    localStorage.removeItem("driveguard_admin_logged_in");
    localStorage.removeItem("driveguard_admin_authentication_status");
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-alerts-page">
      <style>{`
        .admin-alerts-page, .admin-alerts-page * { box-sizing: border-box; }
        .admin-alerts-page { min-height:100vh; display:flex; color:#e8edf5; background:radial-gradient(circle at 78% 0%,rgba(37,99,235,.12),transparent 34%),#070b14; font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
        .admin-alerts-page button,.admin-alerts-page input { font:inherit; }
        .admin-sidebar { width:250px; flex:0 0 250px; min-height:100vh; position:sticky; top:0; height:100vh; display:flex; flex-direction:column; padding:28px 16px 18px; background:linear-gradient(180deg,#0c1220,#0a101d); border-right:1px solid #1b2636; }
        .brand { display:flex; align-items:center; gap:12px; padding:0 8px 30px; }
        .brand-logo { width:42px;height:42px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:12px;background:linear-gradient(135deg,#438bff,#08b8d8);color:white;font-weight:900;font-size:14px;box-shadow:0 8px 24px rgba(37,99,235,.2); }
        .brand-title { color:#f7f9fc;font-size:17px;font-weight:850;letter-spacing:-.45px; }
        .brand-subtitle { margin-top:4px;color:#71839e;font-size:9px;font-weight:800;letter-spacing:1.7px;text-transform:uppercase;line-height:1.5; }
        .sidebar-label { margin:8px 12px 12px;color:#63758f;font-size:9px;font-weight:900;letter-spacing:1.7px; }
        .sidebar-menu { display:flex;flex-direction:column;gap:6px; }
        .nav-button { width:100%;min-height:44px;display:flex;align-items:center;gap:12px;padding:11px 12px;border:0;border-radius:10px;background:transparent;color:#91a2bb;text-align:left;font-size:12px;font-weight:650;cursor:pointer;transition:background .18s,color .18s; }
        .nav-button:hover { background:#121e31;color:#e7efff; }
        .nav-button.active { color:#f5f8ff;background:#14264a;box-shadow:inset 3px 0 #3987ff; }
        .nav-button svg { flex-shrink:0; }
        .nav-badge { margin-left:auto;min-width:21px;height:21px;padding:0 6px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:900; }
        .sidebar-bottom { margin-top:auto;display:flex;flex-direction:column;gap:10px; }
        .admin-profile { display:flex;align-items:center;gap:10px;padding:13px 11px;border:1px solid #1c293b;border-radius:13px;background:#0c1422;min-width:0; }
        .profile-avatar,.admin-avatar { width:36px;height:36px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:11px;background:#172b4b;color:#8dbbff;font-size:11px;font-weight:900; }
        .profile-name { color:#f0f5fc;font-size:11px;font-weight:800;overflow-wrap:anywhere; }
        .profile-company { margin-top:4px;color:#7286a4;font-size:9px;overflow-wrap:anywhere; }
        .logout-button { width:100%;min-height:44px;display:flex;align-items:center;justify-content:center;gap:10px;border:1px solid #1d293b;border-radius:11px;background:transparent;color:#a4b4ca;font-size:12px;font-weight:700;cursor:pointer; }
        .logout-button:hover { background:#141f30;color:#fff; }
        .main { flex:1;min-width:0;padding:38px 34px 32px; }
        .topbar { display:flex;align-items:center;justify-content:space-between;gap:22px;margin-bottom:28px; }
        .eyebrow { color:#6f9fe5;font-size:9px;font-weight:900;letter-spacing:2px;text-transform:uppercase; }
        .page-title { margin:9px 0 7px;color:#f7f9fc;font-size:29px;font-weight:850;letter-spacing:-.8px;line-height:1.2; }
        .page-subtitle { color:#8fa5c3;font-size:13px;line-height:1.6; }
        .topbar-actions { display:flex;align-items:center;gap:10px; }
        .admin-info { display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid #1d2a3d;border-radius:12px;background:#0d1523; }
        .admin-info .admin-avatar { width:9px;height:9px;border-radius:50%;background:#34d399;box-shadow:0 0 12px rgba(52,211,153,.35);font-size:0; }
        .admin-name { color:#dce8f8;font-size:11px;font-weight:800; }
        .admin-company { margin-top:3px;color:#7890b2;font-size:9px; }
        .icon-button { width:42px;height:42px;display:flex;align-items:center;justify-content:center;border:1px solid #1d2a3d;border-radius:12px;background:#0d1523;color:#b3c2d7;cursor:pointer; }
        .icon-button:hover { background:#152238;color:white; }
        .summary-grid { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:20px; }
        .summary-card { min-height:124px;padding:20px;border:1px solid #1c293b;border-radius:16px;background:linear-gradient(145deg,#0e1624,#0b111c); }
        .summary-top { display:flex;align-items:center;justify-content:space-between;gap:10px; }
        .summary-label { color:#8298b8;font-size:9px;font-weight:900;letter-spacing:1.4px;text-transform:uppercase; }
        .summary-icon { width:31px;height:31px;display:flex;align-items:center;justify-content:center;border-radius:9px;background:#162b4a;color:#76aaff; }
        .summary-icon.red { background:#351b25;color:#ff8794; }
        .summary-icon.green { background:#143128;color:#5bdbac; }
        .summary-number { margin-top:12px;color:#f7f9fc;font-size:29px;font-weight:850;letter-spacing:-.8px; }
        .summary-caption { margin-top:5px;color:#6e83a1;font-size:10px; }
        .panel { border:1px solid #1c293b;border-radius:16px;background:linear-gradient(145deg,rgba(13,21,34,.98),rgba(10,16,27,.98));overflow:hidden; }
        .panel-header { display:flex;align-items:center;justify-content:space-between;gap:15px;padding:22px 22px 19px;border-bottom:1px solid #1b2738; }
        .panel-header h2 { margin:0;color:#eef4fd;font-size:15px;font-weight:800; }
        .panel-header p { margin:6px 0 0;color:#8197b5;font-size:11px;line-height:1.5; }
        .queue-count { padding:7px 10px;border-radius:999px;background:rgba(245,158,11,.12);color:#fbbf24;font-size:9px;font-weight:900;letter-spacing:.5px;white-space:nowrap; }
        .toolbar { display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:18px 20px;border-bottom:1px solid #1a2637; }
        .search-wrap { flex:1;min-width:220px;position:relative; }
        .search { width:100%;height:42px;padding:0 14px;border:1px solid #26364c;border-radius:10px;outline:none;background:#080f1c;color:#e8edf5;font-size:12px; }
        .search::placeholder { color:#61748e; }
        .search:focus { border-color:#438bff;box-shadow:0 0 0 3px rgba(67,139,255,.1); }
        .filter-group { display:flex;align-items:center;gap:4px;padding:4px;border:1px solid #202e42;border-radius:10px;background:#080f1c; }
        .filter-button { min-height:32px;padding:0 12px;border:0;border-radius:7px;background:transparent;color:#8397b4;font-size:11px;font-weight:750;cursor:pointer; }
        .filter-button:hover { color:#f1f6ff;background:#142033; }
        .filter-button.active { color:#fff;background:#1b3b69; }
        .refresh-button { min-height:40px;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 13px;border:1px solid #2a3a52;border-radius:10px;background:#111d2e;color:#c4d6ef;font-size:11px;font-weight:750;cursor:pointer; }
        .refresh-button:hover { background:#192b44; }
        .refresh-button:disabled { opacity:.6;cursor:wait; }
        .refreshing-icon { display:flex;animation:alerts-spin 1s linear infinite; }
        @keyframes alerts-spin { to { transform:rotate(360deg); } }
        .error { margin:16px 20px 0;padding:12px 14px;border:1px solid rgba(248,113,113,.25);border-radius:10px;background:rgba(127,29,29,.16);color:#fca5a5;font-size:12px;line-height:1.5; }
        .alert-list { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:18px; }
        .alert-card { min-width:0;padding:18px;border:1px solid #202e42;border-radius:14px;background:linear-gradient(145deg,#0d1726,#0b121e);transition:border-color .2s,transform .2s; }
        .alert-card:hover { border-color:#2d4260;transform:translateY(-1px); }
        .alert-top { display:flex;align-items:flex-start;justify-content:space-between;gap:12px; }
        .alert-driver { color:#f0f5fc;font-size:15px;font-weight:850;overflow-wrap:anywhere; }
        .alert-meta { margin-top:5px;color:#7186a4;font-size:10px;line-height:1.5; }
        .status { display:inline-flex;align-items:center;gap:6px;padding:6px 8px;border-radius:999px;font-size:8px;font-weight:900;letter-spacing:.6px;white-space:nowrap; }
        .status.active { background:rgba(239,68,68,.13);color:#ff8995; }
        .status.resolved { background:rgba(52,211,153,.12);color:#6ee7b7; }
        .status.partial,.status.pending,.status.acknowledged { background:rgba(245,158,11,.12);color:#fbbf24; }
        .alert-reason { margin-top:16px;padding:12px 13px;border:1px solid #202d40;border-radius:10px;background:#0a1220;color:#c8d7eb;font-size:12px;font-weight:650;line-height:1.55;overflow-wrap:anywhere; }
        .alert-details { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:13px; }
        .detail-box { min-width:0;padding:10px;border:1px solid #1d2a3c;border-radius:9px;background:rgba(8,15,27,.7); }
        .detail-label { color:#657c9c;font-size:8px;font-weight:900;letter-spacing:1px;text-transform:uppercase; }
        .detail-value { margin-top:6px;color:#c5d4e8;font-size:10px;line-height:1.5;overflow-wrap:anywhere; }
        .location-row { display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:15px;padding-top:13px;border-top:1px solid #1b2738; }
        .location-text { color:#879bb7;font-size:10px;line-height:1.5; }
        .location-actions { display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap; }
        .map-link,.delete-button { min-height:34px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 10px;border-radius:8px;font-size:10px;font-weight:800;text-decoration:none;white-space:nowrap;cursor:pointer; }
        .map-link { border:1px solid #284d7e;background:#102342;color:#8fbcff; }
        .map-link:hover { background:#17345b;color:#fff; }
        .delete-button { border:1px solid rgba(248,113,113,.25);background:rgba(127,29,29,.16);color:#ff9ba4; }
        .delete-button:hover { background:rgba(185,28,28,.28); }
        
.resolve-button {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid rgba(52, 211, 153, 0.3);
  border-radius: 8px;
  background: rgba(6, 95, 70, 0.2);
  color: #6ee7b7;
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
}

.resolve-button:hover {
  background: rgba(6, 95, 70, 0.4);
  border-color: rgba(52, 211, 153, 0.6);
}

.resolve-button:disabled {
  opacity: 0.6;
  cursor: wait;
}

        .initial-loading,.empty { margin:18px;padding:52px 20px;border:1px dashed #26364b;border-radius:13px;text-align:center;background:rgba(8,15,27,.45); }
        .initial-loading { color:#8fa5c3;font-size:12px; }
        .empty-title { color:#e8eff9;font-size:15px;font-weight:800; }
        .empty-text { max-width:440px;margin:8px auto 0;color:#7186a4;font-size:11px;line-height:1.6; }
        .footer-note { margin-top:22px;color:#455a78;text-align:center;font-size:9px; }
        @media (max-width:1200px) { .main { padding:30px 24px; } .alert-list { grid-template-columns:1fr; } }
        @media (max-width:900px) { .admin-sidebar { width:220px;flex-basis:220px;padding:24px 12px 16px; } .main { padding:26px 18px; } .summary-grid { gap:10px; } .summary-card { padding:16px; } .alert-details { grid-template-columns:repeat(2,minmax(0,1fr)); } }
        @media (max-width:680px) { .admin-alerts-page { display:block; } .admin-sidebar { width:100%;height:auto;min-height:0;position:relative;padding:15px; } .brand { padding:0 4px 14px; } .sidebar-label,.sidebar-bottom { display:none; } .sidebar-menu { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px; } .nav-button { min-height:40px;padding:9px;font-size:10px;gap:7px; } .nav-button svg { width:16px;height:16px; } .main { padding:22px 13px; } .topbar { align-items:flex-start;flex-direction:column;margin-bottom:20px; } .topbar-actions { width:100%; } .admin-info { flex:1; } .summary-grid { grid-template-columns:1fr; } .summary-card { min-height:105px; } .toolbar { align-items:stretch; } .search-wrap { flex-basis:100%; } .filter-group { flex:1;justify-content:space-around; } .filter-button { padding:0 8px; } .refresh-button { flex-shrink:0; } .alert-list { padding:12px; } .alert-card { padding:13px; } .alert-details { grid-template-columns:1fr 1fr; } .location-row { align-items:flex-start;flex-direction:column; } .location-actions { justify-content:flex-start;width:100%; } .page-title { font-size:25px; } }
        @media (prefers-reduced-motion:reduce) { .admin-alerts-page *, .admin-alerts-page *::before, .admin-alerts-page *::after { animation-duration:.01ms!important;transition-duration:.01ms!important; } }
      `}</style>

      <aside className="admin-sidebar">
        <div className="brand">
          <div className="brand-logo">DG</div>
          <div><div className="brand-title">DriveGuard AI</div><div className="brand-subtitle">Fleet Administration</div></div>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-label">OPERATIONS</div>
          <nav className="sidebar-menu" aria-label="Administrator navigation">
            <button type="button" className="nav-button" onClick={() => navigate("/admin/dashboard")}><Icon name="grid"/><span>Fleet Overview</span></button>
            <button type="button" className="nav-button" onClick={() => navigate("/admin/dashboard?section=contact")}><Icon name="users"/><span>Driver Contacts</span></button>
            <button type="button" className="nav-button" onClick={() => navigate("/admin/dashboard?section=tasks")}><Icon name="tasks"/><span>Task Assignment</span></button>
            <button type="button" className="nav-button" onClick={() => navigate("/admin/license-check")}><Icon name="license"/><span>License Check</span></button>
            <button type="button" className="nav-button active" aria-current="page"><Icon name="alert"/><span>Alert Messages</span>{activeAlerts.length > 0 && <span className="nav-badge">{activeAlerts.length}</span>}</button>
          </nav>
        </div>
        
        <div className="sidebar-bottom">
          <div className="admin-profile"><div className="profile-avatar">{adminName.trim().slice(0, 2).toUpperCase()}</div><div><div className="profile-name">{adminName}</div><div className="profile-company">{adminCompany}</div></div></div>
          <button type="button" className="logout-button" onClick={handleLogout}><Icon name="logout"/>Sign Out</button>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div><div className="eyebrow">FLEET SAFETY</div><h1 className="page-title">Alert Messages</h1><div className="page-subtitle">Monitor emergency events and driver recovery in real time.</div></div>
          <div className="topbar-actions">
            <div className="admin-info"><div className="admin-avatar">●</div><div><div className="admin-name">{adminName}</div><div className="admin-company">Fleet administration</div></div></div>
            <button type="button" className="icon-button" title="Refresh alerts" aria-label="Refresh alerts" onClick={() => void loadAlerts(true)} disabled={refreshing}><span className={refreshing ? "refreshing-icon" : ""}><Icon name="refresh"/></span></button>
          </div>
        </div>

        <section className="summary-grid" aria-label="Alert summary">
          <div className="summary-card"><div className="summary-top"><div className="summary-label">Total Alerts</div><div className="summary-icon"><Icon name="alert"/></div></div><div className="summary-number">{events.length}</div><div className="summary-caption">All recorded emergency events</div></div>
          <div className="summary-card"><div className="summary-top"><div className="summary-label">Active Alerts</div><div className="summary-icon red"><Icon name="bell"/></div></div><div className="summary-number">{activeAlerts.length}</div><div className="summary-caption">Require attention or follow-up</div></div>
          <div className="summary-card"><div className="summary-top"><div className="summary-label">Resolved Alerts</div><div className="summary-icon green"><Icon name="health"/></div></div><div className="summary-number">{resolvedAlerts.length}</div><div className="summary-caption">Closed or completed events</div></div>
        </section>

        <section className="panel">
          <div className="panel-header"><div><h2>Emergency Alert Feed</h2><p>Review event details, driver information and reported locations.</p></div><span className="queue-count">{activeAlerts.length} ACTIVE</span></div>
          <div className="toolbar">
            <div className="search-wrap"><input className="search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search driver, vehicle, alert..." aria-label="Search alerts"/></div>
            <div className="filter-group" role="group" aria-label="Filter alerts">
              <button type="button" className={`filter-button ${filter === "active" ? "active" : ""}`} onClick={() => setFilter("active")}>Active</button>
              <button type="button" className={`filter-button ${filter === "resolved" ? "active" : ""}`} onClick={() => setFilter("resolved")}>Resolved</button>
              <button type="button" className={`filter-button ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>All</button>
            </div>
            <button type="button" className="refresh-button" onClick={() => void loadAlerts(true)} disabled={refreshing}><span className={refreshing ? "refreshing-icon" : ""}><Icon name="refresh"/></span>{refreshing ? "Refreshing..." : "Refresh"}</button>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          {loading ? <div className="initial-loading">Loading emergency alerts...</div> : filteredAlerts.length === 0 ? (
            <div className="empty"><div className="empty-title">{filter === "active" ? "No active alerts" : filter === "resolved" ? "No resolved alerts" : "No emergency alerts"}</div><div className="empty-text">{search ? "No alerts match your search. Try another driver name, vehicle, status or alert detail." : filter === "active" ? "The fleet currently has no active emergency alerts." : filter === "resolved" ? "No emergency event has been resolved yet." : "Emergency events will appear here when generated."}</div></div>
          ) : (
            <div className="alert-list">
              {filteredAlerts.map((event) => {
                const active = isActiveAlert(event);
                const mapsUrl = getMapsUrl(event);
                return <article className="alert-card" key={event.id}>
                  <div className="alert-top"><div><div className="alert-driver">{event.driver?.name || "Unknown Driver"}</div><div className="alert-meta">Alert #{event.id} · {formatDateTime(event.created_at)}</div></div><div className={`status ${active ? "active" : "resolved"}`}><span>●</span>{getStatusLabel(event)}</div></div>
                  <div className="alert-reason">{event.reason || event.message || "Emergency alert generated by DriveGuard AI."}</div>
                  <div className="alert-details">
                    <div className="detail-box"><div className="detail-label">Driver</div><div className="detail-value">{event.driver?.name || "Unknown"}{event.driver?.email ? ` · ${event.driver.email}` : ""}</div></div>
                    <div className="detail-box"><div className="detail-label">Vehicle</div><div className="detail-value">{event.vehicle?.name || "Not available"}{event.vehicle?.registration ? ` · ${event.vehicle.registration}` : ""}</div></div>
                    <div className="detail-box"><div className="detail-label">Time</div><div className="detail-value">{formatTime(event.created_at)}</div></div>
                    <div className="detail-box"><div className="detail-label">Driver Phone</div><div className="detail-value">{event.driver?.phone || "Not available"}</div></div>
                    <div className="detail-box"><div className="detail-label">Alert Method</div><div className="detail-value">{event.alert_method || "Emergency"}</div></div>
                    <div className="detail-box"><div className="detail-label">Coordinates</div><div className="detail-value">{formatCoordinates(event.location?.latitude, event.location?.longitude)}</div></div>
                  </div>

<div className="location-actions">
  {mapsUrl && (
    <a
      className="map-link"
      href={mapsUrl}
      target="_blank"
      rel="noreferrer"
    >
      <Icon name="map" />
      View Location ↗
    </a>
  )}

  {active && (
    <button
      type="button"
      className="resolve-button"
      onClick={() => void handleResolveAlert(event.id)}
    >
      Resolve Alert
    </button>
  )}

  <button
    type="button"
    className="delete-button"
    onClick={() => void handleDeleteAlert(event.id)}
  >
    Delete alert
  </button>
</div>
                </article>;
              })}
            </div>
          )}
        </section>
        <div className="footer-note">DriveGuard AI · Fleet Safety Monitoring System</div>
      </main>
    </div>
  );
}
