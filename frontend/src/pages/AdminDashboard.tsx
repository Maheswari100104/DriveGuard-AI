import {

  useCallback,

  useEffect,

  useMemo,

  useState,
  

} from "react";


import { useNavigate, useSearchParams } from "react-router-dom";





const API_BASE_URL = "http://127.0.0.1:8000";



/* =========================================================

   TYPES

\========================================================= */



type AdminSection =
  | "overview"
  | "contact"
  | "tasks";



interface AdminDashboardProps {

  onLogout?: () => void;

}



interface AdminDriver {

  id: number;

  user_id: number;



  full_name: string;

  email: string;

  phone: string;



  driver_type: string;



  vehicle: string;

  vehicle_registration: string;



  driving_experience: string;



  admin_user_id?: number | null;



  license_valid_from?: string | null;

  license_expiry_date?: string | null;

  // Licence verification status returned by the backend
  license_verification_status?: 
    | "pending"
    | "approved"
    | "rejected"
    | "not_submitted";

}



interface DriverResponse {

  drivers?: AdminDriver[];

  data?: AdminDriver[];

  users?: AdminDriver[];

}

interface AdminTask {
  id: number;
  user_id: number;
  assigned_by: number;
  title: string;
  description: string;
  pickup_location: string;
  destination: string;
  scheduled_at: string;
  status: string;
  created_at: string;
}


interface AdminEmergencyEvent {

  id: number;

  user_id: number;



  driver?: {

    name?: string;

    email?: string;

    phone?: string;

    driver_type?: string;

  };



  vehicle?: {

    name?: string;

    registration?: string;

  };



  reason?: string;

  message?: string;



  alert_method?: string;

  status?: string;



  location?: {

    latitude?: number | null;

    longitude?: number | null;

    maps_url?: string | null;

  };



  created_at: string;

}



interface EmergencyResponse {

  events?: AdminEmergencyEvent[];

  data?: AdminEmergencyEvent[];

}



interface HealthRecord {

  id: number;



  user_id: number;



  drowsy: boolean;



  eye_status: string;



  drowsiness_duration: number;



  emotion: string;



  emotion_confidence: number;



  face_detected: boolean;



  latitude?: number | null;

  longitude?: number | null;



  created_at: string;

}



interface HealthResponse {

  records?: HealthRecord[];

  health_records?: HealthRecord[];

  data?: HealthRecord[];

}



/* =========================================================

   HELPERS

\========================================================= */



function getInitials(name: string) {

  if (!name.trim()) {

    return "AD";

  }



  const parts = name

    .trim()

    .split(/\s+/)

    .filter(Boolean);



  if (parts.length === 1) {

    return parts[0]

      .slice(0, 2)

      .toUpperCase();

  }



  return (

    parts[0][0] +

    parts[parts.length - 1][0]

  ).toUpperCase();

}



function formatDateTime(value?: string) {

  if (!value) {

    return "Unknown";

  }



  const date = new Date(value);



  if (Number.isNaN(date.getTime())) {

    return value;

  }



  return date.toLocaleString();

}



function isActiveAlert(

  event: AdminEmergencyEvent

) {

  const status = String(

    event.status || ""

  ).toLowerCase();



  return ![

    "resolved",

    "closed",

    "completed",

    "dismissed",

    "failed",

  ].includes(status);

}




/* =========================================================

   ICONS

\========================================================= */



function DashboardIcon() {

  return (

    <svg

      width="19"

      height="19"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"

    >

      <rect

        x="3"

        y="3"

        width="7"

        height="7"

      />



      <rect

        x="14"

        y="3"

        width="7"

        height="7"

      />



      <rect

        x="3"

        y="14"

        width="7"

        height="7"

      />



      <rect

        x="14"

        y="14"

        width="7"

        height="7"

      />

    </svg>

  );

}



function ContactIcon() {

  return (

    <svg

      width="19"

      height="19"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"

    >

      <circle

        cx="12"

        cy="8"

        r="4"

      />



      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />

    </svg>

  );

}



function AlertIcon() {

  return (

    <svg

      width="19"

      height="19"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"

    >

      <path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />



      <line

        x1="12"

        y1="9"

        x2="12"

        y2="13"

      />



      <circle

        cx="12"

        cy="17"

        r=".7"

      />

    </svg>

  );

}




function TaskIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5h6M8.5 10h7M8.5 14h7M8.5 18h4" />
    </svg>
  );
}

function LicenseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8" cy="11" r="2" />
      <path d="M5.5 16c.7-1.8 4.3-1.8 5 0M13 10h5M13 14h5" />
    </svg>
  );
}

function BellIcon() {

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

      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />



      <path d="M10 21h4" />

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

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"

    >

      <polyline points="23 4 23 10 17 10" />



      <polyline points="1 20 1 14 7 14" />



      <path d="M3.5 9a9 9 0 0 1 14.8-3.4L23 10" />



      <path d="M20.5 15a9 9 0 0 1-14.8 3.4L1 14" />

    </svg>

  );

}



function LogoutIcon() {

  return (

    <svg

      width="18"

      height="18"

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"

    >

      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />



      <polyline points="16 17 21 12 16 7" />



      <line

        x1="21"

        y1="12"

        x2="9"

        y2="12"

      />

    </svg>

  );

}



/* =========================================================

   ADMIN DASHBOARD

\========================================================= */



