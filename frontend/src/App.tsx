import { useEffect, useState } from "react";

import {

  BrowserRouter,

  Navigate,

  Route,

  Routes,

  useNavigate,

} from "react-router-dom";

// =========================================================

// DRIVER IMPORTS

// =========================================================

import RoleSelection from "./pages/RoleSelection";

import DriverEntry from "./pages/DriverEntry";

import TransportDetails from "./TransportDetails";

import VehicleDetails from "./pages/VehicleDetails";

import SafetySettings from "./pages/SafetySettings";

import Login from "./pages/Login";

import Register from "./pages/Register";

import ForgotPassword from "./pages/ForgotPassword";

import ResetPassword from "./pages/ResetPassword";

import License from "./pages/License";

import PersonalDetails from "./pages/PersonalDetails";

import Dashboard from "./pages/Dashboard";

import Tasks from "./pages/Tasks";

import Home from "./pages/Home";

import Profile from "./pages/Profile";

import TripHistory from "./pages/TripHistory";

// =========================================================

// ADMIN IMPORTS

// =========================================================

import AdminEntry from "./pages/AdminEntry";

import AdminLogin from "./pages/AdminLogin";

import AdminDetails from "./pages/AdminDetails";

import TransportOrganizationDetails from "./pages/TransportOrganizationDetails";

import AdminDashboard from "./pages/AdminDashboard";

import AdminRegister from "./pages/AdminRegister";

import AdminDrivers from "./pages/AdminDrivers";

import AdminAddDriver from "./pages/AdminAddDriver";

import AdminAlerts from "./pages/AdminAlerts";

import AdminLicenseCheck from "./pages/AdminLicenseCheck";

// =========================================================

// CSS

// =========================================================

import "./App.css";

// =========================================================

// ADMIN SESSION HELPERS

// =========================================================

function getAdminLoggedIn() {

  return (

    localStorage.getItem("driveguard_admin_logged_in") ===

    "true"

  );

}

function getAdminProfileComplete() {

  return (

    localStorage.getItem(

      "driveguard_admin_profile_complete",

    ) === "true"

  );

}

function getAdminIdentityReady() {

  return (

    localStorage.getItem(

      "driveguard_admin_identity_ready",

    ) === "true"

  );

}

function getAdminOrganizationComplete() {

  return (

    localStorage.getItem(

      "driveguard_admin_organization_complete",

    ) === "true"

  );

}

// =========================================================

// DRIVER SESSION HELPERS

// =========================================================

function getDriverLoggedIn() {

  return (

    localStorage.getItem("driveguard_logged_in") ===

    "true"

  );

}

function getDriverProfileComplete() {

  return (

    localStorage.getItem(

      "driveguard_profile_complete",

    ) === "true"

  );

}

function getTransportComplete() {

  return (

    localStorage.getItem(

      "driveguard_transport_complete",

    ) === "true"

  );

}

function getVehicleComplete() {

  return (

    localStorage.getItem(

      "driveguard_vehicle_complete",

    ) === "true"

  );

}



// =========================================================

// DRIVER NEXT PAGE

// =========================================================


function LoginPage() {
  const navigate = useNavigate();

  return (
    <Login
      onLogin={async () => {
        const userId = localStorage.getItem(
          "driveguard_user_id"
        );

        if (!userId) {
          navigate("/login", { replace: true });
          return;
        }

        try {
          const response = await fetch(
            `http://127.0.0.1:8000/license/status/${encodeURIComponent(userId)}`
          );

          if (!response.ok) {
  navigate("/dashboard", { replace: true });
  return;
}

          const data = await response.json();

          const status = String(
            data.verification_status || ""
          ).toLowerCase();

          const expiryStatus = String(
            data.expiry_status || ""
          ).toLowerCase();

          const isApproved =
            status === "approved" ||
            status === "verified";

          const isExpired = expiryStatus === "expired";

          if (isApproved && !isExpired) {
            localStorage.setItem(
              "driveguard_license_submitted",
              "true"
            );

            navigate("/dashboard", { replace: true });
          } else {
            localStorage.removeItem(
              "driveguard_license_submitted"
            );

            navigate("/license", { replace: true });
          }
        } catch (error) {
  console.error(
    "Could not check licence status:",
    error
  );

  navigate("/dashboard", { replace: true });
}
      }}
      onRegister={() => {
        navigate("/register");
      }}
      onForgotPassword={() => {
        navigate("/forgot-password");
      }}
      
    />
  );
}

// =========================================================

// ROOT PAGE

// =========================================================

//

// /

//   ↓

// Home Page

//

// =========================================================

function RootPage() {

  return (

    <Navigate

      to="/home"

      replace

    />

  );

}

// =========================================================

// WORKSPACE PAGE

// =========================================================

//

