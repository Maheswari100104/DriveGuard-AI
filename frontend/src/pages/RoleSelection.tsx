import {
  ArrowRight,
  CarFront,
  ShieldCheck,
  Truck,
  Users,
  MapPin,
  Activity,
} from "lucide-react";

import "../App.css";

interface RoleSelectionProps {
  onDriver: () => void;
  onAdmin: () => void;
}

function RoleSelection({
  onDriver,
  onAdmin,
}: RoleSelectionProps) {
  return (
    <>
      <style>{`
        .driveguard-role-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px 20px;
          box-sizing: border-box;

          background:
            radial-gradient(
              circle at 15% 10%,
              rgba(37, 99, 235, 0.16),
              transparent 30%
            ),
            radial-gradient(
              circle at 85% 90%,
              rgba(14, 165, 233, 0.12),
              transparent 32%
            ),
            #050b14;
        }

        .driveguard-role-container {
          width: 100%;
          max-width: 980px;
        }

        /* =========================
           HEADER
        ========================= */

        .driveguard-role-header {
          text-align: center;
          margin-bottom: 34px;
        }

        .driveguard-role-logo {
          width: 72px;
          height: 72px;
          margin: 0 auto 18px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 20px;

          background:
            linear-gradient(
              135deg,
              #2563eb,
              #0ea5e9
            );

          color: #ffffff;

          font-size: 25px;
          font-weight: 800;
          letter-spacing: -1px;

          box-shadow:
            0 15px 40px rgba(37, 99, 235, 0.28);
        }

        .driveguard-role-eyebrow {
          display: block;

          margin-bottom: 9px;

          color: #60a5fa;

          font-size: 11px;
          font-weight: 700;

          letter-spacing: 1.8px;
          text-transform: uppercase;
        }

        .driveguard-role-header h1 {
          margin: 0;

          color: #f8fafc;

          font-size: 36px;
          line-height: 1.15;
          font-weight: 750;

          letter-spacing: -0.8px;
        }

        .driveguard-role-header p {
          max-width: 520px;
          margin: 12px auto 0;

          color: #94a3b8;

          font-size: 14px;
          line-height: 1.6;
        }

        /* =========================
           ROLE SECTION
        ========================= */

        .driveguard-role-section {
          width: 100%;
        }

        .driveguard-role-section-title {
          margin-bottom: 14px;

          color: #64748b;

          font-size: 11px;
          font-weight: 700;

          letter-spacing: 1.2px;
          text-transform: uppercase;
        }

        .driveguard-role-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        /* =========================
           ROLE CARD
        ========================= */

        .driveguard-role-button {
          position: relative;

          width: 100%;
          min-height: 230px;

          padding: 26px;

          display: flex;
          flex-direction: column;
          align-items: flex-start;

          border: 1px solid rgba(148, 163, 184, 0.16);
          border-radius: 20px;

          background:
            linear-gradient(
              145deg,
              rgba(15, 23, 42, 0.98),
              rgba(9, 18, 32, 0.98)
            );

          color: #f8fafc;

          font-family: inherit;
          text-align: left;

          cursor: pointer;

          overflow: hidden;

          transition:
            border-color 0.25s ease,
            background 0.25s ease,
            transform 0.25s ease,
            box-shadow 0.25s ease;
        }

        .driveguard-role-button::before {
          content: "";

          position: absolute;
          top: -90px;
          right: -90px;

          width: 180px;
          height: 180px;

          border-radius: 50%;

          background: rgba(37, 99, 235, 0.08);

          transition:
            transform 0.3s ease,
            background 0.3s ease;
        }

        .driveguard-role-button:hover {
          border-color: rgba(59, 130, 246, 0.55);

          background:
            linear-gradient(
              145deg,
              rgba(17, 28, 49, 0.98),
              rgba(10, 22, 39, 0.98)
            );

          transform: translateY(-4px);

          box-shadow:
            0 18px 45px rgba(0, 0, 0, 0.32),
            0 0 30px rgba(37, 99, 235, 0.08);
        }

        .driveguard-role-button:hover::before {
          transform: scale(1.35);

          background: rgba(37, 99, 235, 0.12);
        }

        .driveguard-role-button:active {
          transform: translateY(-1px);
        }

        .driveguard-role-button:focus-visible {
          outline: 2px solid #38bdf8;
          outline-offset: 4px;
        }

        /* =========================
           ICON
        ========================= */

        .driveguard-role-icon {
          position: relative;
          z-index: 1;

          width: 52px;
          height: 52px;

          margin-bottom: 20px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 14px;

          background:
            linear-gradient(
              135deg,
              rgba(37, 99, 235, 0.18),
              rgba(14, 165, 233, 0.10)
            );

          border: 1px solid rgba(59, 130, 246, 0.22);

          color: #60a5fa;

          transition:
            background 0.25s ease,
            transform 0.25s ease;
        }

        .driveguard-role-button:hover
        .driveguard-role-icon {
          background:
            linear-gradient(
              135deg,
              rgba(37, 99, 235, 0.28),
              rgba(14, 165, 233, 0.16)
            );

          transform: scale(1.04);
        }

        /* =========================
           CONTENT
        ========================= */

        .driveguard-role-button-content {
          position: relative;
          z-index: 1;

          flex: 1;
          width: 100%;
        }

        .driveguard-role-button-title {
          display: block;

          margin-bottom: 8px;

          color: #f8fafc;

          font-size: 20px;
          font-weight: 700;

          letter-spacing: -0.2px;
        }

        .driveguard-role-button-description {
          display: block;

          max-width: 360px;

          color: #64748b;

          font-size: 13px;
          line-height: 1.55;
        }

        /* =========================
           FEATURE LIST
        ========================= */

        .driveguard-role-features {
          position: relative;
          z-index: 1;

          display: flex;
          flex-wrap: wrap;

          gap: 7px;

          margin-top: 18px;
        }

        .driveguard-role-feature {
          display: inline-flex;
          align-items: center;
          gap: 5px;

          padding: 5px 8px;

          border: 1px solid rgba(148, 163, 184, 0.10);
          border-radius: 7px;

          background: rgba(15, 23, 42, 0.55);

          color: #64748b;

          font-size: 10px;
        }

        /* =========================
           ARROW
        ========================= */

        .driveguard-role-arrow {
          position: absolute;
          z-index: 2;

          right: 22px;
          bottom: 22px;

          width: 34px;
          height: 34px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 9px;

          background: rgba(30, 41, 59, 0.7);

          color: #475569;

          transition:
            color 0.2s ease,
            background 0.2s ease,
            transform 0.2s ease;
        }

        .driveguard-role-button:hover
        .driveguard-role-arrow {
          color: #ffffff;

          background: rgba(37, 99, 235, 0.75);

          transform: translateX(3px);
        }

        /* =========================
           SYSTEM STATUS
        ========================= */

        .driveguard-role-status {
          max-width: 500px;

          margin: 28px auto 0;
          padding: 13px 16px;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;

          border: 1px solid rgba(148, 163, 184, 0.10);
          border-radius: 12px;

          background: rgba(15, 23, 42, 0.55);
        }

        .driveguard-role-status-dot {
          width: 8px;
          height: 8px;

          flex-shrink: 0;

          border-radius: 50%;

          background: #22c55e;

          box-shadow:
            0 0 0 4px rgba(34, 197, 94, 0.08),
            0 0 12px rgba(34, 197, 94, 0.25);
        }

        .driveguard-role-status-content {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .driveguard-role-status-content strong {
          color: #cbd5e1;

          font-size: 11px;
          font-weight: 700;
        }

        .driveguard-role-status-content span {
          color: #475569;

          font-size: 11px;
        }

        /* =========================
           FOOTER
        ========================= */

        .driveguard-role-footer {
          margin-top: 20px;

          text-align: center;
        }

        .driveguard-role-footer span {
          color: #334155;

          font-size: 10px;
        }

        /* =========================
           RESPONSIVE
        ========================= */

        @media (max-width: 720px) {
          .driveguard-role-options {
            grid-template-columns: 1fr;
          }

          .driveguard-role-button {
            min-height: 210px;
          }
        }

        @media (max-width: 520px) {
          .driveguard-role-page {
            padding: 24px 14px;
          }

          .driveguard-role-header {
            margin-bottom: 26px;
          }

          .driveguard-role-logo {
            width: 64px;
            height: 64px;
          }

          .driveguard-role-header h1 {
            font-size: 29px;
          }

          .driveguard-role-header p {
            font-size: 13px;
          }

          .driveguard-role-button {
            min-height: 205px;
            padding: 22px;
          }

          .driveguard-role-button-title {
            font-size: 18px;
          }

          .driveguard-role-button-description {
            font-size: 12px;
          }
        }
      `}</style>

      <div className="driveguard-role-page">
        <div className="driveguard-role-container">

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="driveguard-role-header">

            <div className="driveguard-role-logo">
              DG
            </div>

            <span className="driveguard-role-eyebrow">
              AI DRIVER SAFETY PLATFORM
            </span>

            <h1>
              DriveGuard AI
            </h1>

            <p>
              Intelligent driver monitoring and transport
              safety management in one platform.
            </p>

          </div>

          {/* =================================================
              ROLE SELECTION
          ================================================= */}

          <div className="driveguard-role-section">

            <div className="driveguard-role-section-title">
              Choose your workspace
            </div>

            <div className="driveguard-role-options">

              {/* =================================================
                  DRIVER
              ================================================= */}

              <button
                type="button"
                className="driveguard-role-button"
                onClick={onDriver}
              >

                <div className="driveguard-role-icon">
                  <CarFront size={25} />
                </div>

                <div className="driveguard-role-button-content">

                  <span className="driveguard-role-button-title">
                    Driver
                  </span>

                  <span className="driveguard-role-button-description">
                    Monitor your driving safety with AI-powered
                    drowsiness detection, alerts and emergency
                    location sharing.
                  </span>

                  <div className="driveguard-role-features">

                    <span className="driveguard-role-feature">
                      <Activity size={11} />
                      Safety Monitoring
                    </span>

                    <span className="driveguard-role-feature">
                      <ShieldCheck size={11} />
                      Drowsiness Detection
                    </span>

                  </div>

                </div>

                <span
                  className="driveguard-role-arrow"
                  aria-hidden="true"
                >
                  <ArrowRight size={17} />
                </span>

              </button>

              {/* =================================================
                  TRAVEL ADMIN
              ================================================= */}

              <button
                type="button"
                className="driveguard-role-button"
                onClick={onAdmin}
              >

                <div className="driveguard-role-icon">
                  <Truck size={25} />
                </div>

                <div className="driveguard-role-button-content">

                  <span className="driveguard-role-button-title">
                    Travel Admin
                  </span>

                  <span className="driveguard-role-button-description">
                    Manage drivers, vehicles, safety alerts,
                    driver locations and transport operations
                    from one centralized dashboard.
                  </span>

                  <div className="driveguard-role-features">

                    <span className="driveguard-role-feature">
                      <Users size={11} />
                      Driver Management
                    </span>

                    <span className="driveguard-role-feature">
                      <MapPin size={11} />
                      Location Tracking
                    </span>

                  </div>

                </div>

                <span
                  className="driveguard-role-arrow"
                  aria-hidden="true"
                >
                  <ArrowRight size={17} />
                </span>

              </button>

            </div>

          </div>

          {/* =================================================
              SYSTEM STATUS
          ================================================= */}

          <div className="driveguard-role-status">

            <span className="driveguard-role-status-dot" />

            <div className="driveguard-role-status-content">

              <strong>
                System Online
              </strong>

              <span>
                •
              </span>

              <span>
                AI safety services active
              </span>

            </div>

          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="driveguard-role-footer">
            <span>
              DriveGuard AI • Intelligent Transport Safety System
            </span>
          </div>

        </div>
      </div>
    </>
  );
}

export default RoleSelection;