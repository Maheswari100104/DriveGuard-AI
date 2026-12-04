import { useEffect, useState } from "react";

interface EmergencyContactData {
  name: string;
  phone: string;
  relationship: string;
  enabled: boolean;
  escalationSeconds: number;
}

const STORAGE_KEY =
  "driveguard_emergency_contact";

export default function EmergencyContact() {

  const [name, setName] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [relationship, setRelationship] =
    useState("");

  const [enabled, setEnabled] =
    useState(false);

  const [escalationSeconds, setEscalationSeconds] =
    useState(30);

  const [saved, setSaved] =
    useState(false);

  // =====================================================
  // Load saved contact
  // =====================================================

  useEffect(() => {

    const stored =
      localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return;
    }

    try {

      const contact:
        EmergencyContactData =
        JSON.parse(stored);

      setName(contact.name || "");
      setPhone(contact.phone || "");
      setRelationship(
        contact.relationship || ""
      );
      setEnabled(
        contact.enabled || false
      );
      setEscalationSeconds(
        contact.escalationSeconds || 30
      );

    } catch {

      console.warn(
        "Could not load emergency contact."
      );

    }

  }, []);


  // =====================================================
  // Save contact
  // =====================================================

  function saveContact() {

    if (!name.trim()) {
      alert("Please enter the contact name.");
      return;
    }

    if (!phone.trim()) {
      alert("Please enter the phone number.");
      return;
    }

    const contact:
      EmergencyContactData = {

      name: name.trim(),

      phone: phone.trim(),

      relationship:
        relationship.trim(),

      enabled,

      escalationSeconds,

    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(contact)
    );

    setSaved(true);

    window.setTimeout(
      () => setSaved(false),
      2500
    );
  }


  return (
    <section
      style={{
        marginTop: "24px",
        padding: "24px",
        borderRadius: "16px",
        background: "#11161c",
        border: "1px solid #252d36",
        color: "#ffffff",
      }}
    >

      {/* =================================================
          Header
          ================================================= */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "20px",
          marginBottom: "22px",
        }}
      >

        <div>

          <h2
            style={{
              margin: 0,
              fontSize: "20px",
            }}
          >
            Trusted Person
          </h2>

          <p
            style={{
              margin:
                "7px 0 0",
              color: "#8d98a5",
              fontSize: "14px",
              lineHeight: 1.5,
            }}
          >
            DriveGuard can use this contact for
            sustained drowsiness escalation.
          </p>

        </div>

        <div
          style={{
            padding:
              "7px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: 700,
            background:
              enabled
                ? "rgba(34, 197, 94, 0.12)"
                : "rgba(148, 163, 184, 0.10)",
            color:
              enabled
                ? "#4ade80"
                : "#94a3b8",
          }}
        >
          {enabled
            ? "ESCALATION ENABLED"
            : "ESCALATION OFF"}
        </div>

      </div>


      {/* =================================================
          Contact fields
          ================================================= */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
        }}
      >

        <label>

          <div
            style={{
              marginBottom: "7px",
              fontSize: "13px",
              color: "#aab4c0",
            }}
          >
            Contact name
          </div>

          <input
            type="text"
            value={name}
            onChange={event =>
              setName(event.target.value)
            }
            placeholder="e.g. John"
            style={inputStyle}
          />

        </label>


        <label>

          <div
            style={{
              marginBottom: "7px",
              fontSize: "13px",
              color: "#aab4c0",
            }}
          >
            Phone number
          </div>

          <input
            type="tel"
            value={phone}
            onChange={event =>
              setPhone(event.target.value)
            }
            placeholder="+91 98765 43210"
            style={inputStyle}
          />

        </label>


        <label>

          <div
            style={{
              marginBottom: "7px",
              fontSize: "13px",
              color: "#aab4c0",
            }}
          >
            Relationship
          </div>

          <input
            type="text"
            value={relationship}
            onChange={event =>
              setRelationship(
                event.target.value
              )
            }
            placeholder="e.g. Family"
            style={inputStyle}
          />

        </label>


        <label>

          <div
            style={{
              marginBottom: "7px",
              fontSize: "13px",
              color: "#aab4c0",
            }}
          >
            Escalate after
          </div>

          <select
            value={escalationSeconds}
            onChange={event =>
              setEscalationSeconds(
                Number(event.target.value)
              )
            }
            style={inputStyle}
          >

            <option value={15}>
              15 seconds
            </option>

            <option value={30}>
              30 seconds
            </option>

            <option value={60}>
              1 minute
            </option>

            <option value={90}>
              90 seconds
            </option>

            <option value={120}>
              2 minutes
            </option>

          </select>

        </label>

      </div>


      {/* =================================================
          Enable escalation
          ================================================= */}

      <div
        style={{
          marginTop: "20px",
          padding: "16px",
          borderRadius: "12px",
          background: "#0b0f14",
          border: "1px solid #222a33",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "20px",
        }}
      >

        <div>

          <div
            style={{
              fontWeight: 700,
              fontSize: "14px",
            }}
          >
            Enable trusted-person escalation
          </div>

          <div
            style={{
              marginTop: "5px",
              color: "#7f8a97",
              fontSize: "12px",
              lineHeight: 1.5,
            }}
          >
            If sustained drowsiness continues,
            DriveGuard will prepare an escalation
            to this contact.
          </div>

        </div>


        <button
          type="button"
          onClick={() =>
            setEnabled(!enabled)
          }
          aria-pressed={enabled}
          style={{
            minWidth: "64px",
            height: "34px",
            padding: "3px",
            borderRadius: "20px",
            border: "none",
            cursor: "pointer",
            background:
              enabled
                ? "#22c55e"
                : "#374151",
            transition:
              "background 0.2s ease",
          }}
        >

          <span
            style={{
              display: "block",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              background: "#ffffff",
              transform:
                enabled
                  ? "translateX(30px)"
                  : "translateX(0)",
              transition:
                "transform 0.2s ease",
            }}
          />

        </button>

      </div>


      {/* =================================================
          Safety note
          ================================================= */}

      <div
        style={{
          marginTop: "16px",
          padding: "13px 15px",
          borderRadius: "10px",
          background:
            "rgba(245, 158, 11, 0.08)",
          border:
            "1px solid rgba(245, 158, 11, 0.20)",
          color: "#d6b56b",
          fontSize: "12px",
          lineHeight: 1.5,
        }}
      >
        Prototype notice: saving a contact here does
        not place a real phone call. Real-world
        escalation will require a secure telephony
        service and explicit user configuration.
      </div>


      {/* =================================================
          Save button
          ================================================= */}

      <div
        style={{
          marginTop: "20px",
          display: "flex",
          alignItems: "center",
          gap: "14px",
        }}
      >

        <button
          type="button"
          onClick={saveContact}
          style={{
            padding:
              "11px 22px",
            borderRadius: "9px",
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Save Contact
        </button>

        {saved && (

          <span
            style={{
              color: "#4ade80",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            ✓ Contact saved
          </span>

        )}

      </div>

    </section>
  );
}


// =====================================================
// Input style
// =====================================================

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  borderRadius: "8px",
  border: "1px solid #303944",
  background: "#0b0f14",
  color: "#ffffff",
  outline: "none",
  fontSize: "14px",
};