// Home

//   ↓ Get Started

//   ↓

// Driver / Travel Admin

//

// =========================================================

function WorkspacePage() {

  const navigate = useNavigate();

  return (

    <RoleSelection

      onDriver={() => {

        navigate("/driver");

      }}

      onAdmin={() => {

        navigate("/admin");

      }}

    />

  );

}

// =========================================================

// DRIVER ENTRY

// =========================================================

function DriverEntryPage() {

  const navigate = useNavigate();

  return (

    <DriverEntry

      // New Driver

      onNewDriver={() => {

        navigate("/register");

      }}

      // Existing Driver

      onExistingDriver={() => {

        navigate("/login");

      }}

      // Back → Workspace

      onBack={() => {

        navigate("/workspace");

      }}

    />

  );

}

// =========================================================

// ADMIN ENTRY

// =========================================================

function AdminEntryPage() {

  const navigate = useNavigate();

  return (

    <AdminEntry

      // New Admin

      onNewAdmin={() => {

        navigate("/admin/register");

      }}

      // Existing Admin

      onExistingAdmin={() => {

        navigate("/admin/login");

      }}

      // Back → Workspace

      onBack={() => {

        navigate("/workspace");

      }}

    />

  );

}

// =========================================================

// ADMIN REGISTER

// =========================================================