function AdminDashboard({

  onLogout,

}: AdminDashboardProps) {

  const navigate = useNavigate();


const [searchParams] = useSearchParams();

useEffect(() => {
  const requestedSection = searchParams.get("section");

  if (
    requestedSection === "contact" ||
    requestedSection === "tasks" ||
    requestedSection === "overview"
  ) {
    setSection(requestedSection);
  }
}, [searchParams]);
  const [section, setSection] =

    useState<AdminSection>("overview");



  const [drivers, setDrivers] =

    useState<AdminDriver[]>([]);

  
const approvedDrivers: AdminDriver[] = drivers;



  const [events, setEvents] =

    useState<AdminEmergencyEvent[]>([]);



  const [healthRecords, setHealthRecords] =

    useState<HealthRecord[]>([]);
    // TASK ASSIGNMENT STATE
const [taskForm, setTaskForm] = useState({
  driver_id: "",
  title: "",
  description: "",
  pickup_location: "",
  destination: "",
  scheduled_at: "",
});

const [assigningTask, setAssigningTask] = useState(false);
const [taskMessage, setTaskMessage] = useState("");
const [taskError, setTaskError] = useState("");

const [adminTasks, setAdminTasks] = useState<AdminTask[]>([]);
const [tasksLoading, setTasksLoading] = useState(false);
const [tasksError, setTasksError] = useState("");

  const [loading, setLoading] =

    useState(true);



  const [refreshing, setRefreshing] =

    useState(false);



  const [error, setError] =

    useState("");



  const [notificationOpen, setNotificationOpen] =

    useState(false);



  /* =======================================================

     ADMIN INFORMATION

  ======================================================= */



  const adminName =

    localStorage.getItem(

      "driveguard_admin_name"

    ) || "Fleet Administrator";



  const adminEmail =

    localStorage.getItem(

      "driveguard_admin_email"

    ) ||

    localStorage.getItem(

      "driveguard_admin_login_email"

    ) ||

    "";



  const adminCompany =

    localStorage.getItem(

      "driveguard_admin_company"

    ) || "DriveGuard Fleet";



  const adminPhone =

    localStorage.getItem(

      "driveguard_admin_phone"

    ) || "";



  /* =======================================================

     ADMIN USER ID

  ======================================================= */



  const adminUserId =

    localStorage.getItem(

      "driveguard_admin_user_id"

    );

const adminOrganizationId =
  localStorage.getItem(
    "driveguard_admin_organization_id"
  ) || "";

  /* =======================================================

     LOAD DRIVERS

  ======================================================= */



  const loadDrivers = useCallback(

    async () => {

      if (!adminUserId) {

        throw new Error(

          "Admin user ID not found."

        );

      }



      const response = await fetch(

        `${API_BASE_URL}/admin/drivers?admin_user_id=${encodeURIComponent(

          adminUserId

        )}`,

        {

          method: "GET",

          headers: {

            Accept:

              "application/json",

          },

        }

      );



      if (!response.ok) {

        throw new Error(

          `Drivers request failed: ${response.status}`

        );

      }



      const data: DriverResponse =

        await response.json();



      const list =

        Array.isArray(data.drivers)

          ? data.drivers

          : Array.isArray(data.data)

            ? data.data

            : Array.isArray(data.users)

              ? data.users

              : [];



      setDrivers(list);

    },

    [adminUserId]

  );



  /* =======================================================

     LOAD ALERTS

  ======================================================= */



  const loadEvents = useCallback(

    async () => {

      const response = await fetch(

       `${API_BASE_URL}/emergency/admin/events?admin_user_id=${encodeURIComponent(
  adminUserId || ""
)}`,

        {

          method: "GET",

          headers: {

            Accept:

              "application/json",

          },

        }

      );



      if (!response.ok) {

        throw new Error(

          `Emergency request failed: ${response.status}`

        );

      }



      const data: EmergencyResponse =

        await response.json();



      const list =

        Array.isArray(data.events)

          ? data.events

          : Array.isArray(data.data)

            ? data.data

            : [];



      setEvents(list);

    },

        [adminUserId]


  );



  /* =======================================================

     LOAD HEALTH

  ======================================================= */



  const loadHealth = useCallback(

    async () => {

      const response = await fetch(

        `${API_BASE_URL}/admin/health`,

        {

          method: "GET",

          headers: {

            Accept:

              "application/json",

          },

        }

      );



      if (!response.ok) {

        console.warn(

          "Health request failed:",

          response.status

        );



        setHealthRecords([]);



        return;

      }



      const data: HealthResponse =

        await response.json();



      const list =

        Array.isArray(data.records)

          ? data.records

          : Array.isArray(

              data.health_records

            )

            ? data.health_records

            : Array.isArray(data.data)

              ? data.data

              : [];



      setHealthRecords(list);

    },

    []

  );



  /* =======================================================

     LOAD DASHBOARD

  ======================================================= */



  const loadDashboard = useCallback(

    async (

      manual = false

    ) => {

      try {

        if (manual) {

          setRefreshing(true);

        } 
        



        setError("");



        /*

         * Do not let one failed request prevent

         * the other dashboard sections from loading.

         */



        const results =

          await Promise.allSettled([

            loadDrivers(),

            loadEvents(),

            loadHealth(),

          ]);



        const driverFailed =

          results[0].status === "rejected";



        const alertFailed =

          results[1].status === "rejected";



        const healthFailed =

          results[2].status === "rejected";


if (driverFailed || alertFailed || healthFailed) {
  console.warn(
    "Some dashboard data could not be loaded.",
    results
  );

  if (alertFailed) {
    const result = results[1];

    setError(
      result.status === "rejected"
        ? `Emergency alerts failed to load: ${
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason)
          }`
        : "Emergency alerts failed to load."
    );
  }
}

      } catch (requestError) {

        console.error(

          "DriveGuard Admin Dashboard:",

          requestError

        );



        setError(

          "Unable to load dashboard information."

        );

      } finally {

        setLoading(false);

        setRefreshing(false);

      }

    },

    [

      loadDrivers,

      loadEvents,

      loadHealth,

    ]

  );



  /* =======================================================

     INITIAL LOAD

  ======================================================= */



  const loadAdminTasks = useCallback(async () => {
  const adminId = localStorage.getItem(
    "driveguard_admin_user_id"
  );

  if (!adminId) {
    setTasksError("Admin user ID was not found.");
    return;
  }

  setTasksLoading(true);
  setTasksError("");

  try {
    const response = await fetch(
      `${API_BASE_URL}/tasks/admin/${encodeURIComponent(adminId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.detail || "Unable to load assigned tasks."
      );
    }

    if (!Array.isArray(data)) {
      throw new Error("The server returned an invalid task list.");
    }

    setAdminTasks(data);
  } catch (error) {
    setTasksError(
      error instanceof Error
        ? error.message
        : "Unable to load assigned tasks."
    );
  } finally {
    setTasksLoading(false);
  }
}, []);

  useEffect(() => {

    loadDashboard();



    const interval =

      window.setInterval(() => {

        loadDashboard();

      }, 5000);



    return () => {

      window.clearInterval(interval);

    };

  }, [loadDashboard]);

  useEffect(() => {
  loadAdminTasks();

  const interval = window.setInterval(() => {
    loadAdminTasks();
  }, 5000);

  return () => {
    window.clearInterval(interval);
  };
}, [loadAdminTasks]);



  /* =======================================================

     ACTIVE ALERTS

  ======================================================= */



  const activeAlerts =

    useMemo(() => {

      return events.filter(

        isActiveAlert

      );

    }, [events]);

  /* =======================================================
     DRIVER ATTENTION



  /* =======================================================

     DRIVER ATTENTION

  ======================================================= */



  const attentionDriverIds =

    useMemo(() => {

      const ids =

        new Set<number>();



      activeAlerts.forEach(

        (event) => {

          ids.add(event.user_id);

        }

      );



      healthRecords.forEach(

        (record) => {

          if (

            record.drowsy ||

            !record.face_detected

          ) {

            ids.add(record.user_id);

          }

        }

      );



      return ids;

    }, [

      activeAlerts,

      healthRecords,

    ]);



  /* =======================================================

     SAFETY SCORE

  ======================================================= */



  const safeDriverCount =

    Math.max(

      drivers.length -

        attentionDriverIds.size,

      0

    );



  const safetyPercentage =

    drivers.length > 0

      ? Math.round(

          (safeDriverCount /

            drivers.length) *

            100

        )

      : 100;



  /* =======================================================

     VEHICLES

  ======================================================= */



  const vehicleCount =

    useMemo(() => {

      const registrations =

        new Set<string>();



      drivers.forEach(

        (driver) => {

          if (

            driver.vehicle_registration

          ) {

            registrations.add(

              driver.vehicle_registration

                .trim()

                .toUpperCase()

            );

          }

        }

      );



      return registrations.size;

    }, [drivers]);



  /* =======================================================

     PAGE TITLE

  ======================================================= */



const pageTitle =
  section === "overview"
    ? "Fleet Overview"
    : section === "contact"
      ? "Driver Profiles"
      : "Task Assignment";

const pageDescription =
  section === "overview"
    ? "Monitor your fleet and driver safety."
    : section === "contact"
      ? "View registered drivers and vehicle details."
      : "Assign and manage driver tasks.";

  /* =======================================================

     SECTION NAVIGATION



     IMPORTANT:

     We only change the dashboard section.



     We do NOT navigate to separate pages here.

  ======================================================= */



  const goToOverview = () => {

    setSection("overview");

    setNotificationOpen(false);

  };



  const goToDrivers = () => {

    setSection("contact");

    setNotificationOpen(false);

  };



const goToTasks = () => {
  setSection("tasks");
  setNotificationOpen(false);
};

const handleAssignTask = async (
  event: React.FormEvent<HTMLFormElement>
) => {
  event.preventDefault();

  setTaskMessage("");
  setTaskError("");

  if (!taskForm.driver_id) {
    setTaskError("Please select a driver.");
    return;
  }

  if (!taskForm.title.trim() || !taskForm.description.trim()) {
    setTaskError("Please enter a task title and description.");
    return;
  }

  if (!taskForm.scheduled_at || Number.isNaN(new Date(taskForm.scheduled_at).getTime())) {
    setTaskError("Please select a valid scheduled date and time.");
    return;
  }

  setAssigningTask(true);

  try {
    const adminId =
      localStorage.getItem("driveguard_admin_user_id");

    if (!adminId) {
      throw new Error("Admin user ID was not found.");
    }


const response = await fetch(`${API_BASE_URL}/tasks/`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  body: JSON.stringify({
    admin_user_id: Number(adminId),
    user_id: Number(taskForm.driver_id),
    title: taskForm.title.trim(),
    description: taskForm.description.trim(),
    pickup_location: taskForm.pickup_location.trim(),
    destination: taskForm.destination.trim(),
    scheduled_at: new Date(taskForm.scheduled_at).toISOString(),
  }),
});


    const data = await response.json().catch(() => null);

  
if (!response.ok) {
  const detail = data?.detail;

  const errorMessage = Array.isArray(detail)
    ? detail
        .map((item: { msg?: string; loc?: unknown[] }) => {
          const field = item.loc?.slice(1).join(".");
          return field
            ? `${field}: ${item.msg || "Invalid value"}`
            : item.msg || JSON.stringify(item);
        })
        .join("; ")
    : typeof detail === "string"
      ? detail
      : detail
        ? JSON.stringify(detail)
        : "Unable to assign the task.";

  throw new Error(errorMessage);
}

    setTaskMessage("Task assigned successfully!");
    await loadAdminTasks();

    setTaskForm({
      driver_id: "",
      title: "",
      description: "",
      pickup_location: "",
      destination: "",
      scheduled_at: "",
    });
  } catch (error) {
    setTaskError(
      error instanceof Error
        ? error.message
        : "Something went wrong."
    );
  } finally {
    setAssigningTask(false);
  }
};
  const goToLicense = () => {
    setNotificationOpen(false);
    navigate("/admin/license-check");
  };

  const goToAlerts = () => {

  setNotificationOpen(false);



  navigate("/admin/alerts");

};

  /* =======================================================

     LOGOUT

  ======================================================= */



  const handleLogout = () => {

    if (onLogout) {

      onLogout();

      return;

    }



    localStorage.removeItem(

      "driveguard_admin_logged_in"

    );



    localStorage.removeItem(

      "driveguard_admin_authentication_status"

    );



    navigate(

      "/admin/login",

      {

        replace: true,

      }

    );

  };



  /* =======================================================

     RENDER

  ======================================================= */



  return (

    <div className="admin-dashboard">



      <style>{`



        * {

          box-sizing: border-box;

        }

.task-label {
  display: block;
  margin-bottom: 8px;
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 700;
}

.task-input {
  display: block;
  width: 100%;
  margin-top: 8px;
  padding: 12px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 10px;
  background: #080d18;
  color: #f8fafc;
  font: inherit;
  font-size: 13px;
}

.task-input:focus {
  outline: 2px solid rgba(59, 130, 246, 0.6);
  border-color: #3b82f6;
}

.task-submit {
  padding: 12px 20px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(135deg, #2563eb, #0891b2);
  color: white;
  font-weight: 800;
  cursor: pointer;
}

.task-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 520px) {
  .task-input {
    min-width: 0;
  }
}
        .admin-dashboard {

          min-height: 100vh;

          background:

            radial-gradient(

              circle at 80% 0%,

              rgba(37, 99, 235, 0.12),

              transparent 32%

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

        }



        .admin-layout {

          display: flex;

          min-height: 100vh;

        }



        /* ===================================================

           SIDEBAR

        =================================================== */



        .sidebar {

          width: 250px;

          position: fixed;

          left: 0;

          top: 0;

          bottom: 0;

          z-index: 50;

          background: #0b1120;

          border-right:

            1px solid

            rgba(148, 163, 184, 0.12);

          padding: 24px 16px;

          display: flex;

          flex-direction: column;

        }



        .brand {

          display: flex;

          align-items: center;

          gap: 12px;

          padding: 4px 8px 28px;

        }



        .brand-logo {

          width: 42px;

          height: 42px;

          border-radius: 13px;

          display: flex;

          align-items: center;

          justify-content: center;

          background:

            linear-gradient(

              135deg,

              #2563eb,

              #06b6d4

            );

          color: white;

          font-weight: 900;

        }



        .brand-name {

          font-size: 19px;

          font-weight: 900;

        }



        .brand-role {

          margin-top: 3px;

          color: #7c8ba5;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.5px;

        }



        .sidebar-label {

          color: #64748b;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.5px;

          padding: 8px 12px 10px;

        }



        .sidebar-menu {

          display: flex;

          flex-direction: column;

          gap: 6px;

        }



        .sidebar-button {

          width: 100%;

          border: 0;

          background: transparent;

          color: #91a0b8;

          padding: 12px;

          border-radius: 11px;

          display: flex;

          align-items: center;

          gap: 11px;

          cursor: pointer;

          text-align: left;

          font-size: 13px;

          font-weight: 700;

        }



        .sidebar-button:hover {

          background:

            rgba(37, 99, 235, 0.08);

          color: #dbeafe;

        }



        .sidebar-button.active {

          color: white;

          background:

            rgba(37, 99, 235, 0.18);

          box-shadow:

            inset 3px 0 0 #3b82f6;

        }



        .sidebar-alert-count {

          margin-left: auto;

          min-width: 21px;

          height: 21px;

          padding: 0 6px;

          border-radius: 999px;

          display: flex;

          align-items: center;

          justify-content: center;

          background: #ef4444;

          color: white;

          font-size: 10px;

          font-weight: 900;

        }



        .sidebar-bottom {

          margin-top: auto;

        }



        .admin-profile {

          padding: 13px 10px;

          border:

            1px solid

            rgba(148, 163, 184, 0.10);

          border-radius: 13px;

          display: flex;

          align-items: center;

          gap: 10px;

          margin-bottom: 10px;

        }



        .admin-avatar {

          width: 36px;

          height: 36px;

          border-radius: 11px;

          background:

            rgba(37, 99, 235, 0.18);

          color: #93c5fd;

          display: flex;

          align-items: center;

          justify-content: center;

          font-weight: 900;

        }



        .admin-profile-name {

          font-size: 12px;

          font-weight: 800;

          max-width: 150px;

          overflow: hidden;

          text-overflow: ellipsis;

          white-space: nowrap;

        }



        .admin-profile-company {

          margin-top: 3px;

          color: #64748b;

          font-size: 10px;

          max-width: 150px;

          overflow: hidden;

          text-overflow: ellipsis;

          white-space: nowrap;

        }



        .logout-button {

          width: 100%;

          border:

            1px solid

            rgba(148, 163, 184, 0.12);

          background: transparent;

          color: #94a3b8;

          border-radius: 11px;

          padding: 11px;

          display: flex;

          align-items: center;

          justify-content: center;

          gap: 8px;

          cursor: pointer;

          font-weight: 700;

        }



        .logout-button:hover {

          color: #fecaca;

          border-color:

            rgba(239, 68, 68, 0.30);

        }



        /* ===================================================

           MAIN

        =================================================== */



        .main {

          margin-left: 250px;

          width: calc(100% - 250px);

          min-height: 100vh;

          padding: 30px 34px;

        }



        .topbar {

          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 20px;

          margin-bottom: 28px;

        }



        .topbar-title {

          font-size: 27px;

          font-weight: 900;

          margin: 0;

        }



        .topbar-subtitle {

          margin: 6px 0 0;

          color: #7f8da5;

          font-size: 13px;

        }



        .topbar-actions {

          display: flex;

          align-items: center;

          gap: 10px;

          position: relative;

        }



        .admin-chip {

          padding: 9px 13px;

          border-radius: 12px;

          border:

            1px solid

            rgba(148, 163, 184, 0.13);

          background:

            rgba(15, 23, 42, 0.60);

          text-align: right;

        }



        .admin-chip-name {

          font-size: 12px;

          font-weight: 900;

        }



        .admin-chip-company {

          color: #64748b;

          font-size: 10px;

          margin-top: 3px;

        }



        .refresh-button,

        .notification-button {

          width: 43px;

          height: 43px;

          border-radius: 12px;

          border:

            1px solid

            rgba(148, 163, 184, 0.14);

          background:

            rgba(15, 23, 42, 0.72);

          color: #b7c3d6;

          display: flex;

          align-items: center;

          justify-content: center;

          cursor: pointer;

          position: relative;

        }



        .notification-count {

          position: absolute;

          right: -4px;

          top: -5px;

          min-width: 19px;

          height: 19px;

          border-radius: 999px;

          background: #ef4444;

          color: white;

          display: flex;

          align-items: center;

          justify-content: center;

          font-size: 9px;

          font-weight: 900;

        }



        .notification-panel {

          position: absolute;

          top: 52px;

          right: 0;

          width: 340px;

          z-index: 100;

          background: #0d1422;

          border:

            1px solid

            rgba(148, 163, 184, 0.15);

          border-radius: 16px;

          overflow: hidden;

        }



        .notification-header {

          padding: 15px 17px;

          border-bottom:

            1px solid

            rgba(148, 163, 184, 0.10);

          font-weight: 900;

        }



        .notification-item {

          padding: 14px 17px;

          border-bottom:

            1px solid

            rgba(148, 163, 184, 0.08);

        }



        .notification-item strong {

          display: block;

          font-size: 12px;

        }



        .notification-item span {

          display: block;

          margin-top: 4px;

          color: #7f8da5;

          font-size: 11px;

        }



        .notification-empty {

          padding: 22px;

          color: #64748b;

          text-align: center;

          font-size: 12px;

        }



        .error-box {

          padding: 13px 15px;

          margin-bottom: 18px;

          border-radius: 12px;

          background:

            rgba(239, 68, 68, 0.08);

          border:

            1px solid

            rgba(239, 68, 68, 0.20);

          color: #fca5a5;

          font-size: 12px;

        }



        /* ===================================================

           CARDS

        =================================================== */



        .stats-grid {

          display: grid;

          grid-template-columns:

            repeat(4, minmax(0, 1fr));

          gap: 14px;

          margin-bottom: 20px;

        }



        .stat-card {

          padding: 20px;

          border-radius: 16px;

          border:

            1px solid

            rgba(148, 163, 184, 0.11);

          background:

            #0b111e;

        }



        .stat-label {

          color: #71809a;

          font-size: 10px;

          font-weight: 900;

          letter-spacing: 1.1px;

        }



        .stat-value {

          margin-top: 9px;

          font-size: 29px;

          font-weight: 900;

        }



        .stat-note {

          margin-top: 5px;

          color: #64748b;

          font-size: 11px;

        }



        .dashboard-card {

          background:

            #0b111e;

          border:

            1px solid

            rgba(148, 163, 184, 0.11);

          border-radius: 17px;

          overflow: hidden;

        }



        .card-header {

          padding: 20px 21px;

          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 15px;

          border-bottom:

            1px solid

            rgba(148, 163, 184, 0.09);

        }



        .card-title {

          margin: 0;

          font-size: 15px;

          font-weight: 900;

        }



        .card-subtitle {

          margin: 5px 0 0;

          color: #64748b;

          font-size: 11px;

        }



        .overview-grid {

          display: grid;

          grid-template-columns:

            1.35fr .65fr;

          gap: 18px;

          margin-top: 18px;

        }



        .safety-box {

          padding: 25px;

        }



        .safety-number {

          font-size: 52px;

          font-weight: 950;

          margin-top: 8px;

        }



        .safety-number span {

          font-size: 20px;

          color: #64748b;

        }



        .safety-bar {

          height: 9px;

          margin-top: 20px;

          background: #172033;

          border-radius: 999px;

          overflow: hidden;

        }



        .safety-bar-fill {

          height: 100%;

          border-radius: inherit;

          background:

            linear-gradient(

              90deg,

              #10b981,

              #06b6d4

            );

        }



        .safety-description {

          margin-top: 13px;

          color: #7f8da5;

          font-size: 12px;

          line-height: 1.6;

        }



        /* ===================================================

           DRIVER CONTACTS

        =================================================== */



        .driver-row {

          padding: 16px 20px;

          display: grid;

          grid-template-columns:

            1.3fr 1fr 1fr .9fr;

          gap: 15px;

          align-items: center;

          border-bottom:

            1px solid

            rgba(148, 163, 184, 0.08);

        }



        .driver-row:last-child {

          border-bottom: 0;

        }



        .driver-name {

          font-size: 13px;

          font-weight: 900;

        }



        .driver-email {

          margin-top: 4px;

          color: #64748b;

          font-size: 10px;

        }



        .driver-cell {

          color: #b5c0d1;

          font-size: 11px;

        }



        .driver-cell-label {

          color: #59677d;

          font-size: 8px;

          font-weight: 900;

          letter-spacing: 1px;

          margin-bottom: 4px;

        }



        /* ===================================================

           STATUS

        =================================================== */



        .status-badge {

          padding: 6px 9px;

          border-radius: 999px;

          font-size: 9px;

          font-weight: 900;

          letter-spacing: .5px;

        }



        .status-good {

          color: #6ee7b7;

          background:

            rgba(16, 185, 129, 0.10);

        }



        .status-warning {

          color: #fcd34d;

          background:

            rgba(245, 158, 11, 0.10);

        }



        .status-danger {

          color: #fca5a5;

          background:

            rgba(239, 68, 68, 0.10);

        }



        /* ===================================================

           ALERTS

        =================================================== */



        .alert-row {

          padding: 18px 20px;

          border-bottom:

            1px solid

            rgba(148, 163, 184, 0.08);

        }



        .alert-row:last-child {

          border-bottom: 0;

        }



        .alert-top {

          display: flex;

          justify-content: space-between;

          gap: 15px;

          align-items: center;

        }



        .alert-driver {

          font-size: 13px;

          font-weight: 900;

        }



        .alert-message {

          margin-top: 9px;

          color: #c1cad8;

          font-size: 12px;

          line-height: 1.6;

          white-space: pre-line;

        }



        .alert-meta {

          display: flex;

          flex-wrap: wrap;

          gap: 10px;

          margin-top: 11px;

          color: #64748b;

          font-size: 10px;

        }



        .map-link {

          color: #60a5fa;

          text-decoration: none;

        }



        /* ===================================================

           HEALTH

        =================================================== */



        .health-grid {

          display: grid;

          grid-template-columns:

            repeat(2, minmax(0, 1fr));

          gap: 14px;

          padding: 18px;

        }



        .health-card {

          padding: 18px;

          border-radius: 14px;

          border:

            1px solid

            rgba(148, 163, 184, 0.10);

          background:

            rgba(15, 23, 42, 0.55);

        }



        .health-header {

          display: flex;

          justify-content: space-between;

          align-items: center;

          gap: 10px;

        }



        .health-name {

          font-size: 13px;

          font-weight: 900;

        }



        .health-state {

          padding: 5px 8px;

          border-radius: 999px;

          font-size: 9px;

          font-weight: 900;

        }



        .health-state.safe {

          color: #6ee7b7;

          background:

            rgba(16, 185, 129, 0.10);

        }



        .health-state.warning {

          color: #fcd34d;

          background:

            rgba(245, 158, 11, 0.10);

        }



        .health-state.danger {

          color: #fca5a5;

          background:

            rgba(239, 68, 68, 0.10);

        }



        .health-state.neutral {

          color: #93c5fd;

          background:

            rgba(59, 130, 246, 0.10);

        }



        .health-metrics {

          display: grid;

          grid-template-columns:

            repeat(3, 1fr);

          gap: 8px;

          margin-top: 18px;

        }



        .health-metric {

          padding: 11px;

          border-radius: 10px;

          background:

            rgba(2, 6, 23, 0.35);

        }



        .health-label {

          color: #59677d;

          font-size: 8px;

          font-weight: 900;

        }



        .health-value {

          margin-top: 5px;

          font-size: 15px;

          font-weight: 900;

        }



        /* ===================================================

           EMPTY

        =================================================== */



        .empty {

          padding: 45px 20px;

          text-align: center;

          color: #64748b;

          font-size: 12px;

        }



        .footer {

          padding: 25px 0 10px;

          text-align: center;

          color: #445168;

          font-size: 10px;

        }



        /* ===================================================

           RESPONSIVE

        =================================================== */



        @media (max-width: 1050px) {



          .sidebar {

            width: 215px;

          }



          .main {

            margin-left: 215px;

            width: calc(100% - 215px);

          }



          .stats-grid {

            grid-template-columns:

              repeat(2, 1fr);

          }



          .overview-grid {

            grid-template-columns: 1fr;

          }

        }



        @media (max-width: 760px) {



          .sidebar {

            position: relative;

            width: 100%;

            min-height: auto;

          }



          .admin-layout {

            display: block;

          }



          .main {

            margin-left: 0;

            width: 100%;

            padding: 20px;

          }



          .sidebar-menu {

            display: grid;

            grid-template-columns:

              repeat(2, 1fr);

          }



          .sidebar-bottom {

            margin-top: 20px;

          }



          .admin-chip {

            display: none;

          }



          .driver-row {

            grid-template-columns: 1fr 1fr;

          }



          .health-grid {

            grid-template-columns: 1fr;

          }

        }



        @media (max-width: 520px) {



          .stats-grid {

            grid-template-columns: 1fr;

          }



          .driver-row {

            grid-template-columns: 1fr;

          }



          .topbar-title {

            font-size: 23px;

          }

        }



      `}</style>



      <div className="admin-layout">



        {/* =================================================

            SIDEBAR

        ================================================= */}



        <aside className="sidebar">



          <div className="brand">



            <div className="brand-logo">

              DG

            </div>



            <div>



              <div className="brand-name">

                DriveGuard AI

              </div>



              <div className="brand-role">

                FLEET ADMINISTRATION

              </div>



            </div>



          </div>



          <div className="sidebar-label">

            OPERATIONS

          </div>



          <nav className="sidebar-menu">



            {/* FLEET OVERVIEW */}



            <button

              type="button"

              className={`sidebar-button ${

                section === "overview"

                  ? "active"

                  : ""

              }`}

              onClick={goToOverview}

            >

              <DashboardIcon />



              <span>

                Fleet Overview

              </span>

            </button>



            {/* CONTACT */}



            <button

              type="button"

              className={`sidebar-button ${

                section === "contact"

                  ? "active"

                  : ""

              }`}

              onClick={goToDrivers}

            >

              <ContactIcon />



              <span>

                Driver Contacts

              </span>

            </button>



            {/* ALERTS */}



            <button
              type="button"
              className="sidebar-button"
              onClick={goToTasks}
            >
              <TaskIcon />
              <span>Task Assignment</span>
            </button>

            <button
              type="button"
              className="sidebar-button"
              onClick={goToLicense}
            >
              <LicenseIcon />
              <span>License Check</span>
            </button>

            <button

              type="button"

              className="sidebar-button"

              onClick={goToAlerts}

            >

              <AlertIcon />



              <span>

                Alert Messages

              </span>



              {activeAlerts.length > 0 && (

                <span className="sidebar-alert-count">

                  {activeAlerts.length}

                </span>

              )}



            </button>







          </nav>



          <div className="sidebar-bottom">



            <div className="admin-profile">



              <div className="admin-avatar">

                {getInitials(

                  adminName

                )}

              </div>



              <div>



                <div className="admin-profile-name">

                  {adminName}

                </div>



                <div className="admin-profile-company">

                  {adminCompany}

                </div>



              </div>



            </div>



            <button

              type="button"

              className="logout-button"

              onClick={handleLogout}

            >

              <LogoutIcon />

              Sign Out

            </button>



          </div>



        </aside>



        {/* =================================================

            MAIN

        ================================================= */}



        <main className="main">



          {/* TOP BAR */}



          <div className="topbar">



            <div>



              <h1 className="topbar-title">

                {pageTitle}

              </h1>



              <p className="topbar-subtitle">

                {pageDescription}

              </p>



            </div>



            <div className="topbar-actions">



              <div className="admin-chip">



                <div className="admin-chip-name">

                  {adminName}

                </div>



                <div className="admin-chip-company">

                  {adminCompany}

                </div>



              </div>



              <button

                type="button"

                className="refresh-button"

                onClick={() =>

                  loadDashboard(true)

                }

                disabled={refreshing}

                title="Refresh dashboard"

              >

                <RefreshIcon />

              </button>



              <button

                type="button"

                className="notification-button"

                onClick={() =>

                  setNotificationOpen(

                    (current) =>

                      !current

                  )

                }

                title="Notifications"

              >

                <BellIcon />



                {activeAlerts.length > 0 && (

                  <span className="notification-count">

                    {activeAlerts.length}

                  </span>

                )}

              </button>



              {notificationOpen && (



                <div className="notification-panel">



                  <div className="notification-header">

                    Notifications

                  </div>



                  {activeAlerts.length ===

                  0 ? (



                    <div className="notification-empty">

                      No active emergency alerts.

                    </div>



                  ) : (



                    activeAlerts

                      .slice(0, 6)

                      .map(

                        (event) => (



                          <div

                            className="notification-item"

                            key={event.id}

                          >



                            <strong>

                              🚨{" "}

                              {event.driver?.name ||

                                "Driver"}

                            </strong>



                            <span>

                              {event.message ||

                                event.reason ||

                                "Emergency event detected."}

                            </span>



                            <span>

                              {formatDateTime(

                                event.created_at

                              )}

                            </span>



                          </div>



                        )

                      )



                  )}



                </div>



              )}



            </div>



          </div>



          {/* ERROR */}



          {error && (

            <div className="error-box">

              {error}

            </div>

          )}



          {/* LOADING */}



          {loading ? (



            <div className="dashboard-card">



              <div className="empty">

                Loading DriveGuard dashboard...

              </div>



            </div>



          ) : (



            <>



              {/* =================================================

                  FLEET OVERVIEW



                  IMPORTANT:

                  NO EMERGENCY ACTIVITY HERE.

              ================================================= */}



              {section === "overview" && (



                <>



                  <div className="stats-grid">



                    <div className="stat-card">



                      <div className="stat-label">

                        FLEET DRIVERS

                      </div>



                      <div className="stat-value">

                        {drivers.length}

                      </div>



                      <div className="stat-note">

                        Drivers registered

                        under this administrator

                      </div>



                    </div>



                    <div className="stat-card">



                      <div className="stat-label">

                        VEHICLES

                      </div>



                      <div className="stat-value">

                        {vehicleCount}

                      </div>



                      <div className="stat-note">

                        Registered vehicles

                      </div>



                    </div>



                    <div className="stat-card">



                      <div className="stat-label">

                        ACTIVE ALERTS

                      </div>



                      <div className="stat-value">

                        {activeAlerts.length}

                      </div>



                      <div className="stat-note">

                        Current safety alerts

                      </div>



                    </div>



                    <div className="stat-card">



                      <div className="stat-label">

                        SAFETY SCORE

                      </div>



                      <div className="stat-value">

                        {safetyPercentage}%

                      </div>



                      <div className="stat-note">

                        Current fleet safety

                      </div>



                    </div>



                  </div>



                  <div className="overview-grid">



                    {/* SAFETY */}



                    <section className="dashboard-card">



                      <div className="card-header">



                        <div>



                          <h2 className="card-title">

                            Fleet Safety

                          </h2>



                          <p className="card-subtitle">

                            Current safety condition

                            of your fleet.

                          </p>



                        </div>



                        <span

                          className={

                            activeAlerts.length === 0

                              ? "status-badge status-good"

                              : activeAlerts.length >= 3

                                ? "status-badge status-danger"

                                : "status-badge status-warning"

                          }

                        >

                          {activeAlerts.length === 0

                            ? "GOOD"

                            : activeAlerts.length >= 3

                              ? "CRITICAL"

                              : "ATTENTION"}

                        </span>



                      </div>



                      <div className="safety-box">



                        <div className="stat-label">

                          SAFETY SCORE

                        </div>



                        <div className="safety-number">

                          {safetyPercentage}

                          <span>%</span>

                        </div>



                        <div className="safety-bar">



                          <div

                            className="safety-bar-fill"

                            style={{

                              width:

                                `${safetyPercentage}%`,

                            }}

                          />



                        </div>



                        <div className="safety-description">



                          {safeDriverCount} driver

                          {safeDriverCount === 1

                            ? ""

                            : "s"} currently

                          without an active

                          safety concern.



                        </div>



                      </div>



                    </section>



                    {/* ADMINISTRATOR */}



                    <section className="dashboard-card">



                      <div className="card-header">



                        <div>



                          <h2 className="card-title">

                            Administrator

                          </h2>



                          <p className="card-subtitle">

                            Fleet administrator

                            information.

                          </p>



                        </div>



                      </div>



                      <div className="safety-box">



                        <div className="driver-name">

                          {adminName}

                        </div>



                        <div className="driver-email">

                          {adminEmail ||

                            "Email unavailable"}

                        </div>



                        <div

                          className="driver-cell"

                          style={{

                            marginTop: 12,

                          }}

                        >



                          <div className="driver-cell-label">

                                ORGANIZATION ID


                          </div>



                         {adminOrganizationId || "Not available"}



                        </div>



                        <div

                          className="driver-cell"

                          style={{

                            marginTop: 12,

                          }}

                        >



                          <div className="driver-cell-label">

                            PHONE

                          </div>



                          {adminPhone ||

                            "Phone unavailable"}



                        </div>



                      </div>



                    </section>



                  </div>



                </>



              )}



              {/* =================================================

                  DRIVER CONTACTS

              ================================================= */}



              {section === "contact" && (



                <section className="dashboard-card">



                  <div className="card-header">



                    <div>



                      <h2 className="card-title">

                        Driver Contacts

                      </h2>



                      <p className="card-subtitle">

                        Drivers belonging to this

                        administrator.

                      </p>



                    </div>



                    <button

                      type="button"

                      className="status-badge status-good"

                      style={{

                        border: 0,

                        cursor: "pointer",

                      }}

                      onClick={() =>

                        navigate(

                          "/admin/drivers/add"

                        )

                      }

                    >

                      + ADD DRIVER

                    </button>



                  </div>



                  {drivers.length === 0 ? (



                    <div className="empty">



                      No fleet drivers found

                      for this administrator.



                    </div>



                  ) : (



                    <div>



                      {drivers.map(

                        (driver) => (



                          <div

                            className="driver-row"

                            key={driver.id}

                          >



                            <div>



                              <div className="driver-name">

                                {driver.full_name ||

                                  "Unknown Driver"}

                              </div>



                              <div className="driver-email">

                                {driver.email ||

                                  "Email unavailable"}

                              </div>



                            </div>



                            <div className="driver-cell">



                              <div className="driver-cell-label">

                                PHONE

                              </div>



                              {driver.phone ||

                                "Phone unavailable"}



                            </div>



                            <div className="driver-cell">



                              <div className="driver-cell-label">

                                VEHICLE

                              </div>



                              {driver.vehicle ||

                                "Vehicle unavailable"}



                            </div>



                            <div className="driver-cell">



                              <div className="driver-cell-label">

                                REGISTRATION

                              </div>



                              {driver.vehicle_registration ||

                                "Not available"}



                            </div>



                          </div>



                        )

                      )}



                    </div>



                  )}



                </section>



              )}
{/* TASK ASSIGNMENT */}
{section === "tasks" && (
  <>
  <div className="dashboard-card">
    <div className="card-header">
      <div>
        <h2 className="card-title">Assign New Task</h2>
        <p className="card-subtitle">
          Create and assign a task to a registered driver.
        </p>
      </div>
    </div>

    <form
      onSubmit={handleAssignTask}
      style={{
        padding: "24px",
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: "18px",
      }}
    >

      <label>
        <span className="task-label">Select Driver *</span>
        <select
          required
          value={taskForm.driver_id}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              driver_id: event.target.value,
            }))
          }
          className="task-input"
        >
          <option value="">Choose a driver</option>
          {approvedDrivers.map((driver: AdminDriver) => (
            <option key={driver.id} value={driver.user_id}>
              {driver.full_name || driver.email || `Driver ${driver.user_id}`}
            </option>
          ))}
          {approvedDrivers.length === 0 && (
            <option value="" disabled>
              No drivers found. Please check driver registration.
            </option>
          )}
        </select>
      </label>

      <label>
        <span className="task-label">Task Title *</span>
        <input
          required
          className="task-input"
          value={taskForm.title}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              title: event.target.value,
            }))
          }
          placeholder="e.g. Complete vehicle safety check"
        />
      </label>

      <label>
        <span className="task-label">Pickup Location</span>
        <input
          className="task-input"
          value={taskForm.pickup_location}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              pickup_location: event.target.value,
            }))
          }
          placeholder="Enter pickup location"
        />
      </label>

      <label>
        <span className="task-label">Destination</span>
        <input
          className="task-input"
          value={taskForm.destination}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              destination: event.target.value,
            }))
          }
          placeholder="Enter destination"
        />
      </label>

      <label>
        <span className="task-label">Scheduled Date and Time</span>
        <input
          required
          type="datetime-local"
          className="task-input"
          value={taskForm.scheduled_at}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              scheduled_at: event.target.value,
            }))
          }
        />
      </label>

      <label style={{ gridColumn: "1 / -1" }}>
        <span className="task-label">Task Description *</span>
        <textarea
          required
          rows={4}
          className="task-input"
          value={taskForm.description}
          onChange={(event) =>
            setTaskForm((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          placeholder="Describe the task and any safety instructions"
        />
      </label>

      {taskMessage && (
        <p
          role="status"
          style={{ color: "#6ee7b7", gridColumn: "1 / -1" }}
        >
          {taskMessage}
        </p>
      )}

      {taskError && (
        <p
          role="alert"
          style={{ color: "#fca5a5", gridColumn: "1 / -1" }}
        >
          {taskError}
        </p>
      )}

      <div style={{ gridColumn: "1 / -1" }}>
        <button
          type="submit"
          disabled={assigningTask}
          className="task-submit"
        >
          {assigningTask ? "Assigning..." : "Assign Task"}
        </button>
      </div>
    </form>
  </div>

<section
  className="dashboard-card"
  style={{ marginTop: 22 }}
>
  <div className="card-header">
    <div>
      <h2 className="card-title">Assigned Task Monitoring</h2>
      <p className="card-subtitle">
        Monitor driver acknowledgement and trip completion.
      </p>
    </div>

    <button
      type="button"
      className="task-submit"
      onClick={() => loadAdminTasks()}
      disabled={tasksLoading}
    >
      {tasksLoading ? "Refreshing..." : "Refresh Tasks"}
    </button>
  </div>

  {tasksError && (
    <div className="empty" role="alert">
      {tasksError}
    </div>
  )}

  {!tasksError && !tasksLoading && adminTasks.length === 0 && (
    <div className="empty">
      No assigned tasks found.
    </div>
  )}

  {adminTasks.map((task) => {
    const driver = drivers.find(
      (item) => item.user_id === task.user_id
    );

    const status = String(task.status || "assigned").toLowerCase();

    const statusLabel: Record<string, string> = {
      assigned: "Assigned",
      acknowledged: "Acknowledged",
      in_progress: "In Progress",
      completed: "Completed",
    };

    const statusClass =
      status === "completed"
        ? "status-good"
        : status === "acknowledged" || status === "in_progress"
          ? "status-warning"
          : "";

    return (
      <article
        key={task.id}
        style={{
          padding: 20,
          borderBottom: "1px solid rgba(148,163,184,0.12)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div className="driver-cell-label">
              TASK #{task.id}
            </div>

            <h3 style={{ margin: "8px 0", fontSize: 16 }}>
              {task.title}
            </h3>

            <div className="driver-email">
              Driver: {driver?.full_name || `Driver #${task.user_id}`}
            </div>
          </div>

          <span className={`status-badge ${statusClass}`}>
            {statusLabel[status] || status.replaceAll("_", " ")}
          </span>
        </div>

        {task.description && (
          <p
            style={{
              color: "#cbd5e1",
              fontSize: 12,
              lineHeight: 1.7,
              whiteSpace: "pre-wrap",
            }}
          >
            {task.description}
          </p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginTop: 16,
          }}
        >
          <div className="driver-cell">
            <div className="driver-cell-label">PICKUP</div>
            {task.pickup_location}
          </div>

          <div className="driver-cell">
            <div className="driver-cell-label">DESTINATION</div>
            {task.destination}
          </div>

          <div className="driver-cell">
            <div className="driver-cell-label">SCHEDULED TIME</div>
            {formatDateTime(task.scheduled_at)}
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 10,
            background: "rgba(15,23,42,0.7)",
            color: status === "completed" ? "#6ee7b7" : "#cbd5e1",
            fontSize: 12,
          }}
        >
          {status === "assigned" &&
            "Waiting for the driver to acknowledge the task."}

          {status === "acknowledged" &&
            "The driver has confirmed that they received and read the task."}

          {status === "in_progress" &&
            "The driver has started the trip. Completion is pending."}

          {status === "completed" &&
            "The driver has marked this task as completed."}
        </div>
      </article>
    );
  })}
</section>
</>
)}


              {/* =================================================

                  ALERT MESSAGES



                  Existing working alert functionality

                  is preserved.

              ================================================= */}





            </>



          )}



          <div className="footer">

            DriveGuard AI • Fleet Safety Monitoring System

          </div>



        </main>



      </div>



    </div>

  );

}



export default AdminDashboard;