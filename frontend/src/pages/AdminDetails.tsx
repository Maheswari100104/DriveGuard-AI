import {
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from "react";


// =========================================================
// PROPS
// =========================================================

interface AdminDetailsProps {
  onComplete: () => void;
  onBack: () => void;
}


// =========================================================
// ADMIN PROFILE
// =========================================================

interface AdminProfile {
  email: string;
  fullName: string;
  phone: string;
  address: string;
}


// =========================================================
// BACKEND RESPONSE
// =========================================================

interface AdminProfileResponse {
  message?: string;
  id?: number;
  email?: string;
  full_name?: string;
  company_name?: string;
  phone?: string;
  address?: string;
  profile_complete?: boolean;
  organization_complete?: boolean;
  authentication_status?: string;
  detail?: string;
}


// =========================================================
// COMPONENT
// =========================================================

function AdminDetails({
  onComplete,
  onBack,
}: AdminDetailsProps) {

  // =======================================================
  // REGISTERED ADMIN EMAIL
  // =======================================================

  const registeredAdminEmail =
    localStorage.getItem(
      "driveguard_admin_email",
    ) || "";


  // =======================================================
  // ADMIN USER ID
  // =======================================================

  const adminUserId =
    localStorage.getItem(
      "driveguard_admin_user_id",
    ) || "";


  // =======================================================
  // LOAD EXISTING ADMIN PROFILE
  // =======================================================

  const existingProfile =
    localStorage.getItem(
      "driveguard_admin_profile",
    );


  let savedProfile: Partial<AdminProfile> = {};

  if (existingProfile) {
    try {
      const parsed = JSON.parse(
        existingProfile,
      );

      savedProfile = {
        email:
          parsed.email || "",

        fullName:
          parsed.fullName || "",

        phone:
          parsed.phone || "",

        address:
          parsed.address || "",
      };
    } catch {
      savedProfile = {};
    }
  }


  // =======================================================
  // STATE
  // =======================================================

  const [email] = useState(
    registeredAdminEmail ||
      savedProfile.email ||
      "",
  );

  const [fullName, setFullName] = useState(
    savedProfile.fullName || "",
  );

  const [phone, setPhone] = useState(
    savedProfile.phone || "",
  );

  const [address, setAddress] = useState(
    savedProfile.address || "",
  );

  const [error, setError] = useState("");

  const [loading, setLoading] =
    useState(false);

  const [profileCreated, setProfileCreated] =
    useState(false);


  // =======================================================
  // SUBMIT
  // =======================================================

  const handleSubmit = async (
    event: SyntheticEvent<HTMLFormElement>,
  ) => {

    event.preventDefault();

    if (
      loading ||
      profileCreated
    ) {
      return;
    }

    setError("");


    // =====================================================
    // ADMIN USER ID
    // =====================================================

    if (!adminUserId) {

      setError(
        "Admin account information could not be found. Please return to Admin Login and sign in again.",
      );

      return;
    }


    // =====================================================
    // ADMIN EMAIL
    // =====================================================

    if (!email.trim()) {

      setError(
        "Registered admin email could not be found. Please return to Admin Login and sign in again.",
      );

      return;
    }


    // =====================================================
    // FULL NAME
    // =====================================================

    if (!fullName.trim()) {

      setError(
        "Please enter the administrator name.",
      );

      return;
    }


    // =====================================================
    // PHONE
    // =====================================================
if (!phone.trim()) {
  setError("Please enter a contact phone number.");
  return;
}

const normalizedPhone = phone.trim().replace(/[\s-]/g, "");
const digitsOnly = normalizedPhone.replace(/^\+91/, "");

if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
  setError("Enter a valid 10-digit Indian mobile number.");
  return;
}


    // =====================================================
    // ADDRESS
    // =====================================================

    if (!address.trim()) {

      setError(
        "Please enter the administrator address.",
      );

      return;
    }


    // =====================================================
    // START SAVING
    // =====================================================

    setLoading(true);


    // =====================================================
    // PREPARE ADMIN PROFILE
    // =====================================================

    const adminProfile: AdminProfile = {

      email:
        email
          .trim()
          .toLowerCase(),

      fullName:
        fullName.trim(),

      phone:
        phone.trim(),

      address:
        address.trim(),
    };


    // =====================================================
    // SAVE TO BACKEND
    // =====================================================

    try {

      const response = await fetch(
        `http://127.0.0.1:8000/admin/profile/${adminUserId}`,
        {
          method: "PUT",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({

            full_name:
              adminProfile.fullName,

            phone:
              adminProfile.phone,

            address:
              adminProfile.address,
          }),
        },
      );


      // ===================================================
      // READ RESPONSE
      // ===================================================

      let data:
        | AdminProfileResponse
        | null = null;

      try {

        data = await response.json();

      } catch {

        data = null;
      }


      // ===================================================
      // BACKEND ERROR
      // ===================================================

      if (!response.ok) {

        const backendMessage =
          data?.detail ||
          data?.message ||
          null;

        setError(
          backendMessage ||
            "Unable to save the administrator details. Please try again.",
        );

        setLoading(false);

        return;
      }


      // ===================================================
      // VERIFY ADMIN PROFILE
      // ===================================================

      if (
        !data ||
        data.profile_complete !== true
      ) {

        setError(
          "The administrator details were saved, but the profile is still incomplete. Please check all required fields.",
        );

        setLoading(false);

        return;
      }


      // ===================================================
      // SAVE ADMIN PROFILE LOCALLY
      // ===================================================

      localStorage.setItem(
        "driveguard_admin_profile",
        JSON.stringify(
          adminProfile,
        ),
      );


      // ===================================================
      // SAVE INDIVIDUAL VALUES
      // =====================================================

      localStorage.setItem(
        "driveguard_admin_email",
        adminProfile.email,
      );

      localStorage.setItem(
        "driveguard_admin_name",
        adminProfile.fullName,
      );

      localStorage.setItem(
        "driveguard_admin_phone",
        adminProfile.phone,
      );

      localStorage.setItem(
        "driveguard_admin_address",
        adminProfile.address,
      );


      // ===================================================
      // REMOVE OLD COMPANY VALUE
      // ===================================================

      localStorage.removeItem(
        "driveguard_admin_company",
      );


      // ===================================================
      // MARK ADMIN DETAILS COMPLETE
      // ===================================================

      localStorage.setItem(
        "driveguard_admin_profile_complete",
        "true",
      );


      // ===================================================
      // ADMIN IDENTITY
      // ===================================================

      localStorage.setItem(
        "driveguard_admin_identity_ready",
        "true",
      );


      // ===================================================
      // AUTHENTICATION STATUS
      // ===================================================

      localStorage.setItem(
        "driveguard_admin_authentication_status",
        "verified",
      );


      // ===================================================
      // UPDATE USER ID
      // ===================================================

      if (data.id) {

        localStorage.setItem(
          "driveguard_admin_user_id",
          String(data.id),
        );
      }


      // ===================================================
      // IMPORTANT
      //
      // Organization is NOT completed here.
      // The next page is Transport Organization Details.
      // ===================================================

      localStorage.setItem(
        "driveguard_admin_organization_complete",
        String(
          Boolean(
            data.organization_complete,
          ),
        ),
      );


      // ===================================================
      // SUCCESS
      // ===================================================

      setLoading(false);

      setProfileCreated(true);


      // ===================================================
      // GO TO NEXT STEP
      // ===================================================

      setTimeout(() => {

        onComplete();

      }, 1200);

    } catch (err) {

      console.error(
        "Admin profile update error:",
        err,
      );

      setError(
        "Unable to connect to the DriveGuard server. Please make sure the backend server is running.",
      );

      setLoading(false);
    }
  };


  // =======================================================
  // PAGE
  // =======================================================

  const pageStyle: CSSProperties = {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    background:
      "radial-gradient(circle at top right, rgba(37, 99, 235, 0.18), transparent 35%), radial-gradient(circle at bottom left, rgba(14, 165, 233, 0.12), transparent 35%), #070b14",
    color: "#f8fafc",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    boxSizing: "border-box",
  };


  const cardStyle: CSSProperties = {
    width: "100%",
    maxWidth: "600px",
    padding: "38px",
    border:
      "1px solid rgba(148, 163, 184, 0.18)",
    borderRadius: "20px",
    background:
      "rgba(15, 23, 42, 0.95)",
    boxShadow:
      "0 25px 70px rgba(0, 0, 0, 0.45), 0 0 40px rgba(37, 99, 235, 0.08)",
    boxSizing: "border-box",
  };


  const headerStyle: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    marginBottom: "28px",
  };


  const logoStyle: CSSProperties = {
    width: "58px",
    height: "58px",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "15px",
    background:
      "linear-gradient(135deg, #2563eb, #0ea5e9)",
    color: "#ffffff",
    fontSize: "21px",
    fontWeight: 800,
    boxShadow:
      "0 10px 25px rgba(37, 99, 235, 0.25)",
  };


  const eyebrowStyle: CSSProperties = {
    display: "block",
    marginBottom: "5px",
    color: "#60a5fa",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1.1px",
    textTransform: "uppercase",
  };


  const titleStyle: CSSProperties = {
    margin: 0,
    color: "#f8fafc",
    fontSize: "25px",
    fontWeight: 700,
    letterSpacing: "-0.3px",
  };


  const subtitleStyle: CSSProperties = {
    margin: "5px 0 0",
    color: "#64748b",
    fontSize: "12px",
    lineHeight: 1.4,
  };


  const infoStyle: CSSProperties = {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    marginBottom: "22px",
    padding: "13px 14px",
    border:
      "1px solid rgba(59, 130, 246, 0.18)",
    borderRadius: "10px",
    background:
      "rgba(37, 99, 235, 0.06)",
  };


  const infoMarkStyle: CSSProperties = {
    width: "22px",
    height: "22px",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    background:
      "rgba(59, 130, 246, 0.14)",
    color: "#60a5fa",
    fontSize: "12px",
    fontWeight: 700,
  };


  const formStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "17px",
  };


  const sectionTitleStyle: CSSProperties = {
    marginBottom: "14px",
    color: "#94a3b8",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1px",
    textTransform: "uppercase",
  };


  const gridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns:
      "1fr 1fr",
    gap: "16px",
  };


  const fieldStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
  };


  const fullWidthStyle: CSSProperties = {
    gridColumn: "1 / -1",
  };



  const inputStyle: CSSProperties = {
    width: "100%",
    height: "46px",
    padding: "0 13px",
    border:
      "1px solid #334155",
    borderRadius: "10px",
    outline: "none",
    background: "#0f172a",
    color: "#f8fafc",
    fontFamily: "inherit",
    fontSize: "14px",
    boxSizing: "border-box",
  };


  const textareaStyle: CSSProperties = {
    width: "100%",
    minHeight: "90px",
    padding: "12px 13px",
    border:
      "1px solid #334155",
    borderRadius: "10px",
    outline: "none",
    background: "#0f172a",
    color: "#f8fafc",
    fontFamily: "inherit",
    fontSize: "14px",
    resize: "vertical",
    boxSizing: "border-box",
  };


  const emailBadgeStyle: CSSProperties = {
    position: "absolute",
    top: "50%",
    right: "9px",
    transform: "translateY(-50%)",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "5px 8px",
    border:
      "1px solid rgba(34, 197, 94, 0.25)",
    borderRadius: "6px",
    background:
      "rgba(34, 197, 94, 0.08)",
    color: "#86efac",
    fontSize: "9px",
    fontWeight: 800,
  };


  const errorStyle: CSSProperties = {
    padding: "12px 14px",
    border:
      "1px solid rgba(239, 68, 68, 0.35)",
    borderRadius: "10px",
    background:
      "rgba(127, 29, 29, 0.22)",
    color: "#fca5a5",
    fontSize: "13px",
    lineHeight: 1.4,
  };


  const actionsStyle: CSSProperties = {
    display: "flex",
    gap: "12px",
    marginTop: "8px",
  };


  const backButtonStyle: CSSProperties = {
    flex: "0 0 120px",
    height: "48px",
    border:
      "1px solid #334155",
    borderRadius: "10px",
    background: "#0f172a",
    color: "#94a3b8",
    fontFamily: "inherit",
    fontSize: "14px",
    fontWeight: 600,
    cursor:
      loading || profileCreated
        ? "not-allowed"
        : "pointer",
    opacity:
      loading || profileCreated
        ? 0.65
        : 1,
  };


  const submitButtonStyle: CSSProperties = {
    flex: 1,
    height: "48px",
    border: "none",
    borderRadius: "10px",
    background:
      "linear-gradient(135deg, #2563eb, #0ea5e9)",
    color: "#ffffff",
    fontFamily: "inherit",
    fontSize: "14px",
    fontWeight: 700,
    cursor:
      loading || profileCreated
        ? "not-allowed"
        : "pointer",
    opacity:
      loading || profileCreated
        ? 0.65
        : 1,
  };


  const successStyle: CSSProperties = {
    marginTop: "20px",
    padding: "20px 16px",
    border:
      "1px solid rgba(34, 197, 94, 0.30)",
    borderRadius: "13px",
    background:
      "linear-gradient(135deg, rgba(22, 101, 52, 0.16), rgba(20, 83, 45, 0.08))",
    textAlign: "center",
  };


  const successIconStyle: CSSProperties = {
    width: "42px",
    height: "42px",
    margin: "0 auto 10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    background:
      "rgba(34, 197, 94, 0.14)",
    border:
      "1px solid rgba(34, 197, 94, 0.28)",
    color: "#4ade80",
    fontSize: "21px",
    fontWeight: 900,
  };


  const statusStyle: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "25px",
    paddingTop: "18px",
    borderTop:
      "1px solid rgba(148, 163, 184, 0.12)",
  };


  const statusDotStyle: CSSProperties = {
    width: "8px",
    height: "8px",
    flexShrink: 0,
    borderRadius: "50%",
    background: "#22c55e",
    boxShadow:
      "0 0 0 4px rgba(34, 197, 94, 0.08)",
  };


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div style={pageStyle}>

      <div style={cardStyle}>

        {/* =================================================
            HEADER
        ================================================= */}

        <div style={headerStyle}>

          <div style={logoStyle}>
            DG
          </div>

          <div>

            <span style={eyebrowStyle}>
              FLEET ADMINISTRATION
            </span>

            <h1 style={titleStyle}>
              Admin Details
            </h1>

            <p style={subtitleStyle}>
              Set up your registered administrator
              profile for DriveGuard.
            </p>

          </div>

        </div>


        {/* =================================================
            INFORMATION
        ================================================= */}

        <div style={infoStyle}>

          <div style={infoMarkStyle}>
            i
          </div>

          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: "11px",
              lineHeight: 1.5,
            }}
          >
            Your registered admin email is linked
            automatically. Enter your personal
            administrator details below. Transport
            organization details will be entered
            separately in the next step.
          </p>

        </div>


        {/* =================================================
            FORM
        ================================================= */}

        <form
          style={formStyle}
          onSubmit={handleSubmit}
        >

          <div>

            <div style={sectionTitleStyle}>
              Administrator Information
            </div>


            <div style={gridStyle}>

              {/* =========================================
                  EMAIL
              ========================================= */}

              <div
                style={{
                  ...fieldStyle,
                  ...fullWidthStyle,
                }}
              >

                <label htmlFor="admin-email">
                  Registered Admin Email
                </label>

                <div
                  style={{
                    position: "relative",
                  }}
                >

                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    readOnly
                    disabled={
                      loading ||
                      profileCreated
                    }
                    style={{
                      ...inputStyle,
                      paddingRight: "105px",
                      opacity: 0.65,
                    }}
                  />

                  {email && (
                    <span
                      style={emailBadgeStyle}
                    >
                      <span
                        style={{
                          width: "5px",
                          height: "5px",
                          borderRadius: "50%",
                          background: "#22c55e",
                        }}
                      />

                      REGISTERED
                    </span>
                  )}

                </div>

              </div>


              {/* =========================================
                  FULL NAME
              ========================================= */}

              <div style={fieldStyle}>

                <label htmlFor="admin-full-name">
                  Full Name
                </label>

                <input
                  id="admin-full-name"
                  type="text"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(
                      event.target.value,
                    )
                  }
                  placeholder="Administrator name"
                  autoComplete="name"
                  disabled={
                    loading ||
                    profileCreated
                  }
                  style={inputStyle}
                />

              </div>


              {/* =========================================
                  PHONE
              ========================================= */}

              <div style={fieldStyle}>

                <label htmlFor="admin-phone">
                  Phone Number
                </label>

                <input
  id="admin-phone"
  type="tel"
  value={phone}
  onChange={(event) => setPhone(event.target.value)}
  placeholder="9876543210"
  autoComplete="tel"
  maxLength={15}
  pattern="(\+91)?[6-9][0-9]{9}"
  disabled={loading || profileCreated}
  style={inputStyle}
