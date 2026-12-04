import { useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";

interface TransportDetailsProps {
  onComplete: () => void;
  onBack: () => void;
}

interface Organization {
  id: number;
  name: string;
  organization_code: string;
  location: string;
  phone: string | null;
}

const API_BASE_URL = "http://127.0.0.1:8000";

function TransportDetails({
  onComplete,
  onBack,
}: TransportDetailsProps) {
  // =========================================================
  // STATE
  // =========================================================

  const [organizations, setOrganizations] =
    useState<Organization[]>([]);

  const [selectedOrganization, setSelectedOrganization] =
    useState<Organization | null>(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  // =========================================================
  // LOAD ORGANIZATIONS
  // =========================================================

  useEffect(() => {
    const loadOrganizations = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE_URL}/transport/organizations`
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load transport organizations."
          );
        }

        const data: Organization[] =
          await response.json();

        setOrganizations(data);

        // -----------------------------------------------------
        // RESTORE PREVIOUSLY SELECTED ORGANIZATION
        // -----------------------------------------------------

        const savedTransport =
          localStorage.getItem(
            "driveguard_transport"
          );

        if (savedTransport) {
          try {
            const saved = JSON.parse(
              savedTransport
            );

            const existing = data.find(
              (organization) =>
                organization.id ===
                Number(
                  saved.organizationId
                )
            );

            if (existing) {
              setSelectedOrganization(
                existing
              );
            }
          } catch {
            // Ignore invalid localStorage data
          }
        }
      } catch (err) {
        console.error(err);

        setError(
          "Unable to connect to the transport server. Please make sure the backend is running."
        );
      } finally {
        setLoading(false);
      }
    };

    loadOrganizations();
  }, []);

  // =========================================================
  // SEARCH / FILTER
  // =========================================================

  const filteredOrganizations = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    if (!query) {
      return organizations;
    }

    return organizations.filter(
      (organization) => {
        return (
          organization.name
            .toLowerCase()
            .includes(query) ||
          organization.organization_code
            .toLowerCase()
            .includes(query) ||
          organization.location
            .toLowerCase()
            .includes(query)
        );
      }
    );
  }, [organizations, search]);

  // =========================================================
  // SELECT ORGANIZATION
  // =========================================================

  const handleSelectOrganization = (
    organization: Organization
  ) => {
    setSelectedOrganization(
      organization
    );

    setError("");
  };

  // =========================================================
  // CONTINUE
  // =========================================================

  const handleContinue = async () => {
    // -------------------------------------------------------
    // VALIDATE ORGANIZATION
    // -------------------------------------------------------

    if (!selectedOrganization) {
      setError(
        "Please select your transport organization."
      );

      return;
    }

    // -------------------------------------------------------
    // GET USER ID
    // -------------------------------------------------------

    const storedUserId =
      localStorage.getItem(
        "driveguard_user_id"
      );

    if (!storedUserId) {
      setError(
        "Your login session could not be found. Please log in again."
      );

      return;
    }

    const userId = Number(
      storedUserId
    );

    if (
      !Number.isFinite(userId) ||
      userId <= 0
    ) {
      setError(
        "Your login session is invalid. Please log in again."
      );

      return;
    }

    // -------------------------------------------------------
    // SAVE TO BACKEND
    // -------------------------------------------------------

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/transport/assign`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            user_id: userId,

            organization_id:
              selectedOrganization.id,
          }),
        }
      );

      let data: any = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      // -----------------------------------------------------
      // HANDLE BACKEND ERROR
      // -----------------------------------------------------

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            "Unable to connect to the organization."
        );
      }

      // -----------------------------------------------------
      // SAVE FRONTEND CACHE
      // -----------------------------------------------------

      localStorage.setItem(
        "driveguard_transport",
        JSON.stringify({
          organizationId:
            data.organization_id ??
            selectedOrganization.id,

          organizationCode:
            data.organization_code ??
            selectedOrganization.organization_code,

          organizationName:
            data.organization_name ??
            selectedOrganization.name,

          location:
            data.location ??
            selectedOrganization.location,

          status: "connected",
        })
      );

      // -----------------------------------------------------
      // MARK TRANSPORT COMPLETE
      // -----------------------------------------------------

      localStorage.setItem(
        "driveguard_transport_complete",
        "true"
      );

      // -----------------------------------------------------
      // CONTINUE TO VEHICLE
      // -----------------------------------------------------

      onComplete();

    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the organization."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div className="transport-page">

      <div className="transport-glow" />

      <div className="transport-card">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="transport-setup-header">

          {/* BRAND */}

          <div className="transport-brand">

            <div className="transport-logo">
              DG
            </div>

            <div>
              <strong>
                DriveGuard AI
              </strong>

              <span>
                DRIVER SAFETY SETUP
              </span>
            </div>

          </div>

          {/* =================================================
              FOUR STEP INDICATOR
          ================================================= */}

          <div className="transport-step-indicator">

            {/* STEP 1 - ACCOUNT - COMPLETE */}

            <div className="transport-step complete">
              ✓
            </div>

            <div className="transport-step-line active" />

            {/* STEP 2 - PERSONAL - COMPLETE */}

            <div className="transport-step complete">
              ✓
            </div>

            <div className="transport-step-line active" />

            {/* STEP 3 - TRANSPORT - CURRENT */}

            <div className="transport-step current">
              3
            </div>

            <div className="transport-step-line" />

            {/* STEP 4 - VEHICLE - NEXT */}

            <div className="transport-step">
              4
            </div>

