import { useState } from "react";

interface PersonalDetailsProps {
  onComplete: () => void;
  onBack: () => void;
}

interface DriverProfile {
  fullName: string;
  age: string;
  phone: string;
  drivingExperience: string;
}

function PersonalDetails({
  onComplete,
  onBack,
}: PersonalDetailsProps) {

  // =========================================================
  // USER SESSION
  // =========================================================

  const userId = localStorage.getItem(
    "driveguard_user_id"
  );

  const isLoggedIn =
    localStorage.getItem(
      "driveguard_logged_in"
    ) === "true";

  // =========================================================
  // USER-SPECIFIC STORAGE KEY
  // =========================================================
  //
  // Each driver gets their own Personal Details storage.
  //
  // Example:
  //
  // driveguard_personal_profile_1
  // driveguard_personal_profile_2
  // driveguard_personal_profile_3
  //
  // This prevents one driver's information from appearing
  // for another driver.
  // =========================================================

  const STORAGE_KEY = userId
    ? `driveguard_personal_profile_${userId}`
    : "";

  // =========================================================
  // LOAD SAVED PROFILE
  // =========================================================

  let savedProfile: Partial<DriverProfile> = {};

  if (isLoggedIn && userId && STORAGE_KEY) {

    const existingProfile =
      localStorage.getItem(STORAGE_KEY);

    if (existingProfile) {
      try {
        savedProfile = JSON.parse(
          existingProfile
        );
      } catch {
        savedProfile = {};
      }
    }
  }

  // =========================================================
  // FORM STATE
  // =========================================================

  const [fullName, setFullName] = useState(
    savedProfile.fullName || ""
  );

  const [age, setAge] = useState(
    savedProfile.age || ""
  );

  const [phone, setPhone] = useState(
    savedProfile.phone || ""
  );

  const [drivingExperience, setDrivingExperience] =
    useState(
      savedProfile.drivingExperience || ""
    );

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // =========================================================
  // SUBMIT
  // =========================================================

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    setError("");

    // =======================================================
    // SESSION CHECK
    // =======================================================

    const currentUserId =
      localStorage.getItem(
        "driveguard_user_id"
      );

    const currentLoggedIn =
      localStorage.getItem(
        "driveguard_logged_in"
      ) === "true";

    if (
      !currentLoggedIn ||
      !currentUserId
    ) {
      setError(
        "Your login session could not be found. Please complete registration first."
      );

      return;
    }

    const numericUserId =
      Number(currentUserId);

    if (
      !Number.isFinite(numericUserId) ||
      numericUserId <= 0
    ) {
      setError(
        "Your login session is invalid. Please register again."
      );

      return;
    }

    // =======================================================
    // VALIDATION
    // =======================================================

    if (!fullName.trim()) {
      setError(
        "Please enter your full name."
      );

      return;
    }

   const MINIMUM_AGE = 18;
const MAXIMUM_AGE = 100;

const numericAge = Number(age);

if (
  !age.trim() ||
  !Number.isInteger(numericAge) ||
  numericAge < MINIMUM_AGE ||
  numericAge > MAXIMUM_AGE
) {
  setError(
    `Age must be a whole number between ${MINIMUM_AGE} and ${MAXIMUM_AGE}.`
  );
  return;
}

  

    if (
      Number.isNaN(numericAge) ||
      numericAge < 18 ||
      numericAge > 100
    ) {
      setError(
        "Please enter a valid age between 18 and 100."
      );

      return;
    }

    if (!phone.trim()) {
      setError(
        "Please enter your phone number."
      );

      return;
    }

    const normalizedPhone = phone.trim().replace(/[\s-]/g, "");
const digitsOnly = normalizedPhone.replace(/^\+91/, "");

if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
  setError("Enter a valid 10-digit Indian mobile number.");
  return;
}

    if (!drivingExperience) {
      setError(
        "Please select your driving experience."
      );

      return;
    }

    // =======================================================
    // NORMALIZE
    // =======================================================

    const normalizedFullName =
      fullName.trim();

    const normalizedDrivingExperience =
      drivingExperience.trim();

    // =======================================================
    // SAVE
    // =======================================================

    setLoading(true);

    try {

      const response = await fetch(
        "http://127.0.0.1:8000/profile",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            user_id:
              numericUserId,

            full_name:
              normalizedFullName,

            age:
              numericAge,

            phone:
              normalizedPhone,

            driving_experience:
              normalizedDrivingExperience,
          }),
        }
      );

      // =====================================================
      // RESPONSE
      // =====================================================

      let data: unknown = null;

      try {
        data =
          await response.json();
      } catch {
        data = null;
      }

      // =====================================================
      // BACKEND ERROR
      // =====================================================

      if (!response.ok) {

        let message =
          "Unable to save your profile.";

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
      // LOCAL PROFILE
      // =====================================================

      const profile: DriverProfile = {
        fullName:
          normalizedFullName,

        age:
          String(numericAge),

        phone:
          normalizedPhone,

        drivingExperience:
          normalizedDrivingExperience,
      };

      // =====================================================
      // SAVE PROFILE FOR THIS USER ONLY
      // =====================================================

      const userSpecificStorageKey =
        `driveguard_personal_profile_${numericUserId}`;

      localStorage.setItem(
        userSpecificStorageKey,
        JSON.stringify(profile)
      );
      localStorage.setItem(
  "driveguard_user_name",
  normalizedFullName
);

      // =====================================================
      // REMOVE OLD GENERIC PROFILE
      // =====================================================
      //
      // This removes the old storage format that caused
      // previous driver's data to appear.
      // =====================================================

      localStorage.removeItem(
        "driveguard_personal_profile"
      );

      // =====================================================
      // PROFILE COMPLETE
      // =====================================================

      localStorage.setItem(
        "driveguard_profile_complete",
        "true"
      );

      // =====================================================
      // CONTINUE
      // =====================================================

      onComplete();

    } catch (requestError) {

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to connect to the DriveGuard AI server."
      );

    } finally {

      setLoading(false);

    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div className="traveler-profile-page">

      <div className="traveler-profile-glow" />

      <div className="traveler-profile-card">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="traveler-profile-header">

          <div className="traveler-profile-brand">

            <div className="traveler-profile-logo">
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
              FOUR STEP PROGRESS
          ================================================= */}

          <div className="traveler-profile-steps">

            {/* STEP 1 */}

            <span className="step-complete">
              1
            </span>

            <div className="traveler-profile-step-line active" />

            {/* STEP 2 */}

            <span className="step-current">
              2
            </span>

            <div className="traveler-profile-step-line" />

            {/* STEP 3 */}

            <span className="step-next">
              3
            </span>

            <div className="traveler-profile-step-line" />

            {/* STEP 4 */}

            <span className="step-next">
              4
            </span>

            
            <span className="step-next">
              5
            </span>

          </div>

        </div>

        {/* =================================================
            HEADING
        ================================================= */}

        <div className="traveler-profile-heading">

          <span className="traveler-profile-eyebrow">
            DRIVER PROFILE
          </span>

          <h1>
            Set up your driver profile
          </h1>

          <p>
            Tell DriveGuard who is driving.
            This information helps connect
            safety events and trips with the
            correct driver.
          </p>

        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          className="traveler-profile-form"
          onSubmit={handleSubmit}
        >

          {/* =================================================
              DRIVER INFORMATION
          ================================================= */}

          <div className="traveler-profile-section">

            <div className="traveler-profile-section-title">

              <strong>
                Driver Information
              </strong>

              <span>
                Basic information used to
                identify you during a trip.
              </span>

            </div>

            <div className="traveler-profile-grid">

              {/* =================================================
                  FULL NAME
              ================================================= */}

              <div className="traveler-profile-field full-width">

                <label htmlFor="full-name">
                  Full Name
                </label>

                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(
                      event.target.value
                    )
                  }
                  placeholder="Enter your full name"
                  autoComplete="name"
                  disabled={loading}
                />

              </div>

              {/* =================================================
                  AGE
              ================================================= */}

              <div className="traveler-profile-field">

                <label htmlFor="age">
                  Age
                </label>

               <input
  id="age"
  type="number"
  min="18"
  max="100"
  step="1"
  value={age}
  onChange={(event) => setAge(event.target.value)}
  placeholder="Age"
  disabled={loading}