/>

              </div>


              {/* =========================================
                  ADDRESS
              ========================================= */}

              <div
                style={{
                  ...fieldStyle,
                  ...fullWidthStyle,
                }}
              >

                <label htmlFor="admin-address">
                  Address
                </label>

                <textarea
                  id="admin-address"
                  value={address}
                  onChange={(event) =>
                    setAddress(
                      event.target.value,
                    )
                  }
                  placeholder="Enter administrator address"
                  autoComplete="street-address"
                  disabled={
                    loading ||
                    profileCreated
                  }
                  style={textareaStyle}
                />

              </div>

            </div>

          </div>


          {/* =================================================
              ERROR
          ================================================= */}

          {error && (
            <div style={errorStyle}>
              {error}
            </div>
          )}


          {/* =================================================
              ACTIONS
          ================================================= */}

          <div style={actionsStyle}>

            <button
              type="button"
              onClick={onBack}
              disabled={
                loading ||
                profileCreated
              }
              style={backButtonStyle}
            >
              ← Back
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                profileCreated
              }
              style={submitButtonStyle}
            >
              {loading
                ? "Saving Details..."
                : profileCreated
                  ? "Details Saved ✓"
                  : "Continue"}
            </button>

          </div>

        </form>


        {/* =================================================
            SUCCESS
        ================================================= */}

        {profileCreated && (

          <div
            style={successStyle}
            role="status"
            aria-live="polite"
          >

            <div style={successIconStyle}>
              ✓
            </div>

            <strong
              style={{
                display: "block",
                color: "#86efac",
                fontSize: "15px",
                fontWeight: 800,
              }}
            >
              Admin Details Saved
            </strong>

            <span
              style={{
                display: "block",
                marginTop: "6px",
                color: "#64748b",
                fontSize: "10px",
                lineHeight: 1.5,
              }}
            >
              Continue to Transport Organization
              Details...
            </span>

          </div>

        )}


        {/* =================================================
            STATUS
        ================================================= */}

        <div style={statusStyle}>

          <span style={statusDotStyle} />

          <div>

            <strong
              style={{
                display: "block",
                color: "#e2e8f0",
                fontSize: "12px",
              }}
            >
              Admin Identity Ready
            </strong>

            <span
              style={{
                display: "block",
                marginTop: "2px",
                color: "#64748b",
                fontSize: "11px",
              }}
            >
              Registered email linked to this
              administrator account
            </span>

          </div>

        </div>


        {/* =================================================
            FOOTER
        ================================================= */}

        <div
          style={{
            marginTop: "18px",
            textAlign: "center",
          }}
        >
          <span
            style={{
              color: "#475569",
              fontSize: "11px",
            }}
          >
            DriveGuard AI • Fleet Safety System
          </span>
        </div>

      </div>

    </div>
  );
}


export default AdminDetails;