{/* STEP 5 - LICENCE - NEXT */}

<div className="transport-step">
  5
</div>
          </div>

        </div>

        {/* =================================================
            HEADING
        ================================================= */}

        <div className="transport-heading">

          <span className="transport-eyebrow">
            DRIVER & ORGANIZATION
          </span>

          <h1>
            Connect to your organization
          </h1>

          <p>
            Select the transport organization
            that manages your vehicle and
            safety monitoring.
          </p>

        </div>

        {/* =================================================
            ORGANIZATION SECTION
        ================================================= */}

        <div className="transport-section">

          <div className="transport-section-heading">

            <div className="transport-section-icon">
              <Building2 size={15} />
            </div>

            <div>
              <h2>
                Transport organization
              </h2>

              <p>
                Choose the organization you
                currently drive for.
              </p>
            </div>

          </div>

          {/* =================================================
              SEARCH
          ================================================= */}

          <div className="transport-search">

            <Search size={14} />

            <input
              type="text"
              placeholder="Search organization, code or location"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              disabled={
                loading || saving
              }
            />

          </div>

          {/* =================================================
              LOADING
          ================================================= */}

          {loading && (
            <div className="organization-empty">

              <Building2 size={18} />

              <span>
                Loading transport
                organizations...
              </span>

            </div>
          )}

          {/* =================================================
              INITIAL ERROR
          ================================================= */}

          {!loading &&
            error &&
            organizations.length === 0 && (
              <div className="transport-error">
                {error}
              </div>
            )}

          {/* =================================================
              ORGANIZATION RESULTS
          ================================================= */}

          {!loading &&
            organizations.length > 0 && (
              <div className="transport-results">

                {/* RESULTS HEADER */}

                <div className="transport-results-header">

                  <span>
                    AVAILABLE ORGANIZATIONS
                  </span>

                  <strong>
                    {
                      filteredOrganizations.length
                    }
                  </strong>

                </div>

                {/* ORGANIZATION LIST */}

                <div className="organization-list">

                  {filteredOrganizations.length ===
                  0 ? (

                    <div className="organization-empty">

                      <Search size={18} />

                      <span>
                        No matching organization
                        found.
                      </span>

                    </div>

                  ) : (

                    filteredOrganizations.map(
                      (organization) => {

                        const isSelected =
                          selectedOrganization?.id ===
                          organization.id;

                        return (
                          <button
                            type="button"
                            key={
                              organization.id
                            }
                            className={`organization-option ${
                              isSelected
                                ? "selected"
                                : ""
                            }`}
                            onClick={() =>
                              handleSelectOrganization(
                                organization
                              )
                            }
                            disabled={saving}
                          >

                            {/* ICON */}

                            <div className="organization-icon">
                              <Building2
                                size={16}
                              />
                            </div>

                            {/* CONTENT */}

                            <div className="organization-content">

                              <strong>
                                {
                                  organization.name
                                }
                              </strong>

                              <div className="organization-details">

                                <span>
                                  {
                                    organization.organization_code
                                  }
                                </span>

                                <span className="organization-location">

                                  <MapPin
                                    size={10}
                                  />

                                  {
                                    organization.location
                                  }

                                </span>

                              </div>

                            </div>

                            {/* SELECTED */}

                            {isSelected && (
                              <div className="organization-check">

                                <CheckCircle2
                                  size={17}
                                />

                              </div>
                            )}

                          </button>
                        );
                      }
                    )
                  )}

                </div>

              </div>
            )}

        </div>

        {/* =================================================
            SELECTED ORGANIZATION
        ================================================= */}

        {selectedOrganization && (

          <div className="selected-organization">

            <div className="selected-organization-icon">
              <CheckCircle2 size={17} />
            </div>

            <div className="selected-organization-content">

              <span className="selected-label">
                SELECTED ORGANIZATION
              </span>

              <strong>
                {
                  selectedOrganization.name
                }
              </strong>

              <small>
                {
                  selectedOrganization.organization_code
                }

                {" • "}

                {
                  selectedOrganization.location
                }
              </small>

            </div>

          </div>

        )}

        {/* =================================================
            INFORMATION
        ================================================= */}

        <div className="transport-info">

          <div className="transport-info-icon">
            <ShieldCheck size={15} />
          </div>

          <div>

            <strong>
              Secure organization association
            </strong>

            <p>
              Your organization connection
              is stored securely and used to
              provide vehicle assignment and
              driver safety monitoring.
            </p>

          </div>

        </div>

        {/* =================================================
            ERROR
        ================================================= */}

        {error &&
          organizations.length > 0 && (
            <div className="transport-error">
              {error}
            </div>
          )}

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div className="transport-actions">

          {/* BACK */}

          <button
            type="button"
            className="transport-back-button"
            onClick={onBack}
            disabled={saving}
          >

            <ArrowLeft size={13} />

            Back

          </button>

          {/* CONTINUE */}

          <button
            type="button"
            className="transport-continue-button"
            onClick={handleContinue}
            disabled={
              !selectedOrganization ||
              saving
            }
          >

            {saving
              ? "Connecting..."
              : "Continue"}

            {!saving && (
              <ArrowRight size={13} />
            )}

          </button>

        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="transport-footer">

          <Users size={10} />

          Organization-managed driver account

        </div>

      </div>

    </div>
  );
}

export default TransportDetails;