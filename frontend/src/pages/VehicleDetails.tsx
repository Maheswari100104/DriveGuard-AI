import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  ShieldCheck,
  Truck,
} from "lucide-react";

interface VehicleDetailsProps {
  onComplete: () => void;
  onBack: () => void;
}

interface TransportData {
  organizationCode?: string;
  organizationName?: string;
  location?: string;
}

interface VehicleData {
  vehicleType: string;
  registrationNumber: string;
  vehicleBrand: string;
  vehicleColor: string;
  manufacturingYear: string;
}

const API_BASE_URL = "http://127.0.0.1:8000";

const VehicleDetails: React.FC<VehicleDetailsProps> = ({
  onComplete,
  onBack,
}) => {
  // =========================================================
  // STATE
  // =========================================================

  const [transport, setTransport] =
    useState<TransportData | null>(null);

  const [vehicle, setVehicle] = useState<VehicleData>({
    vehicleType: "",
    registrationNumber: "",
    vehicleBrand: "",
    vehicleColor: "",
    manufacturingYear: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =========================================================
  // LOAD TRANSPORT + VEHICLE FROM DATABASE
  // =========================================================

  useEffect(() => {
    const loadVehicleInformation = async () => {
      try {
        setLoading(true);
        setError("");

        // -----------------------------------------------------
        // LOAD ORGANIZATION CACHE
        // -----------------------------------------------------

        const savedTransport =
          localStorage.getItem("driveguard_transport");

        if (savedTransport) {
          try {
            const parsedTransport =
              JSON.parse(savedTransport);

            setTransport({
              organizationCode:
                parsedTransport.organizationCode,

              organizationName:
                parsedTransport.organizationName,

              location:
                parsedTransport.location,
            });
          } catch {
            setTransport(null);
          }
        }

        // -----------------------------------------------------
        // GET LOGGED-IN USER
        // -----------------------------------------------------

        const userId =
          localStorage.getItem("driveguard_user_id");

        if (!userId) {
          setError(
            "Driver session not found. Please login again."
          );
          return;
        }

        // -----------------------------------------------------
        // LOAD VEHICLE FROM DATABASE
        // -----------------------------------------------------

        const response = await fetch(
          `${API_BASE_URL}/transport/my-vehicle/${userId}`
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load vehicle information."
          );
        }

        const data = await response.json();

        // -----------------------------------------------------
        // VEHICLE EXISTS
        // -----------------------------------------------------

        if (data.assigned && data.vehicle) {
          const dbVehicle = data.vehicle;

          setVehicle({
            vehicleType:
              dbVehicle.vehicle_type || "",

            registrationNumber:
              dbVehicle.registration_number || "",

            vehicleBrand:
              dbVehicle.brand || "",

            

            vehicleColor:
              dbVehicle.color || "",

            manufacturingYear:
              dbVehicle.manufacturing_year
                ? String(
                    dbVehicle.manufacturing_year
                  )
                : "",
          });

          // Cache successful database data
          localStorage.setItem(
            "driveguard_vehicle",
            JSON.stringify({
              vehicleType:
                dbVehicle.vehicle_type || "",

              registrationNumber:
                dbVehicle.registration_number || "",

              vehicleBrand:
                dbVehicle.brand || "",

              vehicleModel:
                dbVehicle.model || "",

              vehicleColor:
                dbVehicle.color || "",

              manufacturingYear:
                dbVehicle.manufacturing_year
                  ? String(
                      dbVehicle.manufacturing_year
                    )
                  : "",
            })
          );
        }
      } catch (err) {
        console.error(
          "Vehicle loading error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadVehicleInformation();
  }, []);

  // =========================================================
  // HANDLE INPUT CHANGE
  // =========================================================

  const handleChange = (
    field: keyof VehicleData,
    value: string
  ) => {
    setVehicle((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  // =========================================================
  // CONTINUE / SAVE VEHICLE
  // =========================================================

  const handleContinue = async () => {
    setError("");

    // -------------------------------------------------------
    // VALIDATION
    // -------------------------------------------------------

    if (!vehicle.vehicleType.trim()) {
      setError(
        "Please select your vehicle type."
      );
      return;
    }

    if (!vehicle.registrationNumber.trim()) {
      setError(
        "Please enter your registration / plate number."
      );
      return;
    }

    if (!vehicle.vehicleBrand.trim()) {
      setError(
        "Please enter the vehicle brand."
      );
      return;
    }

   

    // -------------------------------------------------------
    // USER ID
    // -------------------------------------------------------

    const userId =
      localStorage.getItem("driveguard_user_id");

    if (!userId) {
      setError(
        "Driver session not found. Please login again."
      );
      return;
    }

    // -------------------------------------------------------
    // SAVE TO DATABASE
    // -------------------------------------------------------

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE_URL}/transport/my-vehicle/${userId}`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            user_id: Number(userId),

            vehicle_type:
              vehicle.vehicleType.trim(),

            registration_number:
              vehicle.registrationNumber
                .trim()
                .toUpperCase(),

            brand:
              vehicle.vehicleBrand.trim(),

            

            color:
              vehicle.vehicleColor.trim() || null,

            manufacturing_year:
              vehicle.manufacturingYear
                ? Number(
                    vehicle.manufacturingYear
                  )
                : null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to save vehicle details."
        );
      }

      // -----------------------------------------------------
      // CACHE DATABASE RESPONSE
      // -----------------------------------------------------

      if (data.vehicle) {
        localStorage.setItem(
          "driveguard_vehicle",
          JSON.stringify({
            vehicleType:
              data.vehicle.vehicle_type,

            registrationNumber:
              data.vehicle.registration_number,

            vehicleBrand:
              data.vehicle.brand || "",

            vehicleModel:
              data.vehicle.model || "",

            vehicleColor:
              data.vehicle.color || "",

            manufacturingYear:
              data.vehicle.manufacturing_year
                ? String(
                    data.vehicle
                      .manufacturing_year
                  )
                : "",
          })
        );
      }

      // -----------------------------------------------------
      // MARK VEHICLE STEP COMPLETE
      // -----------------------------------------------------

      localStorage.setItem(
        "driveguard_vehicle_complete",
        "true"
      );

      // -----------------------------------------------------
      // NEXT STEP
      // -----------------------------------------------------

      onComplete();
    } catch (err) {
      console.error(
        "Vehicle save error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save vehicle details."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div className="vehicle-page">

      <div className="vehicle-glow" />

      <div className="vehicle-card">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="vehicle-header">

          <div className="vehicle-brand">

            <div className="vehicle-logo">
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

          {/* FOUR STEP INDICATOR */}

          <div className="vehicle-steps">

            {/* STEP 1 */}

            <span className="vehicle-step complete">
              ✓
            </span>

            <div className="vehicle-step-line active" />

            {/* STEP 2 */}

            <span className="vehicle-step complete">
              ✓
            </span>

            <div className="vehicle-step-line active" />

            {/* STEP 3 */}

            <span className="vehicle-step complete">
              ✓
            </span>

            <div className="vehicle-step-line active" />

            {/* STEP 4 */}

            <span className="vehicle-step current">
              4
            </span>
            <div className="vehicle-step-line" />

            <span className="vehicle-step">
              5
             </span>
          </div>

        </div>

        {/* =================================================
            HEADING
        ================================================= */}

        <div className="vehicle-heading">

          <span className="vehicle-eyebrow">
            VEHICLE DETAILS
          </span>

          <h1>
            Tell us about your vehicle
          </h1>

          <p>
            Enter the vehicle information used
            with your DriveGuard AI driver profile.
          </p>

        </div>

        {/* =================================================
            ORGANIZATION
        ================================================= */}

        {transport && (

          <div className="vehicle-organization">

            <div className="vehicle-organization-icon">
              <Truck size={17} />
            </div>

            <div>

              <span>
                TRANSPORT ORGANIZATION
              </span>

              <strong>
                {transport.organizationName ||
                  "Transport Organization"}
              </strong>

              <small>
                {transport.organizationCode}

                {transport.location
                  ? ` • ${transport.location}`
                  : ""}
              </small>

            </div>

            <CheckCircle2
              size={17}
              className="vehicle-organization-check"
            />

          </div>

        )}

        {/* =================================================
            LOADING
        ================================================= */}

        {loading && (

          <div className="vehicle-assignment-status">

            <div className="vehicle-status-icon">
              <Car size={17} />
            </div>

            <div>

              <strong>
                Loading vehicle information
              </strong>

              <span>
                Checking your saved vehicle details.
              </span>

            </div>

          </div>

        )}

        {/* =================================================
            VEHICLE FORM
        ================================================= */}

        {!loading && (

          <section className="vehicle-section">

            {/* SECTION HEADING */}

            <div className="vehicle-section-heading">

              <div className="vehicle-section-icon">
                <Car size={19} />
              </div>

              <div>

                <h2>
                  Vehicle Information
                </h2>

                <p>
                  Enter the details of the vehicle
                  you use for driving.
                </p>

              </div>

            </div>

            {/* =================================================
                FORM
            ================================================= */}

            <div className="vehicle-details-grid">

              {/* VEHICLE TYPE */}

              <div className="vehicle-detail">

                <span className="vehicle-detail-label">
                  Vehicle Type *
                </span>

                <select
                  value={vehicle.vehicleType}
                  onChange={(e) =>
                    handleChange(
                      "vehicleType",
                      e.target.value
                    )
                  }
                  className="vehicle-input"
                  disabled={saving}
                >
                  <option value="">
                    Select vehicle type
                  </option>

                  <option value="Bus">
                    Bus
                  </option>

                  <option value="Car">
                    Car
                  </option>

                  <option value="Van">
                    Van
                  </option>

                  <option value="Truck">
                    Truck
                  </option>

                  <option value="Taxi">
                    Taxi
                  </option>

                  <option value="Auto">
                    Auto
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

              {/* REGISTRATION NUMBER */}

              <div className="vehicle-detail">

                <span className="vehicle-detail-label">
                  Registration / Plate Number *
                </span>

                <input
                  type="text"
                  value={
                    vehicle.registrationNumber
                  }
                  onChange={(e) =>
                    handleChange(
                      "registrationNumber",
                      e.target.value.toUpperCase()
                    )
                  }
                  placeholder="TN 72 AB 1234"
                  className="vehicle-input"
                  disabled={saving}
                />

              </div>

              {/* BRAND */}

              <div className="vehicle-detail">

                <span className="vehicle-detail-label">
                  Vehicle Brand *
                </span>

                <input
                  type="text"
                  value={vehicle.vehicleBrand}
                  onChange={(e) =>
                    handleChange(
                      "vehicleBrand",
                      e.target.value
                    )
                  }
                  placeholder="Tata"
                  className="vehicle-input"
                  disabled={saving}
                />

              </div>

              

              {/* COLOR */}

              <div className="vehicle-detail">

                <span className="vehicle-detail-label">
                  Vehicle Color
                </span>

                <input
                  type="text"
                  value={vehicle.vehicleColor}
                  onChange={(e) =>
                    handleChange(
                      "vehicleColor",
                      e.target.value
                    )
                  }
                  placeholder="White"
                  className="vehicle-input"
                  disabled={saving}
                />

              </div>

              {/* MANUFACTURING YEAR */}

              <div className="vehicle-detail">

                <span className="vehicle-detail-label">
                  Manufacturing Year
                </span>

                <input
                  type="number"
                  value={
                    vehicle.manufacturingYear
                  }
                  onChange={(e) =>
                    handleChange(
                      "manufacturingYear",
                      e.target.value
                    )
                  }
                  placeholder="2024"
                  min="1990"
                  max={new Date().getFullYear()}
                  className="vehicle-input"
                  disabled={saving}
                />

              </div>

            </div>

          </section>

        )}

        {/* =================================================
            SAFETY INFORMATION
        ================================================= */}

        <div className="vehicle-info">

          <div className="vehicle-info-icon">
            <ShieldCheck size={17} />
          </div>

          <div>

            <strong>
              Vehicle information is securely stored
            </strong>

            <p>
              These details are linked to your
              DriveGuard driver profile and can
              be updated later.
            </p>

          </div>

        </div>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (

          <div
            className="vehicle-error"
            role="alert"
          >
            {error}
          </div>

        )}

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div className="vehicle-actions">

          {/* BACK */}

          <button
            type="button"
            className="vehicle-back-button"
            onClick={onBack}
            disabled={loading || saving}
          >

            <ArrowLeft size={15} />

            Back

          </button>

          {/* CONTINUE */}

          <button
            type="button"
            className="vehicle-continue-button"
            onClick={handleContinue}
            disabled={loading || saving}
          >

            {saving
              ? "Saving..."
              : "Continue"}

            {!saving && (
              <ArrowRight size={15} />
            )}

          </button>

        </div>

      </div>

      {/* FOOTER */}

      <div className="vehicle-footer">
        DriveGuard AI • Intelligent Transport
        Safety System
      </div>

    </div>
  );
};

export default VehicleDetails;