/>
              </div>

              {/* =================================================
                  PHONE
              ================================================= */}

              <div className="traveler-profile-field">

                <label htmlFor="phone">
                  Phone Number
                </label>

                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) =>
                    setPhone(
                      event.target.value
                    )
                  }
                  placeholder="+91 XXXXX XXXXX"
                  autoComplete="tel"
                  disabled={loading}
                />

              </div>

              {/* =================================================
                  DRIVING EXPERIENCE
              ================================================= */}

              <div className="traveler-profile-field full-width">

                <label htmlFor="driving-experience">
                  Driving Experience
                </label>

                <select
                  id="driving-experience"
                  value={
                    drivingExperience
                  }
                  onChange={(event) =>
                    setDrivingExperience(
                      event.target.value
                    )
                  }
                  disabled={loading}
                >

                  <option value="">
                    Select your experience
                  </option>

                  <option value="Less than 1 year">
                    Less than 1 year
                  </option>

                  <option value="1–3 years">
                    1–3 years
                  </option>

                  <option value="3–5 years">
                    3–5 years
                  </option>

                  <option value="5–10 years">
                    5–10 years
                  </option>

                  <option value="10+ years">
                    10+ years
                  </option>

                </select>

              </div>

            </div>

          </div>

          {/* =================================================
              ERROR
          ================================================= */}

          {error && (
            <div className="traveler-profile-error">
              {error}
            </div>
          )}

          {/* =================================================
              ACTION BUTTONS
          ================================================= */}

          <div className="traveler-profile-actions">

            <button
              type="button"
              className="traveler-profile-back"
              onClick={onBack}
              disabled={loading}
            >
              ← Back
            </button>

            <button
              type="submit"
              className="traveler-profile-continue"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : "Continue →"}
            </button>

          </div>

        </form>

        {/* =================================================
            INFORMATION NOTE
        ================================================= */}

        <div className="traveler-profile-note">

          <span className="traveler-profile-note-mark">
            i
          </span>

          <p>
            Your driver information is used
            to associate AI safety events,
            trips and emergency notifications
            with the correct driver.
            Organization and vehicle information
            will be configured in the next steps.
          </p>

        </div>

      </div>

    </div>
  );
}

export default PersonalDetails;