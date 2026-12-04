import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";

interface TransportOrganizationDetailsProps {
  onComplete: () => void;
  onBack: () => void;
}

interface OrganizationForm {
  name: string;
  organizationCode: string;
  phone: string;
  address: string;
  location: string;
}

interface OrganizationResponse {
  id: number;
  name: string;
  organization_code: string;
  phone: string | null;
  address: string;
  location: string;
  admin_user_id: number;
}

const API_BASE_URL = "http://127.0.0.1:8000";

function TransportOrganizationDetails({
  onComplete,
  onBack,
}: TransportOrganizationDetailsProps) {
  const [form, setForm] = useState<OrganizationForm>({
    name: "",
    organizationCode: "",
    phone: "",
    address: "",
    location: "",
  });

  const [adminUserId, setAdminUserId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showSuccess, setShowSuccess] = useState(false);
  const [savedOrganization, setSavedOrganization] =
    useState<OrganizationResponse | null>(null);

  // =========================================================
  // LOAD ADMIN ID + EXISTING ORGANIZATION
  // =========================================================

  useEffect(() => {
    const loadAdminOrganization = async () => {
      try {
        
setLoading(true);
setError("");

// Clear previously displayed organization details
setForm({
  name: "",
  organizationCode: "",
  phone: "",
  address: "",
  location: "",
});

setSavedOrganization(null);
setShowSuccess(false);


        // -----------------------------------------------------
        // GET LOGGED-IN ADMIN USER ID
        // -----------------------------------------------------

        const storedAdminId =
          localStorage.getItem("driveguard_admin_user_id") ||
          localStorage.getItem("driveguard_user_id");

        if (!storedAdminId) {
          setError(
            "Your admin login session could not be found. Please log in again.",
          );
          return;
        }

        const parsedAdminId = Number(storedAdminId);

        if (!Number.isFinite(parsedAdminId) || parsedAdminId <= 0) {
          setError(
            "Your admin login session is invalid. Please log in again.",
          );
          return;
        }

        setAdminUserId(parsedAdminId);

       
        // -----------------------------------------------------
        // LOAD ORGANIZATION FROM BACKEND
        // -----------------------------------------------------

        const response = await fetch(
          `${API_BASE_URL}/transport/admin-organization/${parsedAdminId}`,
        );

        if (response.ok) {
          const data: OrganizationResponse = await response.json();

          setForm({
            name: data.name || "",
            organizationCode: data.organization_code || "",
            phone: data.phone || "",
            address: data.address || "",
            location: data.location || "",
          });

          setSavedOrganization(data);

          localStorage.setItem(
            "driveguard_admin_organization",
            JSON.stringify(data),
          );
          
localStorage.setItem(
  "driveguard_admin_company",
  data.name,
);

localStorage.setItem(
  "driveguard_admin_organization_id",
  data.organization_code,
);


          localStorage.setItem(
            "driveguard_admin_organization_complete",
            "true",
          );
        }
      } catch (err) {
        console.error("Unable to load organization:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAdminOrganization();
  }, []);

  // =========================================================
  // INPUT HANDLER
  // =========================================================

  const handleChange = (
    field: keyof OrganizationForm,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  // =========================================================
  // VALIDATION
  // =========================================================

  const validateForm = () => {
    if (!form.name.trim()) {
      return "Please enter the organization name.";
    }

    if (form.name.trim().length < 2) {
      return "Organization name must contain at least 2 characters.";
    }

    if (!form.organizationCode.trim()) {
      return "Please enter the organization ID / code.";
    }

    if (!form.phone.trim()) {
      return "Please enter the organization phone number.";
    }

    if (form.phone.trim().length < 5) {
      return "Please enter a valid organization phone number.";
    }

    if (!form.address.trim()) {
      return "Please enter the organization address.";
    }

    if (!form.location.trim()) {
      return "Please enter the organization location.";
    }

    return "";
  };

  // =========================================================
  // SAVE ORGANIZATION
  // =========================================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!adminUserId) {
      setError(
        "Your admin login session could not be found. Please log in again.",
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE_URL}/transport/organizations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            admin_user_id: adminUserId,
            name: form.name.trim(),
            organization_code: form.organizationCode
              .trim()
              .toUpperCase(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            location: form.location.trim(),
          }),
        },
      );

      let data: any = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            "Unable to save the transport organization.",
        );
      }

      const organization: OrganizationResponse = data;

      // -----------------------------------------------------
      // SAVE ORGANIZATION LOCALLY
      // -----------------------------------------------------

      localStorage.setItem(
        "driveguard_admin_organization",
        JSON.stringify(organization),
      );
      
