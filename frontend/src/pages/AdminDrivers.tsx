import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "http://127.0.0.1:8000";

type Driver = {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  age: number;
  phone: string;
  driving_experience: string;
  vehicle: string;
  vehicle_registration: string;
  driver_type: string;
  created_at?: string;
};

type DriverResponse = {
  drivers?: Driver[];
  data?: Driver[];
};

function UserIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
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
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function RefreshIcon() {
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
      aria-hidden="true"
    >
      <path d="M20 11a8.1 8.1 0 0 0-15.5-2" />
      <path d="M4 5v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2" />
      <path d="M20 19v-4h-4" />
    </svg>
  );
}

function CarIcon() {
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
      aria-hidden="true"
    >
      <path d="M5 17h14" />
      <path d="M6 17H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1l2-5h10l2 5h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  );
}

function BusIcon() {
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
      aria-hidden="true"
    >
      <rect
        x="4"
        y="3"
        width="16"
        height="17"
        rx="3"
      />
      <path d="M4 12h16" />
      <path d="M7 7h3" />
      <path d="M14 7h3" />
      <path d="M7 16h.01" />
      <path d="M17 16h.01" />
      <circle cx="8" cy="19" r="1.5" />
      <circle cx="16" cy="19" r="1.5" />
    </svg>
  );
}

function TruckIcon() {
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
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="11"
        height="12"
        rx="1"
      />
      <path d="M14 9h4l3 3v5h-7z" />
      <path d="M17 9v3h4" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  );
}

function VehicleIcon({
  vehicle,
}: {
  vehicle: string;
}) {
  const value = vehicle.trim().toLowerCase();

  if (value.includes("bus")) {
    return <BusIcon />;
  }

  if (
    value.includes("lorry") ||
    value.includes("truck") ||
    value.includes("cargo") ||
    value.includes("goods") ||
    value.includes("tipper") ||
    value.includes("container")
  ) {
    return <TruckIcon />;
  }

  return <CarIcon />;
}

function TrashIcon() {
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
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  );
}