function AdminRegisterPage() {

  const navigate = useNavigate();

  return (

    <AdminRegister

      onRegistered={() => {

        localStorage.removeItem(

          "driveguard_admin_profile_complete",

        );

        localStorage.removeItem(

          "driveguard_admin_identity_ready",

        );

        localStorage.removeItem(

          "driveguard_admin_organization_complete",

        );

        navigate("/admin/details", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/admin");

      }}

    />

  );

}

// =========================================================

// ADMIN LOGIN

// =========================================================

function AdminLoginPage() {

  const navigate = useNavigate();

  return (

    <AdminLogin

      onLogin={() => {

        localStorage.setItem(

          "driveguard_admin_logged_in",

          "true",

        );

        // Admin personal details not complete

        if (

          !getAdminProfileComplete() ||

          !getAdminIdentityReady()

        ) {

          navigate("/admin/details", {

            replace: true,

          });

          return;

        }

        // Organization not complete

        if (!getAdminOrganizationComplete()) {

          navigate("/admin/organization", {

            replace: true,

          });

          return;

        }

        // Everything complete

        navigate("/admin/dashboard", {

          replace: true,

        });

      }}

      onProfileRequired={() => {

        localStorage.setItem(

          "driveguard_admin_logged_in",

          "true",

        );

        navigate("/admin/details", {

          replace: true,

        });

      }}

      onOrganizationRequired={() => {

        localStorage.setItem(

          "driveguard_admin_logged_in",

          "true",

        );

        navigate("/admin/organization", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/admin");

      }}

    />

  );

}

// =========================================================

// ADMIN DETAILS

// =========================================================

function AdminDetailsPage() {

  const navigate = useNavigate();

  return (

    <AdminDetails

      onComplete={() => {

        localStorage.setItem(

          "driveguard_admin_profile_complete",

          "true",

        );

        localStorage.setItem(

          "driveguard_admin_identity_ready",

          "true",

        );

        localStorage.removeItem(

          "driveguard_admin_organization_complete",

        );

        navigate("/admin/organization", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/admin/login");

      }}

    />

  );

}

// =========================================================

// ADMIN TRANSPORT ORGANIZATION

// =========================================================

function AdminTransportOrganizationPage() {

  const navigate = useNavigate();

  return (

    <TransportOrganizationDetails

      onComplete={() => {

        localStorage.setItem(

          "driveguard_admin_organization_complete",

          "true",

        );

        navigate("/admin/dashboard", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/admin/details");

      }}

    />

  );

}

// =========================================================

// ADMIN DASHBOARD

// =========================================================

function AdminDashboardPage() {

  const navigate = useNavigate();

  // Admin not logged in

  if (!getAdminLoggedIn()) {

    return (

      <Navigate

        to="/admin/login"

        replace

      />

    );

  }

  // Admin profile not complete

  if (

    !getAdminProfileComplete() ||

    !getAdminIdentityReady()

  ) {

    return (

      <Navigate

        to="/admin/details"

        replace

      />

    );

  }

  // Organization not complete

  if (!getAdminOrganizationComplete()) {

    return (

      <Navigate

        to="/admin/organization"

        replace

      />

    );

  }

  // Everything complete

  return (

    <AdminDashboard

      onLogout={() => {

        localStorage.removeItem(

          "driveguard_admin_logged_in",

        );

        localStorage.removeItem(

          "driveguard_admin_authentication_status",

        );

        navigate("/admin", {

          replace: true,

        });

      }}

    />

  );

}

// =========================================================

// ADMIN LOGOUT

// =========================================================

function AdminLogoutHandler() {

  const navigate = useNavigate();

  const handleLogout = () => {

    localStorage.removeItem(

      "driveguard_admin_logged_in",

    );

    localStorage.removeItem(

      "driveguard_admin_authentication_status",

    );

    navigate("/admin", {

      replace: true,

    });

  };

  handleLogout();

  return null;

}


// =========================================================

// DRIVER REGISTER

// =========================================================

function RegisterPage() {

  const navigate = useNavigate();

  return (

    <Register

      onRegistered={() => {

        navigate("/personal", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/driver");

      }}

    />

  );

}

// =========================================================

// FORGOT PASSWORD

// =========================================================

function ForgotPasswordPage() {

  const navigate = useNavigate();

  return (

    <ForgotPassword

      onBack={() => {

        navigate("/login");

      }}

      onResetReady={(

        token: string,

      ) => {

        sessionStorage.setItem(

          "driveguard_reset_token",

          token,

        );

        navigate("/reset-password");

      }}

    />

  );

}

// =========================================================

// RESET PASSWORD

// =========================================================

function ResetPasswordPage() {

  const navigate = useNavigate();

  const [resetToken] = useState(() => {

    return (

      sessionStorage.getItem(

        "driveguard_reset_token",

      ) || ""

    );

  });

  return (

    <ResetPassword

      token={resetToken}

      onComplete={() => {

        sessionStorage.removeItem(

          "driveguard_reset_token",

        );

        navigate("/login");

      }}

    />

  );

}

// =========================================================

// DRIVER PERSONAL DETAILS

// =========================================================

function PersonalDetailsPage() {

  const navigate = useNavigate();

  const loggedIn =

    localStorage.getItem(

      "driveguard_logged_in",

    ) === "true";

  const userId =

    localStorage.getItem(

      "driveguard_user_id",

    );

  if (!loggedIn || !userId) {

    return (

      <Navigate

        to="/register"

        replace

      />

    );

  }

  return (

    <PersonalDetails

      onComplete={() => {

        localStorage.setItem(

          "driveguard_profile_complete",

          "true",

        );

        navigate("/transport", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/register");

      }}

    />

  );

}

// =========================================================

// DRIVER TRANSPORT DETAILS

// =========================================================

function TransportDetailsPage() {

  const navigate = useNavigate();

  return (

    <TransportDetails

      onComplete={() => {

        localStorage.setItem(

          "driveguard_transport_complete",

          "true",

        );

        navigate("/vehicle", {

          replace: true,

        });

      }}

      onBack={() => {

        navigate("/personal");

      }}

    />

  );

}

// =========================================================

// DRIVER VEHICLE DETAILS

// =========================================================

function VehicleDetailsPage() {

  const navigate = useNavigate();

  return (

    <VehicleDetails

      onComplete={() => {

        localStorage.setItem(

          "driveguard_vehicle_complete",

          "true",

        );

        navigate("/license", {

  replace: true,

});

      }}

      onBack={() => {

        navigate("/transport");

      }}

    />

  );

}

function DriverLicensePage() {

  if (!getDriverLoggedIn()) {

    return <Navigate to="/driver" replace />;

  }

  if (!getDriverProfileComplete()) {

    return <Navigate to="/personal" replace />;

  }

  if (!getTransportComplete()) {

    return <Navigate to="/transport" replace />;

  }

  if (!getVehicleComplete()) {

    return <Navigate to="/vehicle" replace />;

  }

  return <License />;

}

// =========================================================

// DRIVER DASHBOARD

// =========================================================


function DriverDashboardPage() {
  const [checkingLicense, setCheckingLicense] = useState(true);
  const [licenseApproved, setLicenseApproved] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    const verifyLicense = async () => {
      if (!getDriverLoggedIn()) {
        navigate("/login", { replace: true });
        return;
      }

      const userId = localStorage.getItem("driveguard_user_id");

      if (!userId) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(
          `http://127.0.0.1:8000/license/status/${encodeURIComponent(userId)}`
        );

        const data = await response.json().catch(() => ({}));

        const status = String(
          data.verification_status || ""
        ).toLowerCase();

        const expiryStatus = String(
          data.expiry_status || ""
        ).toLowerCase();

        const approved =
          response.ok &&
          (status === "approved" || status === "verified") &&
          expiryStatus !== "expired";

        if (cancelled) return;

        setLicenseApproved(approved);

        if (approved) {
          localStorage.setItem(
            "driveguard_license_submitted",
            "true"
          );
        } else {
          localStorage.removeItem(
            "driveguard_license_submitted"
          );
        }
      } catch (error) {
        console.error("Could not verify driving licence:", error);

        if (!cancelled) {
          setLicenseApproved(false);
          localStorage.removeItem("driveguard_license_submitted");
        }
      } finally {
        if (!cancelled) {
          setCheckingLicense(false);
        }
      }
    };

    void verifyLicense();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (!getDriverLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (checkingLicense) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#070d18",
          color: "#f1f5f9",
        }}
      >
        Checking driving licence approval...
      </div>
    );
  }

  if (!licenseApproved) {
    return <Navigate to="/license" replace />;
  }

  return <Dashboard />;
}

// =========================================================

// APP

// =========================================================

function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* =================================================

            HOME PAGE

           ================================================= */}

        <Route

          path="/"

          element={<RootPage />}

        />

        <Route

          path="/home"

          element={<Home />}

        />

        {/* =================================================

            DRIVER / ADMIN SELECTION

           ================================================= */}

        <Route

          path="/workspace"

          element={<WorkspacePage />}

        />

        {/* =================================================

            DRIVER ENTRY

           ================================================= */}

        <Route

          path="/driver"

          element={<DriverEntryPage />}

        />

        {/* =================================================

            DRIVER LOGIN

           ================================================= */}

        <Route

          path="/login"

          element={<LoginPage />}

        />

        {/* =================================================

            DRIVER REGISTER

           ================================================= */}

        <Route

          path="/register"

          element={<RegisterPage />}

        />

        {/* =================================================

            FORGOT PASSWORD

           ================================================= */}

        <Route

          path="/forgot-password"

          element={<ForgotPasswordPage />}

        />

        {/* =================================================

            RESET PASSWORD

           ================================================= */}

        <Route

          path="/reset-password"

          element={<ResetPasswordPage />}

        />

        {/* =================================================

            DRIVER PERSONAL DETAILS

           ================================================= */}

        <Route

          path="/personal"

          element={<PersonalDetailsPage />}

        />

        {/* =================================================

            DRIVER TRANSPORT

           ================================================= */}

        <Route

          path="/transport"

          element={<TransportDetailsPage />}

        />

        {/* =================================================

            DRIVER VEHICLE

           ================================================= */}

        <Route

          path="/vehicle"

          element={<VehicleDetailsPage />}

        />

        {/* =================================================

            DRIVER DASHBOARD

           ================================================= */}

        <Route

          path="/dashboard"

          element={<DriverDashboardPage />}

        />

        <Route path="/profile" element={<Profile />} />

        <Route

  path="/tasks"

  element={<Tasks />}

/>
<Route
  path="/trip-history"
  element={<TripHistory />}
/>

<Route

  path="/safety-settings"

  element={<SafetySettings />}

/>

<Route

  path="/license"

  element={<DriverLicensePage />}

/>

        {/* =================================================

            ADMIN ENTRY

           ================================================= */}

        <Route

          path="/admin"

          element={<AdminEntryPage />}

        />

        {/* =================================================

            ADMIN REGISTER

           ================================================= */}

        <Route

          path="/admin/register"

          element={<AdminRegisterPage />}

        />

        {/* =================================================

            ADMIN LOGIN

           ================================================= */}

        <Route

          path="/admin/login"

          element={<AdminLoginPage />}

        />

        {/* =================================================

            ADMIN DETAILS

           ================================================= */}

        <Route

          path="/admin/details"

          element={<AdminDetailsPage />}

        />

        {/* =================================================

            ADMIN ORGANIZATION

           ================================================= */}

        <Route

          path="/admin/organization"

          element={

            <AdminTransportOrganizationPage />

          }

        />

        {/* =================================================

            ADMIN DASHBOARD

           ================================================= */}

        <Route

          path="/admin/dashboard"

          element={<AdminDashboardPage />}

        />

        {/* =================================================

            ADMIN DRIVERS

           ================================================= */}

        <Route

          path="/admin/drivers"

          element={<AdminDrivers />}

        />

        {/* =================================================

            ADMIN ADD DRIVER

           ================================================= */}

<Route

  path="/admin/license-check"

  element={<AdminLicenseCheck />}

/>

        <Route

          path="/admin/drivers/add"

          element={<AdminAddDriver />}

        />

        {/* =================================================

            ADMIN ALERTS

           ================================================= */}

        <Route

          path="/admin/alerts"

          element={<AdminAlerts />}

        />

        {/* =================================================

            ADMIN HEALTH

           ================================================= */}

        {/* =================================================

            ADMIN LOGOUT

           ================================================= */}

        <Route

          path="/admin/logout"

          element={<AdminLogoutHandler />}

        />

        {/* =================================================

            UNKNOWN URL

           ================================================= */}

        <Route

          path="*"

          element={

            <Navigate

              to="/"

              replace

            />

          }

        />

      </Routes>

    </BrowserRouter>

  );

}

export default App;