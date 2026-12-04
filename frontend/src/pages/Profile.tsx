import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

type DriverProfile = {
  fullName: string;
  age: string;
  phone: string;
  drivingExperience: string;
};

const emptyProfile: DriverProfile = {
  fullName: "",
  age: "",
  phone: "",
  drivingExperience: "",
};

export default function Profile() {
  const [profile, setProfile] =
    useState<DriverProfile>(emptyProfile);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const userId = localStorage.getItem("driveguard_user_id");
  const profileKey = userId
    ? `driveguard_personal_profile_${userId}`
    : "";

  useEffect(() => {
    if (!userId) {
      setMessage("Please sign in again to view your profile.");
      setLoading(false);
      return;
    }

    const loadProfile = async () => {
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/profile/${userId}`
        );

        if (response.status === 404) {
          setProfile({
            ...emptyProfile,
            fullName:
              localStorage.getItem("driveguard_user_name") || "",
          });
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load profile from database.");
        }

        const data = await response.json();

        const loadedProfile: DriverProfile = {
          fullName: data.full_name ?? "",
          age: String(data.age ?? ""),
          phone: data.phone ?? "",
          drivingExperience: data.driving_experience ?? "",
        };

        setProfile(loadedProfile);

        localStorage.setItem(
          profileKey,
          JSON.stringify(loadedProfile)
        );
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadProfile();
  }, [userId, profileKey]);

  const updateField = (
    field: keyof DriverProfile,
    value: string
  ) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!profileKey) {
      setMessage("Please sign in again before saving.");
      return;
    }

    try {
      localStorage.setItem(
        profileKey,
        JSON.stringify(profile)
      );

      if (profile.fullName.trim()) {
        localStorage.setItem(
          "driveguard_user_name",
          profile.fullName.trim()
        );
      }

      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch {
      setMessage("Unable to save your profile.");
    }
  };

  const fields: {
    key: keyof DriverProfile;
    label: string;
    type?: string;
  }[] = [
    { key: "fullName", label: "Full name" },
    { key: "age", label: "Age", type: "number" },
    { key: "phone", label: "Phone number", type: "tel" },
    {
      key: "drivingExperience",
      label: "Driving experience",
    },
  ];

  const cancelEditing = () => {
    try {
      const saved = profileKey
        ? localStorage.getItem(profileKey)
        : null;

      setProfile(
        saved
          ? {
              ...emptyProfile,
              ...JSON.parse(saved),
            }
          : {
              ...emptyProfile,
              fullName:
                localStorage.getItem("driveguard_user_name") || "",
            }
      );
    } catch {
      setProfile(emptyProfile);
    }

    setEditing(false);
    setMessage("Changes discarded.");
  };

  return (
    <div className="profile-page">
      <style>{`
        .profile-page {
          min-height: 100vh;
          padding: 32px;
          background: #070d18;
          color: #eaf1ff;
          font-family: Inter, system-ui, sans-serif;
        }

        .profile-page,
        .profile-page * {
          box-sizing: border-box;
        }

        .profile-container {
          max-width: 1160px;
          margin: 0 auto;
        }

        .profile-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 26px;
        }

        .profile-header h1 {
          margin: 6px 0;
          font-size: 30px;
        }

        .profile-header p {
          color: #a7b9d4;
        }

        .profile-eyebrow {
          color: #49b3ff !important;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .profile-card {
          padding: 30px;
          border: 1px solid #23324a;
          border-radius: 18px;
          background: #0e1728;
        }

        .profile-card h2 {
          margin-top: 0;
          color: #f1f5ff;
          font-size: 24px;
        }

        .profile-card > p {
          margin-bottom: 24px;
          color: #a7b9d4;
        }

        .profile-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
        }

        .profile-field {
          display: grid;
          gap: 9px;
          color: #cbd8ee;
          font-size: 13px;
          font-weight: 700;
        }

        .profile-field input {
          width: 100%;
          min-height: 48px;
          padding: 12px;
          border: 1px solid #2a3b55;
          border-radius: 9px;
          background: #091323;
          color: #f1f5f9;
          font: inherit;
          outline: none;
        }

        .profile-field input:focus {
          border-color: #3994ff;
          box-shadow: 0 0 0 3px rgba(57, 148, 255, 0.12);
        }

        .profile-field input:disabled {
          opacity: 0.85;
          cursor: default;
        }

        .profile-actions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 28px;
        }

        .profile-button {
          min-height: 46px;
          padding: 12px 20px;
          border: 1px solid #345577;
          border-radius: 10px;
          background: #15376a;
          color: white;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .profile-button:hover {
          background: #1d4b89;
        }

        .profile-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .profile-message {
          margin-top: 20px;
          padding: 13px;
          border: 1px solid #315a7d;
          border-radius: 9px;
          background: #10243b;
          color: #c4e6ff;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .profile-back {
          color: #93c5fd;
          text-decoration: none;
          white-space: nowrap;
        }

        .profile-back:hover {
          color: #dbeafe;
        }

        .profile-loading {
          padding: 24px 0;
          color: #a7b9d4;
        }

        @media (max-width: 650px) {
          .profile-page {
            padding: 18px;
          }

          .profile-grid {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .profile-header {
            align-items: flex-start;
          }

          .profile-header h1 {
            font-size: 25px;
          }

          .profile-card {
            padding: 20px;
          }

          .profile-actions {
            flex-direction: column-reverse;
          }

          .profile-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="profile-container">
        <header className="profile-header">
          <div>
            <p className="profile-eyebrow">DRIVER ACCOUNT</p>
            <h1>My Profile</h1>
            <p>View and update your personal details.</p>
          </div>

          <Link className="profile-back" to="/dashboard">
            ← Dashboard
          </Link>
        </header>

        <form className="profile-card" onSubmit={handleSave}>
          <h2>Driver details</h2>
          <p>Keep your information up to date.</p>

          {loading ? (
            <div className="profile-loading">
              Loading your profile...
            </div>
          ) : (
            <div className="profile-grid">
              {fields.map((field) => (
                <label
                  className="profile-field"
                  key={field.key}
                >
                  {field.label}

                  <input
                    type={field.type || "text"}
                    value={profile[field.key]}
                    disabled={!editing}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                    required={field.key === "fullName"}
                    min={field.key === "age" ? 1 : undefined}
                    maxLength={
                      field.type === "number"
                        ? undefined
                        : field.key === "drivingExperience"
                          ? 250
                          : 100
                    }
                  />
                </label>
              ))}
            </div>
          )}

          {message && (
            <div className="profile-message" role="status">
              {message}
            </div>
          )}

          <div className="profile-actions">
            {!editing ? (
              <button
                type="button"
                className="profile-button"
                disabled={loading || !userId}
                onClick={() => {
                  setEditing(true);
                  setMessage("");
                }}
              >
                Edit profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="profile-button"
                  onClick={cancelEditing}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-button"
                  disabled={!profileKey || loading}
                >
                  Save changes
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}