localStorage.setItem(
  "driveguard_admin_company",
  organization.name,
);

localStorage.setItem(
  "driveguard_admin_organization_id",
  organization.organization_code,
);


      localStorage.setItem(
        "driveguard_admin_organization_complete",
        "true",
      );

      // -----------------------------------------------------
      // COMPATIBILITY CACHE
      // -----------------------------------------------------

      localStorage.setItem(
        "driveguard_transport",
        JSON.stringify({
          organizationId: organization.id,
          organizationCode: organization.organization_code,
          organizationName: organization.name,
          phone: organization.phone,
          address: organization.address,
          location: organization.location,
          adminUserId: organization.admin_user_id,
          status: "connected",
        }),
      );

      // -----------------------------------------------------
      // SHOW SUCCESS POPUP
      // -----------------------------------------------------

      setSavedOrganization(organization);
      setShowSuccess(true);
    } catch (err) {
      console.error("Organization save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the transport organization.",
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // CONTINUE TO ADMIN DASHBOARD
  // =========================================================

  const handleSuccessContinue = () => {
    setShowSuccess(false);
    onComplete();
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.backgroundGlow} />

        <div style={styles.loadingCard}>
          <div style={styles.logo}>DG</div>

          <div style={styles.loadingSpinner} />

          <h2 style={styles.loadingTitle}>
            Loading organization details
          </h2>

          <p style={styles.loadingText}>
            Please wait...
          </p>
        </div>
      </div>
    );
  }

  // =========================================================
  // UI
  // =========================================================

  return (
    <div style={styles.page}>
      <div style={styles.backgroundGlow} />

      <div style={styles.card}>
        {/* =================================================
            HEADER
        ================================================= */}

        <div style={styles.header}>
          <div style={styles.brand}>
            <div style={styles.logo}>DG</div>

            <div>
              <strong style={styles.brandName}>
                DriveGuard AI
              </strong>

              <span style={styles.brandSubtitle}>
                ADMIN SETUP
              </span>
            </div>
          </div>

          <div style={styles.stepIndicator}>
            {/* STEP 1 */}

            <div style={styles.stepComplete}>
              ✓
            </div>

            <div style={styles.stepLineActive} />

            {/* STEP 2 */}

            <div style={styles.stepComplete}>
              ✓
            </div>

            <div style={styles.stepLineActive} />

            {/* STEP 3 */}

            <div style={styles.stepCurrent}>
              3
            </div>
          </div>
        </div>

        {/* =================================================
            HEADING
        ================================================= */}

        <div style={styles.heading}>
          <span style={styles.eyebrow}>
            TRANSPORT ORGANIZATION
          </span>

          <h1 style={styles.title}>
            Organization details
          </h1>

          <p style={styles.description}>
            Add the transport organization managed by this
            administrator. Drivers will be connected to this
            organization for vehicle assignment and safety
            monitoring.
          </p>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form onSubmit={handleSubmit}>
          <div style={styles.section}>
            <div style={styles.sectionHeading}>
              <div style={styles.sectionIcon}>
                <Building2 size={16} />
              </div>

              <div>
                <h2 style={styles.sectionTitle}>
                  Organization information
                </h2>

                <p style={styles.sectionDescription}>
                  Enter the official transport organization details.
                </p>
              </div>
            </div>

            {/* ORGANIZATION NAME */}

            <div style={styles.field}>
              <label style={styles.label}>
                Organization Name
                <span style={styles.required}>*</span>
              </label>

              <div style={styles.inputWrapper}>
                <Building2
                  size={16}
                  style={styles.inputIcon}
                />

                <input
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    handleChange("name", event.target.value)
                  }
                  placeholder="Enter organization name"
                  disabled={saving}
                  style={styles.input}
                />
              </div>
            </div>

            {/* ORGANIZATION CODE */}

            <div style={styles.field}>
              <label style={styles.label}>
                Organization ID / Code
                <span style={styles.required}>*</span>
              </label>

              <div style={styles.inputWrapper}>
                <ShieldCheck
                  size={16}
                  style={styles.inputIcon}
                />

                <input
                  type="text"
                  value={form.organizationCode}
                  onChange={(event) =>
                    handleChange(
                      "organizationCode",
                      event.target.value,
                    )
                  }
                  placeholder="Example: TUTY001"
                  disabled={saving}
                  style={{
                    ...styles.input,
                    textTransform: "uppercase",
                  }}
                />
              </div>

              <span style={styles.hint}>
                This code uniquely identifies your organization.
              </span>
            </div>

            {/* PHONE */}

            <div style={styles.field}>
              <label style={styles.label}>
                Phone Number
                <span style={styles.required}>*</span>
              </label>

              <div style={styles.inputWrapper}>
                <Phone
                  size={16}
                  style={styles.inputIcon}
                />

                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    handleChange("phone", event.target.value)
                  }
                  placeholder="Enter organization phone number"
                  disabled={saving}
                  style={styles.input}
                />
              </div>
            </div>

            {/* ADDRESS */}

            <div style={styles.field}>
              <label style={styles.label}>
                Address
                <span style={styles.required}>*</span>
              </label>

              <div style={styles.textareaWrapper}>
                <Building2
                  size={16}
                  style={styles.textareaIcon}
                />

                <textarea
                  value={form.address}
                  onChange={(event) =>
                    handleChange("address", event.target.value)
                  }
                  placeholder="Enter complete organization address"
                  disabled={saving}
                  rows={3}
                  style={styles.textarea}
                />
              </div>
            </div>

            {/* LOCATION */}

            <div style={styles.field}>
              <label style={styles.label}>
                Location
                <span style={styles.required}>*</span>
              </label>

              <div style={styles.inputWrapper}>
                <MapPin
                  size={16}
                  style={styles.inputIcon}
                />

                <input
                  type="text"
                  value={form.location}
                  onChange={(event) =>
                    handleChange("location", event.target.value)
                  }
                  placeholder="Example: Madurai, Tamil Nadu"
                  disabled={saving}
                  style={styles.input}
                />
              </div>
            </div>
          </div>

          {/* =================================================
              ADMIN CONNECTION INFO
          ================================================= */}

          <div style={styles.infoBox}>
            <div style={styles.infoIcon}>
              <UserRound size={15} />
            </div>

            <div>
              <strong style={styles.infoTitle}>
                Administrator account linked
              </strong>

              <p style={styles.infoText}>
                This organization will be securely linked to your
                administrator account. You can later manage
                drivers, vehicles, health monitoring and alerts
                from the Admin Dashboard.
              </p>
            </div>
          </div>

          {/* =================================================
              ERROR
          ================================================= */}

          {error && (
            <div style={styles.errorBox}>
              <span style={styles.errorIcon}>!</span>
              <span>{error}</span>
            </div>
          )}

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div style={styles.actions}>
            <button
              type="button"
              onClick={onBack}
              disabled={saving}
              style={{
                ...styles.backButton,
                opacity: saving ? 0.5 : 1,
              }}
            >
              <ArrowLeft size={14} />
              Back
            </button>

            <button
              type="submit"
              disabled={saving}
              style={{
                ...styles.continueButton,
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? "Saving..." : "Save Organization"}

              {!saving && <ArrowRight size={14} />}
            </button>
          </div>
        </form>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div style={styles.footer}>
          <ShieldCheck size={11} />

          Secure administrator organization setup
        </div>
      </div>

      {/* ===================================================
          SUCCESS POPUP
      =================================================== */}

      {showSuccess && savedOrganization && (
        <div style={styles.overlay}>
          <div style={styles.successModal}>
            <div style={styles.successIcon}>
              <CheckCircle2 size={32} />
            </div>

            <span style={styles.successEyebrow}>
              SETUP COMPLETE
            </span>

            <h2 style={styles.successTitle}>
              Organization Created
            </h2>

            <p style={styles.successDescription}>
              Your transport organization has been successfully
              registered and linked to your administrator account.
            </p>

            <div style={styles.organizationSummary}>
              <div style={styles.summaryIcon}>
                <Building2 size={18} />
              </div>

              <div>
                <strong style={styles.summaryName}>
                  {savedOrganization.name}
                </strong>

                <span style={styles.summaryCode}>
                  {savedOrganization.organization_code}
                </span>
              </div>
            </div>

            <div style={styles.successDetails}>
              <div>
                <MapPin size={13} />
                {savedOrganization.location}
              </div>

              {savedOrganization.phone && (
                <div>
                  <Phone size={13} />
                  {savedOrganization.phone}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSuccessContinue}
              style={styles.successButton}
            >
              Continue to Admin Dashboard
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================
// STYLES
// =============================================================

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background:
      "radial-gradient(circle at 50% 0%, #10243b 0%, #07111d 42%, #040a12 100%)",
    color: "#e8f7ff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "32px 18px",
    boxSizing: "border-box",
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    position: "relative",
    overflow: "hidden",
  },

  backgroundGlow: {
    position: "absolute",
    width: "620px",
    height: "620px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(0, 220, 255, 0.10), transparent 68%)",
    top: "-280px",
    left: "50%",
    transform: "translateX(-50%)",
    pointerEvents: "none",
  },

  card: {
    width: "100%",
    maxWidth: "760px",
    background:
      "linear-gradient(145deg, rgba(10, 25, 41, 0.98), rgba(5, 15, 26, 0.98))",
    border: "1px solid rgba(86, 201, 235, 0.16)",
    borderRadius: "22px",
    boxShadow:
      "0 30px 90px rgba(0, 0, 0, 0.45), 0 0 60px rgba(0, 210, 255, 0.04)",
    padding: "30px",
    position: "relative",
    zIndex: 1,
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    paddingBottom: "25px",
    borderBottom: "1px solid rgba(120, 190, 220, 0.10)",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "11px",
  },

  logo: {
    width: "39px",
    height: "39px",
    borderRadius: "11px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(135deg, #00d9ff, #007c9e)",
    color: "#03111a",
    fontSize: "12px",
    fontWeight: 900,
    letterSpacing: "0.5px",
    boxShadow: "0 0 22px rgba(0, 217, 255, 0.20)",
  },

  brandName: {
    display: "block",
    fontSize: "14px",
    letterSpacing: "0.2px",
    color: "#f2fbff",
  },

  brandSubtitle: {
    display: "block",
    marginTop: "2px",
    fontSize: "8px",
    letterSpacing: "1.6px",
    color: "#6e8b9b",
    fontWeight: 700,
  },

  stepIndicator: {
    display: "flex",
    alignItems: "center",
  },

  stepComplete: {
    width: "26px",
    height: "26px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(0, 217, 255, 0.14)",
    border: "1px solid rgba(0, 217, 255, 0.50)",
    color: "#00d9ff",
    fontSize: "12px",
    fontWeight: 800,
  },

  stepCurrent: {
    width: "26px",
    height: "26px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#00d9ff",
    border: "1px solid #00d9ff",
    color: "#03111a",
    fontSize: "11px",
    fontWeight: 900,
    boxShadow: "0 0 18px rgba(0, 217, 255, 0.28)",
  },

  stepLineActive: {
    width: "32px",
    height: "1px",
    background: "rgba(0, 217, 255, 0.45)",
  },

  heading: {
    padding: "30px 3px 25px",
  },

  eyebrow: {
    fontSize: "9px",
    letterSpacing: "2px",
    fontWeight: 800,
    color: "#00cce8",
  },

  title: {
    margin: "8px 0 7px",
    fontSize: "28px",
    lineHeight: 1.15,
    color: "#f2fbff",
    letterSpacing: "-0.7px",
  },

  description: {
    margin: 0,
    maxWidth: "620px",
    color: "#829aaa",
    fontSize: "13px",
    lineHeight: 1.65,
  },

  section: {
    padding: "22px",
    borderRadius: "16px",
    background: "rgba(4, 13, 23, 0.70)",
    border: "1px solid rgba(120, 190, 220, 0.10)",
  },

  sectionHeading: {
    display: "flex",
    gap: "11px",
    alignItems: "flex-start",
    marginBottom: "22px",
  },

  sectionIcon: {
    width: "31px",
    height: "31px",
    borderRadius: "9px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#00d9ff",
    background: "rgba(0, 217, 255, 0.09)",
    border: "1px solid rgba(0, 217, 255, 0.15)",
    flexShrink: 0,
  },

  sectionTitle: {
    margin: 0,
    color: "#eaf8ff",
    fontSize: "13px",
    fontWeight: 750,
  },

  sectionDescription: {
    margin: "3px 0 0",
    color: "#687f90",
    fontSize: "11px",
  },

  field: {
    marginBottom: "17px",
  },

  label: {
    display: "block",
    marginBottom: "7px",
    color: "#a9bfcc",
    fontSize: "11px",
    fontWeight: 650,
  },

  required: {
    color: "#00d9ff",
    marginLeft: "3px",
  },

  inputWrapper: {
    height: "45px",
    display: "flex",
    alignItems: "center",
    position: "relative",
  },

  inputIcon: {
    position: "absolute",
    left: "13px",
    color: "#4e7485",
    pointerEvents: "none",
  },

  input: {
    width: "100%",
    height: "45px",
    boxSizing: "border-box",
    padding: "0 13px 0 39px",
    borderRadius: "10px",
    border: "1px solid rgba(110, 170, 195, 0.16)",
    outline: "none",
    background: "rgba(8, 21, 34, 0.92)",
    color: "#eaf8ff",
    fontSize: "12px",
  },

  textareaWrapper: {
    position: "relative",
  },

  textareaIcon: {
    position: "absolute",
    left: "13px",
    top: "13px",
    color: "#4e7485",
    pointerEvents: "none",
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 13px 12px 39px",
    borderRadius: "10px",
    border: "1px solid rgba(110, 170, 195, 0.16)",
    outline: "none",
    resize: "vertical",
    background: "rgba(8, 21, 34, 0.92)",
    color: "#eaf8ff",
    fontSize: "12px",
    lineHeight: 1.5,
    fontFamily: "inherit",
  },

  hint: {
    display: "block",
    marginTop: "5px",
    color: "#536f80",
    fontSize: "9px",
  },

  infoBox: {
    display: "flex",
    gap: "11px",
    alignItems: "flex-start",
    marginTop: "17px",
    padding: "14px",
    borderRadius: "12px",
    background: "rgba(0, 217, 255, 0.035)",
    border: "1px solid rgba(0, 217, 255, 0.10)",
  },

  infoIcon: {
    width: "27px",
    height: "27px",
    borderRadius: "8px",
    background: "rgba(0, 217, 255, 0.10)",
    color: "#00d9ff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  infoTitle: {
    display: "block",
    color: "#bcefff",
    fontSize: "11px",
    marginBottom: "3px",
  },

  infoText: {
    margin: 0,
    color: "#668190",
    fontSize: "10px",
    lineHeight: 1.55,
  },

  errorBox: {
    marginTop: "16px",
    padding: "11px 13px",
    borderRadius: "9px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(255, 75, 75, 0.07)",
    border: "1px solid rgba(255, 90, 90, 0.18)",
    color: "#ff9d9d",
    fontSize: "11px",
  },

  errorIcon: {
    width: "18px",
    height: "18px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(255, 90, 90, 0.15)",
    fontWeight: 800,
    flexShrink: 0,
  },

  actions: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    marginTop: "24px",
  },

  backButton: {
    height: "42px",
    padding: "0 17px",
    borderRadius: "9px",
    border: "1px solid rgba(120, 190, 220, 0.14)",
    background: "rgba(10, 24, 38, 0.8)",
    color: "#78909f",
    display: "flex",
    alignItems: "center",
    gap: "7px",
    fontSize: "11px",
    fontWeight: 650,
    cursor: "pointer",
  },

  continueButton: {
    height: "42px",
    padding: "0 19px",
    borderRadius: "9px",
    border: "none",
    background:
      "linear-gradient(135deg, #00d9ff, #00a6c5)",
    color: "#03121a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    fontSize: "11px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 8px 25px rgba(0, 217, 255, 0.13)",
  },

  footer: {
    marginTop: "22px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    color: "#405969",
    fontSize: "9px",
  },

  loadingCard: {
    width: "100%",
    maxWidth: "420px",
    padding: "45px 30px",
    borderRadius: "20px",
    background: "rgba(7, 20, 33, 0.97)",
    border: "1px solid rgba(86, 201, 235, 0.14)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    position: "relative",
    zIndex: 1,
  },

  loadingSpinner: {
    width: "27px",
    height: "27px",
    borderRadius: "50%",
    border: "2px solid rgba(0, 217, 255, 0.16)",
    borderTopColor: "#00d9ff",
    marginTop: "20px",
  },

  loadingTitle: {
    margin: "18px 0 5px",
    fontSize: "15px",
    color: "#dff8ff",
  },

  loadingText: {
    margin: 0,
    fontSize: "11px",
    color: "#647f8e",
  },

  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background: "rgba(1, 7, 13, 0.78)",
    backdropFilter: "blur(8px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },

  successModal: {
    width: "100%",
    maxWidth: "450px",
    padding: "32px",
    borderRadius: "20px",
    background:
      "linear-gradient(145deg, #0b2033, #06131f)",
    border: "1px solid rgba(0, 217, 255, 0.22)",
    boxShadow:
      "0 35px 100px rgba(0, 0, 0, 0.6), 0 0 50px rgba(0, 217, 255, 0.06)",
    textAlign: "center",
  },

  successIcon: {
    width: "62px",
    height: "62px",
    borderRadius: "50%",
    margin: "0 auto 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#00e0a5",
    background: "rgba(0, 224, 165, 0.10)",
    border: "1px solid rgba(0, 224, 165, 0.22)",
  },

  successEyebrow: {
    fontSize: "8px",
    letterSpacing: "2px",
    color: "#00d9ff",
    fontWeight: 800,
  },

  successTitle: {
    margin: "7px 0 8px",
    fontSize: "23px",
    color: "#f1fbff",
  },

  successDescription: {
    margin: "0 auto",
    maxWidth: "350px",
    color: "#7893a1",
    fontSize: "11px",
    lineHeight: 1.6,
  },

  organizationSummary: {
    marginTop: "20px",
    padding: "14px",
    borderRadius: "12px",
    background: "rgba(0, 217, 255, 0.05)",
    border: "1px solid rgba(0, 217, 255, 0.10)",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    textAlign: "left",
  },

  summaryIcon: {
    width: "38px",
    height: "38px",
    borderRadius: "10px",
    background: "rgba(0, 217, 255, 0.10)",
    color: "#00d9ff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  summaryName: {
    display: "block",
    color: "#e7f9ff",
    fontSize: "12px",
  },

  summaryCode: {
    display: "block",
    marginTop: "3px",
    color: "#688493",
    fontSize: "9px",
    letterSpacing: "0.7px",
  },

  successDetails: {
    marginTop: "12px",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    alignItems: "flex-start",
    color: "#718b99",
    fontSize: "10px",
    paddingLeft: "3px",
  },

  successButton: {
    width: "100%",
    height: "44px",
    marginTop: "22px",
    border: "none",
    borderRadius: "10px",
    background:
      "linear-gradient(135deg, #00d9ff, #00a7c5)",
    color: "#03121a",
    fontSize: "11px",
    fontWeight: 800,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    cursor: "pointer",
    boxShadow: "0 8px 28px rgba(0, 217, 255, 0.16)",
  },
};

export default TransportOrganizationDetails;