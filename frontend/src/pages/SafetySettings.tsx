import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const SETTINGS_KEY = "driveguard_safety_settings";

type SafetySettingsData = {
  monitoringEnabled: boolean;
  voiceAlertsEnabled: boolean;
  wakeUpAudioEnabled: boolean;
  emergencyEnabled: boolean;
  locationSharingEnabled: boolean;
  escalationSeconds: number;
};

const defaultSettings: SafetySettingsData = {
  monitoringEnabled: true,
  voiceAlertsEnabled: true,
  wakeUpAudioEnabled: true,
  emergencyEnabled: true,
  locationSharingEnabled: true,
  escalationSeconds: 30,
};

export default function SafetySettings() {
  const navigate = useNavigate();

  const [settings, setSettings] =
    useState<SafetySettingsData>(defaultSettings);

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);

      if (stored) {
        setSettings({
          ...defaultSettings,
          ...JSON.parse(stored),
        });
      }
    } catch {
      setSettings(defaultSettings);
    }
  }, []);

  const updateSetting = (
    key: keyof SafetySettingsData,
    value: boolean | number
  ) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setSaved(true);
  };

  const toggle = (
    key: keyof SafetySettingsData,
    checked: boolean
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`ss-toggle ${checked ? "ss-toggle-on" : ""}`}
      onClick={() => updateSetting(key, !checked)}
    >
      <span />
    </button>
  );

  return (
    <div className="ss-page">
      <style>{`
        .ss-page {
          min-height: 100vh;
          background: #070d18;
          color: #f1f5f9;
          font-family: Inter, Arial, sans-serif;
          display: flex;
        }

        .ss-sidebar {
          width: 250px;
          flex-shrink: 0;
          background: #0a1221;
          border-right: 1px solid #23324a;
          padding: 28px 18px;
          display: flex;
          flex-direction: column;
        }

        .ss-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 38px;
          color: #f1f5f9;
          text-decoration: none;
        }

        .ss-brand-icon {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          background: #12345a;
          color: #55adff;
          display: grid;
          place-items: center;
          font-weight: 800;
        }

        .ss-brand strong,
        .ss-brand small {
          display: block;
        }

        .ss-brand small {
          color: #8fa2bc;
          font-size: 10px;
          margin-top: 5px;
          letter-spacing: 1px;
        }

        .ss-nav-label {
          color: #71839d;
          font-size: 10px;
          letter-spacing: 1.5px;
          margin: 0 0 12px 10px;
        }

        .ss-nav {
          display: grid;
          gap: 8px;
        }

        .ss-nav a {
          color: #aab9ce;
          text-decoration: none;
          padding: 13px 12px;
          border-radius: 9px;
          font-size: 13px;
        }

        .ss-nav a:hover {
          background: #111f34;
          color: #ffffff;
        }

        .ss-nav a.active {
          color: #65b5ff;
          background: #102b49;
          border: 1px solid #1b4d7a;
        }

        .ss-sidebar-footer {
          margin-top: auto;
          padding: 15px 10px;
          border-top: 1px solid #23324a;
          color: #8fa2bc;
          font-size: 12px;
        }

        .ss-sidebar-footer strong {
          color: #dce8f7;
          display: block;
          margin-bottom: 5px;
        }

        .ss-main {
          flex: 1;
          min-width: 0;
          padding: 30px 38px;
        }

        .ss-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 28px;
        }

        .ss-eyebrow {
          color: #55adff;
          font-size: 10px;
          letter-spacing: 2px;
          font-weight: 700;
          margin: 0 0 9px;
        }

        .ss-topbar h1 {
          margin: 0;
          font-size: clamp(24px, 3vw, 32px);
        }

        .ss-back {
          background: #111d30;
          border: 1px solid #2b3d57;
          color: #e3edf9;
          border-radius: 9px;
          padding: 11px 16px;
          cursor: pointer;
          white-space: nowrap;
        }

        .ss-back:hover {
          border-color: #55adff;
        }

        .ss-intro {
          display: flex;
          gap: 16px;
          align-items: center;
          background: linear-gradient(120deg, #102746, #0e192b);
          border: 1px solid #23476c;
          border-radius: 14px;
          padding: 23px;
          margin-bottom: 22px;
        }

        .ss-intro-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: #163b60;
          display: grid;
          place-items: center;
          color: #69bbff;
          font-size: 23px;
          flex-shrink: 0;
        }

        .ss-intro h2 {
          font-size: 17px;
          margin: 0 0 7px;
        }

        .ss-intro p {
          margin: 0;
          color: #a4b5ca;
          font-size: 13px;
          line-height: 1.6;
        }

        .ss-summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 24px;
        }

        .ss-summary-card {
          background: #0e1728;
          border: 1px solid #23324a;
          border-radius: 12px;
          padding: 18px;
        }

        .ss-summary-card span {
          display: block;
          color: #8fa2bc;
          font-size: 10px;
          letter-spacing: 1px;
          margin-bottom: 12px;
        }

        .ss-summary-card strong {
          font-size: 22px;
          display: block;
        }

        .ss-summary-card small {
          display: block;
          color: #8fa2bc;
          font-size: 11px;
          margin-top: 8px;
        }

        .ss-section {
          background: #0e1728;
          border: 1px solid #23324a;
          border-radius: 13px;
          padding: 22px;
          margin-bottom: 18px;
        }

        .ss-section h2 {
          margin: 0 0 6px;
          font-size: 17px;
        }

        .ss-section-description {
          color: #8fa2bc;
          font-size: 12px;
          line-height: 1.6;
          margin: 0 0 20px;
        }

        .ss-setting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 17px 0;
          border-top: 1px solid #202e43;
        }

        .ss-setting-copy {
          flex: 1;
        }

        .ss-setting-copy strong {
          display: block;
          font-size: 13px;
          margin-bottom: 6px;
        }

        .ss-setting-copy p {
          color: #8fa2bc;
          font-size: 12px;
          line-height: 1.5;
          margin: 0;
        }

        .ss-toggle {
          width: 46px;
          height: 26px;
          border-radius: 30px;
          border: 1px solid #3b4c63;
          background: #263449;
          padding: 3px;
          cursor: pointer;
          flex-shrink: 0;
          transition: background 0.2s;
        }

        .ss-toggle span {
          display: block;
          height: 18px;
          width: 18px;
          border-radius: 50%;
          background: #ffffff;
          transition: transform 0.2s;
        }

        .ss-toggle-on {
          background: #1685e8;
          border-color: #1685e8;
        }

        .ss-toggle-on span {
          transform: translateX(19px);
        }

        .ss-range-labels {
          display: flex;
          justify-content: space-between;
          color: #8fa2bc;
          font-size: 11px;
          margin-top: 10px;
        }

        .ss-range {
          width: 100%;
          margin-top: 16px;
          accent-color: #2996ff;
          cursor: pointer;
        }

        .ss-time-value {
          color: #62b5ff;
          font-weight: 700;
        }

        .ss-save-row {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 14px;
          padding: 10px 0 30px;
        }

        .ss-saved-message {
          color: #6ee7a0;
          font-size: 12px;
        }

        .ss-save {
          border: none;
          border-radius: 9px;
          background: #1685e8;
          color: white;
          padding: 13px 22px;
          font-weight: 700;
          cursor: pointer;
        }

        .ss-save:hover {
          background: #2996ff;
        }

        .ss-note {
          color: #8fa2bc;
          font-size: 11px;
          line-height: 1.6;
          margin: 0 0 20px;
        }

        @media (max-width: 850px) {
          .ss-sidebar {
            width: 190px;
          }

          .ss-main {
            padding: 24px 20px;
          }

          .ss-summary {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .ss-page {
            display: block;
          }

          .ss-sidebar {
            width: auto;
            padding: 18px;
            border-right: none;
            border-bottom: 1px solid #23324a;
          }

          .ss-sidebar-footer {
            margin-top: 20px;
          }

          .ss-main {
            padding: 20px 15px;
          }

          .ss-topbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .ss-intro {
            align-items: flex-start;
            padding: 17px;
          }

          .ss-section {
            padding: 17px;
          }
        }
      `}</style>

      

      <main className="ss-main">
        <header className="ss-topbar">
          <div>
            <p className="ss-eyebrow">DRIVER CONFIGURATION</p>
            <h1>Safety Settings</h1>
          </div>

          <button
            className="ss-back"
            onClick={() => navigate("/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </header>

        <section className="ss-intro">
          <div className="ss-intro-icon">⚙</div>
          <div>
            <h2>Personalise your safety system</h2>
            <p>
              Configure how DriveGuard AI warns you about drowsiness
              and handles emergency escalation. Always stop in a safe
              place before changing settings.
            </p>
          </div>
        </section>

        <section className="ss-summary">
          <article className="ss-summary-card">
            <span>AI MONITORING</span>
            <strong>
              {settings.monitoringEnabled ? "Enabled" : "Disabled"}
            </strong>
            <small>Driver alertness monitoring</small>
          </article>

          <article className="ss-summary-card">
            <span>EMERGENCY ALERTS</span>
            <strong>
              {settings.emergencyEnabled ? "Enabled" : "Disabled"}
            </strong>
            <small>Emergency escalation preference</small>
          </article>

          <article className="ss-summary-card">
            <span>ESCALATION TIME</span>
            <strong>{settings.escalationSeconds}s</strong>
            <small>Configured continuous drowsiness duration</small>
          </article>
        </section>

        <section className="ss-section">
          <h2>Detection & Warning</h2>
          <p className="ss-section-description">
            Manage the monitoring and warning features used by the
            driver safety system.
          </p>

          <div className="ss-setting-row">
            <div className="ss-setting-copy">
              <strong>Drowsiness Monitoring</strong>
              <p>
                Enable or disable the driver's drowsiness monitoring preference.
              </p>
            </div>
            {toggle("monitoringEnabled", settings.monitoringEnabled)}
          </div>

          <div className="ss-setting-row">
            <div className="ss-setting-copy">
              <strong>Voice Warning</strong>
              <p>Allow spoken alerts when drowsiness is detected.</p>
            </div>
            {toggle("voiceAlertsEnabled", settings.voiceAlertsEnabled)}
          </div>

          <div className="ss-setting-row">
            <div className="ss-setting-copy">
              <strong>Wake-Up Audio</strong>
              <p>Allow wake-up audio as an additional warning.</p>
            </div>
            {toggle("wakeUpAudioEnabled", settings.wakeUpAudioEnabled)}
          </div>
        </section>

        <section className="ss-section">
          <h2>Emergency Escalation</h2>
          <p className="ss-section-description">
            Choose your emergency preferences and the escalation
            threshold for continuous drowsiness.
          </p>

          <div className="ss-setting-row">
            <div className="ss-setting-copy">
              <strong>Emergency Escalation</strong>
              <p>
                Enable the emergency escalation preference when a
                prolonged drowsiness event occurs.
              </p>
            </div>
            {toggle("emergencyEnabled", settings.emergencyEnabled)}
          </div>

          <div className="ss-setting-row">
            <div className="ss-setting-copy">
              <strong>Share Location with Emergency Contact</strong>
              <p>
                Enable the preference to include location when an
                emergency alert is sent, if location is available.
              </p>
            </div>
            {toggle(
              "locationSharingEnabled",
              settings.locationSharingEnabled
            )}
          </div>

          <div style={{ paddingTop: 20 }}>
            <div className="ss-setting-copy">
              <strong>
                Continuous Drowsiness Threshold:{" "}
                <span className="ss-time-value">
                  {settings.escalationSeconds} seconds
                </span>
              </strong>
              <p>
                Set the duration before your configured emergency
                escalation threshold is reached.
              </p>
            </div>

            <input
              className="ss-range"
              type="range"
              min={10}
              max={60}
              step={5}
              value={settings.escalationSeconds}
              onChange={(event) =>
                updateSetting(
                  "escalationSeconds",
                  Number(event.target.value)
                )
              }
              aria-label="Emergency escalation time in seconds"
            />

            <div className="ss-range-labels">
              <span>10 seconds</span>
              <span>35 seconds</span>
              <span>60 seconds</span>
            </div>
          </div>
        </section>

        <p className="ss-note">
          Important: These settings are currently saved in this
          browser. They do not yet update the live safety engine,
          backend emergency service, or trusted contact configuration.
          We will connect those in the next implementation step.
        </p>

        <div className="ss-save-row">
          {saved && (
            <span className="ss-saved-message" role="status">
              ✓ Settings saved in this browser
            </span>
          )}

          <button className="ss-save" onClick={handleSave}>
            Save Settings
          </button>
        </div>
      </main>
    </div>
  );
}