function AdminDrivers() {
  const navigate = useNavigate();

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingDriverId, setDeletingDriverId] =
    useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const adminName =
    localStorage.getItem("driveguard_admin_name") ||
    "Fleet Administrator";

  const adminCompany =
    localStorage.getItem("driveguard_admin_company") ||
    "DriveGuard Fleet";

  const loadDrivers = async (manual = false) => {
    try {
      if (manual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_BASE_URL}/admin/drivers`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Server returned ${response.status}`
        );
      }

      const data: DriverResponse =
        await response.json();

      const receivedDrivers = Array.isArray(
        data.drivers
      )
        ? data.drivers
        : Array.isArray(data.data)
        ? data.data
        : [];

      setDrivers(receivedDrivers);
    } catch (requestError) {
      console.error(
        "DriveGuard Admin: failed to load drivers:",
        requestError
      );

      setError(
        "Unable to load fleet drivers. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  const filteredDrivers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return drivers;
    }

    return drivers.filter((driver) => {
      return (
        driver.full_name
          ?.toLowerCase()
          .includes(query) ||
        driver.email
          ?.toLowerCase()
          .includes(query) ||
        driver.phone
          ?.toLowerCase()
          .includes(query) ||
        driver.vehicle
          ?.toLowerCase()
          .includes(query) ||
        driver.vehicle_registration
          ?.toLowerCase()
          .includes(query) ||
        driver.driving_experience
          ?.toLowerCase()
          .includes(query)
      );
    });
  }, [drivers, search]);

  const handleBack = () => {
    navigate("/admin/dashboard");
  };

  const handleAddDriver = () => {
    navigate("/admin/drivers/add");
  };

  const handleDeleteDriver = async (
    driver: Driver
  ) => {
    if (deletingDriverId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${driver.full_name}?\n\nThis will remove the driver profile and driver account from the system.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingDriverId(driver.id);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_BASE_URL}/admin/drivers/${driver.id}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
          },
        }
      );

      let data: {
        message?: string;
        detail?: string;
      } = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data.detail ||
            `Unable to delete driver. Server returned ${response.status}.`
        );
      }

      setDrivers((currentDrivers) =>
        currentDrivers.filter(
          (item) => item.id !== driver.id
        )
      );

      setSuccess(
        `${driver.full_name} was deleted successfully.`
      );
    } catch (deleteError) {
      console.error(
        "DriveGuard Admin: failed to delete driver:",
        deleteError
      );

      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete the driver."
      );
    } finally {
      setDeletingDriverId(null);
    }
  };

  const vehicleCount = useMemo(() => {
    return new Set(
      drivers
        .map(
          (driver) =>
            driver.vehicle_registration ||
            driver.vehicle
        )
        .filter(Boolean)
    ).size;
  }, [drivers]);

  return (
    <div className="admin-drivers-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .admin-drivers-page {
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

        .admin-drivers-container {
          width: 100%;
          max-width: 1400px;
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
          transition: 0.2s ease;
        }

        .back-button:hover {
          background: rgba(30, 41, 59, 0.95);
          border-color: rgba(96, 165, 250, 0.4);
        }

        .brand-title {
          margin: 0;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: -0.5px;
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

        .admin-badge-name {
          font-size: 13px;
          font-weight: 700;
          color: #e2e8f0;
        }

        .admin-badge-company {
          margin-top: 3px;
          font-size: 11px;
          color: #64748b;
        }

        .hero {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 24px;
          margin-bottom: 25px;
        }

        .hero h2 {
          margin: 0;
          font-size: 30px;
          letter-spacing: -0.7px;
        }

        .hero p {
          margin: 8px 0 0;
          color: #94a3b8;
          font-size: 14px;
        }

        .add-button {
          border: none;
          background: #2563eb;
          color: white;
          min-height: 46px;
          padding: 0 18px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          font-weight: 700;
          cursor: pointer;
          box-shadow:
            0 10px 30px rgba(37, 99, 235, 0.25);
          transition: 0.2s ease;
        }

        .add-button:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .search-box {
          flex: 1;
          min-height: 46px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.15);
          background: rgba(15, 23, 42, 0.78);
          color: #f8fafc;
          outline: none;
          padding: 0 16px;
          font-size: 14px;
        }

        .search-box::placeholder {
          color: #64748b;
        }

        .search-box:focus {
          border-color: rgba(59, 130, 246, 0.65);
        }

        .refresh-button {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.15);
          background: rgba(15, 23, 42, 0.78);
          color: #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .refresh-button:hover {
          background: rgba(30, 41, 59, 0.95);
        }

        .refresh-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .summary-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 20px;
        }

        .summary-card {
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(148, 163, 184, 0.12);
          border-radius: 16px;
          padding: 20px;
        }

        .summary-label {
          color: #94a3b8;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          font-weight: 700;
        }

        .summary-value {
          margin-top: 8px;
          font-size: 27px;
          font-weight: 800;
        }

        .drivers-card {
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(148, 163, 184, 0.12);
          border-radius: 18px;
          overflow: hidden;
        }

        .drivers-card-header {
          padding: 20px 22px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .drivers-card-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .drivers-card-title svg {
          color: #60a5fa;
        }

        .drivers-card-title h3 {
          margin: 0;
          font-size: 16px;
        }

        .drivers-card-title span {
          color: #64748b;
          font-size: 13px;
        }

        .table-wrapper {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1040px;
        }

        th {
          padding: 14px 22px;
          text-align: left;
          font-size: 11px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.7px;
          font-weight: 800;
          background: rgba(2, 6, 23, 0.3);
        }

        td {
          padding: 17px 22px;
          border-top: 1px solid rgba(148, 163, 184, 0.08);
          font-size: 13px;
          color: #cbd5e1;
          vertical-align: middle;
        }

        tr:hover td {
          background: rgba(30, 41, 59, 0.25);
        }

        .driver-name {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .avatar {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          background: rgba(37, 99, 235, 0.15);
          color: #60a5fa;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .driver-name-main {
          font-weight: 700;
          color: #f8fafc;
        }

        .driver-name-sub {
          margin-top: 3px;
          color: #64748b;
          font-size: 11px;
        }

        .contact-email {
          color: #e2e8f0;
        }

        .contact-phone {
          margin-top: 4px;
          color: #64748b;
          font-size: 11px;
        }

        .vehicle {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #e2e8f0;
        }

        .vehicle svg {
          color: #cbd5e1;
          flex-shrink: 0;
        }

        .registration {
          display: inline-flex;
          padding: 5px 8px;
          border-radius: 7px;
          background: rgba(51, 65, 85, 0.5);
          color: #e2e8f0;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .experience {
          color: #cbd5e1;
          white-space: nowrap;
        }

        .status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 6px 9px;
          border-radius: 8px;
          background: rgba(16, 185, 129, 0.1);
          color: #6ee7b7;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #34d399;
        }

        .action-header,
        .action-cell {
          width: 82px;
          text-align: center;
        }

        .delete-button {
          width: 36px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(239, 68, 68, 0.25);
          border-radius: 9px;
          background: rgba(127, 29, 29, 0.14);
          color: #f87171;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .delete-button:hover:not(:disabled) {
          background: rgba(127, 29, 29, 0.3);
          border-color: rgba(239, 68, 68, 0.55);
          color: #fca5a5;
          transform: translateY(-1px);
        }

        .delete-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .delete-loading {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(248, 113, 113, 0.25);
          border-top-color: #f87171;
          border-radius: 50%;
          animation: deleteSpinner 0.7s linear infinite;
        }

        @keyframes deleteSpinner {
          to {
            transform: rotate(360deg);
          }
        }

        .message-box {
          margin-bottom: 18px;
          padding: 13px 15px;
          border-radius: 11px;
          font-size: 13px;
        }

        .error-box {
          border: 1px solid rgba(239, 68, 68, 0.2);
          background: rgba(127, 29, 29, 0.18);
          color: #fca5a5;
        }

        .success-box {
          border: 1px solid rgba(34, 197, 94, 0.2);
          background: rgba(20, 83, 45, 0.18);
          color: #86efac;
        }

        .empty-state {
          padding: 70px 20px;
          text-align: center;
        }

        .empty-icon {
          width: 58px;
          height: 58px;
          margin: 0 auto 16px;
          border-radius: 16px;
          background: rgba(37, 99, 235, 0.1);
          color: #60a5fa;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .empty-state h3 {
          margin: 0;
          font-size: 17px;
        }

        .empty-state p {
          max-width: 440px;
          margin: 8px auto 20px;
          color: #64748b;
          font-size: 13px;
          line-height: 1.6;
        }

        .empty-add-button {
          margin: 0 auto;
        }

        .loading-state {
          padding: 55px;
          text-align: center;
          color: #94a3b8;
        }

        .bottom-back-button-wrapper {
          display: flex;
          justify-content: center;
          margin-top: 24px;
          padding: 0 4px 8px;
        }

        .bottom-back-button {
          min-height: 46px;
          padding: 0 20px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          background: rgba(15, 23, 42, 0.82);
          color: #e2e8f0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          box-shadow:
            0 8px 24px rgba(2, 6, 23, 0.22);
          transition: 0.2s ease;
        }

        .bottom-back-button:hover {
          background: rgba(30, 41, 59, 0.95);
          border-color: rgba(96, 165, 250, 0.4);
          color: #ffffff;
          transform: translateY(-1px);
        }

        .bottom-back-button:active {
          transform: translateY(0);
        }

        @media (max-width: 760px) {
          .admin-drivers-page {
            padding: 18px;
          }

          .topbar {
            align-items: flex-start;
          }

          .admin-badge {
            display: none;
          }

          .hero {
            flex-direction: column;
            align-items: stretch;
          }

          .summary-row {
            grid-template-columns: 1fr;
          }

          .add-button {
            width: 100%;
          }

          .bottom-back-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="admin-drivers-container">

        <div className="topbar">
          <div className="topbar-left">

            <button
              className="back-button"
              onClick={handleBack}
              aria-label="Back to dashboard"
              type="button"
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
            <div className="admin-badge-name">
              {adminName}
            </div>

            <div className="admin-badge-company">
              {adminCompany}
            </div>
          </div>
        </div>

        <div className="hero">
          <div>
            <h2>Driver Management</h2>

            <p>
              View registered drivers and add
              drivers to your DriveGuard fleet.
            </p>
          </div>

          <button
            className="add-button"
            onClick={handleAddDriver}
            type="button"
          >
            <PlusIcon />
            Add Driver
          </button>
        </div>

        {error && (
          <div
            className="message-box error-box"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="message-box success-box"
            role="status"
          >
            {success}
          </div>
        )}

        <div className="toolbar">
          <input
            className="search-box"
            type="text"
            placeholder="Search by driver name, email, phone, vehicle or registration..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <button
            className="refresh-button"
            onClick={() => loadDrivers(true)}
            disabled={refreshing}
            aria-label="Refresh drivers"
            title="Refresh drivers"
            type="button"
          >
            <RefreshIcon />
          </button>
        </div>

        <div className="summary-row">

          <div className="summary-card">
            <div className="summary-label">
              Fleet Drivers
            </div>

            <div className="summary-value">
              {drivers.length}
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-label">
              Vehicles
            </div>

            <div className="summary-value">
              {vehicleCount}
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-label">
              Search Results
            </div>

            <div className="summary-value">
              {filteredDrivers.length}
            </div>
          </div>

        </div>

        <div className="drivers-card">

          <div className="drivers-card-header">

            <div className="drivers-card-title">
              <UserIcon />

              <div>
                <h3>Fleet Drivers</h3>

                <span>
                  Registered DriveGuard driver accounts
                </span>
              </div>
            </div>

          </div>

          {loading ? (
            <div className="loading-state">
              Loading fleet drivers...
            </div>
          ) : filteredDrivers.length === 0 ? (
            <div className="empty-state">

              <div className="empty-icon">
                <UserIcon />
              </div>

              <h3>
                {search
                  ? "No matching drivers"
                  : "No fleet drivers yet"}
              </h3>

              <p>
                {search
                  ? "Try another search term."
                  : "Add your first driver to begin managing the fleet."}
              </p>

              {!search && (
                <button
                  className="add-button empty-add-button"
                  onClick={handleAddDriver}
                  type="button"
                >
                  <PlusIcon />
                  Add First Driver
                </button>
              )}

            </div>
          ) : (
            <div className="table-wrapper">

              <table>

                <thead>
                  <tr>
                    <th>Driver</th>
                    <th>Contact</th>
                    <th>Vehicle</th>
                    <th>Registration</th>
                    <th>Experience</th>
                    <th>Status</th>
                    <th className="action-header">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>

                  {filteredDrivers.map((driver) => (

                    <tr key={driver.id}>

                      <td>
                        <div className="driver-name">

                          <div className="avatar">
                            <UserIcon />
                          </div>

                          <div>

                            <div className="driver-name-main">
                              {driver.full_name ||
                                "Unknown Driver"}
                            </div>

                            <div className="driver-name-sub">
                              Driver ID #{driver.id}
                            </div>

                          </div>

                        </div>
                      </td>

                      <td>
                        <div className="contact-email">
                          {driver.email ||
                            "No email"}
                        </div>

                        <div className="contact-phone">
                          {driver.phone ||
                            "No phone"}
                        </div>
                      </td>

                      <td>
                        <div className="vehicle">

                          <VehicleIcon
                            vehicle={
                              driver.vehicle || ""
                            }
                          />

                          <span>
                            {driver.vehicle ||
                              "Not assigned"}
                          </span>

                        </div>
                      </td>

                      <td>
                        <span className="registration">
                          {driver.vehicle_registration ||
                            "Not available"}
                        </span>
                      </td>

                      <td>
                        <span className="experience">
                          {driver.driving_experience ||
                            "Not specified"}
                        </span>
                      </td>

                      <td>
                        <span className="status">
                          <span className="status-dot" />
                          Fleet Driver
                        </span>
                      </td>

                      <td className="action-cell">

                        <button
                          className="delete-button"
                          type="button"
                          title={`Delete ${
                            driver.full_name ||
                            "driver"
                          }`}
                          aria-label={`Delete ${
                            driver.full_name ||
                            "driver"
                          }`}
                          disabled={
                            deletingDriverId ===
                            driver.id
                          }
                          onClick={() =>
                            handleDeleteDriver(driver)
                          }
                        >
                          {deletingDriverId ===
                          driver.id ? (
                            <span
                              className="delete-loading"
                              aria-label="Deleting"
                            />
                          ) : (
                            <TrashIcon />
                          )}
                        </button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>
          )}

          <div className="bottom-back-button-wrapper">

            <button
              type="button"
              onClick={handleBack}
              className="bottom-back-button"
              aria-label="Back to Admin Dashboard"
            >
              <ArrowLeftIcon />
              Back to Admin Dashboard
            </button>

          </div>

        </div>

      </div>
    </div>
  );
}

export default AdminDrivers;