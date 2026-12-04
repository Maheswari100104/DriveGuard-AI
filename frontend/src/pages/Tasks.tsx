import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";



type DriverTask = {

  id: number;

  user_id: number;

  assigned_by: number;

  title: string;

  description: string;

  pickup_location: string;

  destination: string;

  scheduled_at: string;

  status: string;

  created_at: string;

};



const API_BASE_URL = "http://127.0.0.1:8000";



export default function Tasks() {

  const navigate = useNavigate();



  const [tasks, setTasks] = useState<DriverTask[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);



  useEffect(() => {

    const userId = localStorage.getItem("driveguard_user_id");



    if (!userId) {

      setError("Please sign in again. Your driver ID was not found.");

      setLoading(false);

      return;

    }



    const loadTasks = async () => {

      try {

        const response = await fetch(

          `${API_BASE_URL}/tasks/driver/${encodeURIComponent(userId)}`

        );



        const data = await response.json().catch(() => []);



        if (!response.ok) {

          throw new Error(

            data?.detail || "Unable to load assigned tasks."

          );

        }



        setTasks(Array.isArray(data) ? data : []);

      } catch (err) {

        setError(

          err instanceof Error

            ? err.message

            : "Unable to connect to the DriveGuard server."

        );

      } finally {

        setLoading(false);

      }

    };



    void loadTasks();

  }, []);



  const updateTaskStatus = async (
    taskId: number,
    status: "acknowledged" | "completed"
  ) => {
    setUpdatingTaskId(taskId);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail = data?.detail;
        const message = Array.isArray(detail)
          ? detail.map((item: { msg?: string }) => item.msg || "Invalid request").join("; ")
          : typeof detail === "string"
            ? detail
            : "Unable to update task status.";
        throw new Error(message);
      }

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId
            ? { ...task, status: data?.status || status }
            : task
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update task status."
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const formatDate = (value: string) => {

    const date = new Date(value);



    return Number.isNaN(date.getTime())

      ? value

      : date.toLocaleString();

  };



  const formatStatus = (status: string) =>

    status.replaceAll("_", " ").replace(/^./, (letter) =>

      letter.toUpperCase()

    );



  return (

    <div className="tasks-app">

      <main className="tasks-main">

        <header className="tasks-topbar">

          <div>

            <p className="tasks-eyebrow">DRIVER OPERATIONS</p>

            <h1>Task Assigned</h1>

            <p className="tasks-subtitle">

              Manage and review your assigned Savari trips.

            </p>

          </div>



          <button

            type="button"

            className="tasks-back-button"

            onClick={() => navigate("/dashboard")}

          >

            ← Back to Dashboard

          </button>

        </header>



        <section className="tasks-intro">

          <div className="tasks-intro-icon">▤</div>

          <div>

            <h2>Your assigned trips</h2>

            <p>

              Check your pickup point, destination and scheduled trip time.

              Contact your Admin if any details need correction.

            </p>

          </div>

        </section>



        <div className="tasks-summary-grid">

          <article className="tasks-summary-card">

            <span>TOTAL ASSIGNED</span>

            <strong>{tasks.length}</strong>

            <small>Tasks available in your account</small>

          </article>



          <article className="tasks-summary-card">

            <span>IN PROGRESS</span>

            <strong>

              {tasks.filter((task) => task.status === "in_progress").length}

            </strong>

            <small>Trips currently marked in progress</small>

          </article>



          <article className="tasks-summary-card">

            <span>COMPLETED</span>

            <strong>

              {tasks.filter((task) => task.status === "completed").length}

            </strong>

            <small>Trips marked as completed</small>

          </article>

        </div>



        <section className="tasks-list-section">

          <div className="tasks-section-heading">

            <div>

              <h2>My Savari Tasks</h2>

              <p>Tasks assigned to your driver account by the Admin.</p>

            </div>

            <span className="tasks-count">{tasks.length} tasks</span>

          </div>



          {loading && (

            <div className="tasks-message">

              Loading your assigned tasks...

            </div>

          )}



          {!loading && error && (

            <div className="tasks-message tasks-error" role="alert">

              {error}

            </div>

          )}



          {!loading && !error && tasks.length === 0 && (

            <div className="tasks-empty">

              <div className="tasks-empty-icon">▤</div>

              <h3>No tasks assigned yet</h3>

              <p>

                When your Admin assigns a Savari trip, it will appear here.

              </p>

            </div>

          )}



          {!loading && !error && tasks.length > 0 && (

            <div className="tasks-list">

              {tasks.map((task) => (

                <article className="tasks-card" key={task.id}>

                  <div className="tasks-card-header">

                    <div>

                      <span className="tasks-card-label">

                        SAVARI · TASK #{task.id}

                      </span>

                      <h3>{task.title}</h3>

                    </div>



                    <span

                      className={`tasks-status tasks-status-${task.status}`}

                    >

                      {formatStatus(task.status)}

                    </span>

                  </div>



                  {task.description && (

                    <p className="tasks-description">

                      {task.description}

                    </p>

                  )}



                  <div className="tasks-route">

                    <div className="tasks-route-point">

                      <span className="tasks-route-dot pickup-dot" />

                      <div>

                        <small>PICKUP LOCATION</small>

                        <strong>{task.pickup_location}</strong>

                      </div>

                    </div>



                    <div className="tasks-route-line" />



                    <div className="tasks-route-point">

                      <span className="tasks-route-dot destination-dot" />

                      <div>

                        <small>DESTINATION</small>

                        <strong>{task.destination}</strong>

                      </div>

                    </div>

                  </div>



                  <div className="tasks-card-footer">

                    <div>

                      <small>SCHEDULED TRIP</small>

                      <strong>{formatDate(task.scheduled_at)}</strong>

                    </div>

                    <div>

                      <small>ASSIGNED BY</small>

                      <strong>Admin #{task.assigned_by}</strong>

                    </div>

                  </div>

                  <div className="tasks-actions">
                    {task.status === "assigned" && (
                      <button
                        type="button"
                        className="tasks-action-button tasks-acknowledge"
                        disabled={updatingTaskId === task.id}
                        onClick={() => updateTaskStatus(task.id, "acknowledged")}
                      >
                        {updatingTaskId === task.id
                          ? "Updating..."
                          : "I've Received & Read This Task"}
                      </button>
                    )}

                    {task.status === "acknowledged" && (
                      <button
                        type="button"
                        className="tasks-action-button tasks-complete"
                        disabled={updatingTaskId === task.id}
                        onClick={() => updateTaskStatus(task.id, "completed")}
                      >
                        {updatingTaskId === task.id
                          ? "Updating..."
                          : "Mark Task as Completed"}
                      </button>
                    )}

                    {task.status === "completed" && (
                      <p className="tasks-completed-message">
                        ✓ Task completed successfully. Your Admin can review the status.
                      </p>
                    )}
                  </div>

                </article>

              ))}

            </div>

          )}

        </section>



        <footer className="tasks-footer">

          DriveGuard AI · Driver safety and trip management

        </footer>

      </main>



      <style>{`

        .tasks-app {

          --tasks-bg: #070d18;

          --tasks-panel: #0e1728;

          --tasks-border: #23324a;

          --tasks-text: #f1f5f9;

          --tasks-muted: #8fa2bc;

          min-height: 100vh;

          display: flex;

          background: var(--tasks-bg);

          color: var(--tasks-text);

          font-family: Inter, system-ui, sans-serif;

        }



        .tasks-app \* { box-sizing: border-box; }



        .tasks-sidebar {

          width: 250px;

          flex-shrink: 0;

          min-height: 100vh;

          padding: 26px 16px;

          display: flex;

          flex-direction: column;

          background: #0b1424;

          border-right: 1px solid var(--tasks-border);

        }



        .tasks-brand {

          display: flex;

          align-items: center;

          gap: 12px;

          padding: 2px 8px 30px;

          color: var(--tasks-text);

          text-decoration: none;

        }



        .tasks-brand-icon {

          width: 43px;

          height: 43px;

          display: grid;

          place-items: center;

          border-radius: 12px;

          background: linear-gradient(135deg,#2563eb,#0ea5e9);

          font-weight: 900;

        }



        .tasks-brand strong, .tasks-brand small,

        .tasks-sidebar-footer strong, .tasks-sidebar-footer small {

          display: block;

        }



        .tasks-brand strong { font-size: 14px; }

        .tasks-brand small {

          color: var(--tasks-muted);

          margin-top: 4px;

          font-size: 9px;

          letter-spacing: 1.3px;

        }



        .tasks-nav-label {

          margin: 4px 10px 12px;

          color: #71849f;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.3px;

        }



        .tasks-nav { display: grid; gap: 6px; }



        .tasks-nav a {

          display: flex;

          align-items: center;

          gap: 12px;

          padding: 12px;

          border-radius: 9px;

          color: #a7b6cc;

          font-size: 12px;

          text-decoration: none;

          transition: background .15s ease;

        }



        .tasks-nav a:hover, .tasks-nav a.active {

          background: #152a45;

          color: #60b6ff;

        }



        .tasks-nav a.active { box-shadow: inset 3px 0 #2996ff; }



        .tasks-sidebar-footer {

          display: flex;

          align-items: center;

          gap: 10px;

          margin-top: auto;

          padding: 16px 8px 0;

          border-top: 1px solid var(--tasks-border);

        }



        .tasks-safe-dot {

          width: 9px;

          height: 9px;

          flex-shrink: 0;

          border-radius: 50%;

          background: #34d399;

          box-shadow: 0 0 10px #34d39955;

        }



        .tasks-sidebar-footer strong { font-size: 11px; }

        .tasks-sidebar-footer small {

          margin-top: 4px;

          font-size: 10px;

          color: var(--tasks-muted);

        }



        .tasks-main {

          width: min(1200px, 100%);

          min-width: 0;

          margin: 0 auto;

          padding: 32px clamp(18px, 4vw, 48px);

        }



        .tasks-topbar {

          display: flex;

          justify-content: space-between;

          align-items: center;

          gap: 16px;

          margin-bottom: 26px;

        }



        .tasks-eyebrow {

          margin: 0 0 9px;

          color: #49b3ff;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.5px;

        }



        .tasks-topbar h1 {

          margin: 0;

          font-size: clamp(25px,3vw,34px);

          letter-spacing: -.7px;

        }



        .tasks-subtitle {

          margin: 9px 0 0;

          color: var(--tasks-muted);

          font-size: 12px;

        }



        .tasks-back-button {

          padding: 11px 15px;

          border: 1px solid var(--tasks-border);

          border-radius: 9px;

          background: transparent;

          color: #dbeafe;

          cursor: pointer;

          white-space: nowrap;

        }



        .tasks-back-button:hover { background: #152a45; }



        .tasks-intro {

          display: flex;

          align-items: center;

          gap: 17px;

          padding: 22px;

          border: 1px solid #21436b;

          border-radius: 14px;

          background: linear-gradient(110deg,#102441,#0d1728);

        }



        .tasks-intro-icon {

          display: grid;

          place-items: center;

          width: 52px;

          height: 52px;

          flex-shrink: 0;

          border-radius: 12px;

          background: #1d4ed833;

          color: #64bdff;

          font-size: 26px;

        }



        .tasks-intro h2 {

          margin: 0 0 8px;

          font-size: 17px;

        }



        .tasks-intro p, .tasks-section-heading p {

          margin: 0;

          color: var(--tasks-muted);

          font-size: 12px;

          line-height: 1.7;

        }



        .tasks-summary-grid {

          display: grid;

          grid-template-columns: repeat(3,minmax(0,1fr));

          gap: 14px;

          margin: 22px 0;

        }



        .tasks-summary-card {

          min-width: 0;

          padding: 19px;

          border: 1px solid var(--tasks-border);

          border-radius: 12px;

          background: var(--tasks-panel);

        }



        .tasks-summary-card span {

          display: block;

          color: #8398b4;

          font-size: 9px;

          font-weight: 800;

          letter-spacing: 1.2px;

        }



        .tasks-summary-card strong {

          display: block;

          margin: 12px 0 7px;

          font-size: 25px;

        }



        .tasks-summary-card small {

          color: var(--tasks-muted);

          font-size: 11px;

          line-height: 1.5;

        }



        .tasks-list-section {

          padding: clamp(19px,3vw,30px);

          border: 1px solid var(--tasks-border);

          border-radius: 14px;

          background: var(--tasks-panel);

        }



        .tasks-section-heading {

          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 15px;

          margin-bottom: 22px;

        }



        .tasks-section-heading h2 {

          margin: 0 0 8px;

          font-size: 18px;

        }



        .tasks-count {

          padding: 7px 10px;

          border-radius: 20px;

          background: #172e4a;

          color: #60b6ff;

          font-size: 11px;

          white-space: nowrap;

        }



        .tasks-message, .tasks-empty {

          padding: 28px;

          border: 1px solid var(--tasks-border);

          border-radius: 11px;

          background: #0a1424;

          color: var(--tasks-muted);

          font-size: 12px;

          line-height: 1.7;

        }



        .tasks-error {

          border-color: #7f3347;

          background: #351b25;

          color: #fecdd3;

        }



        .tasks-empty { text-align: center; }

        .tasks-empty h3 { color: var(--tasks-text); font-size: 16px; }

        .tasks-empty p { margin-bottom: 0; }



        .tasks-empty-icon {

          color: #60b6ff;

          font-size: 30px;

        }



        .tasks-list { display: grid; gap: 16px; }



        .tasks-card {

          padding: 22px;

          border: 1px solid var(--tasks-border);

          border-radius: 12px;

          background: linear-gradient(145deg,#101b2e,#0b1321);

        }



        .tasks-card-header {

          display: flex;

          align-items: flex-start;

          justify-content: space-between;

          gap: 12px;

          flex-wrap: wrap;

        }



        .tasks-card-label {

          color: #49b3ff;

          font-size: 9px;

          font-weight: 800;

          letter-spacing: 1.2px;

        }



        .tasks-card h3 {

          margin: 8px 0 0;

          font-size: 18px;

          overflow-wrap: anywhere;

        }



        .tasks-status {

          padding: 6px 10px;

          border-radius: 20px;

          background: #172e4a;

          color: #93c5fd;

          font-size: 10px;

          white-space: nowrap;

        }



        .tasks-status-completed {

          background: #12372f;

          color: #6ee7b7;

        }



        .tasks-status-in_progress {

          background: #3a2b12;

          color: #fcd34d;

        }



        .tasks-description {

          margin: 14px 0 0;

          color: var(--tasks-muted);

          font-size: 12px;

          line-height: 1.7;

        }



        .tasks-route {

          display: grid;

          gap: 0;

          margin: 22px 0;

          padding: 17px;

          border-radius: 10px;

          background: #091323;

        }



        .tasks-route-point {

          display: flex;

          align-items: flex-start;

          gap: 12px;

          padding: 5px 0;

        }



        .tasks-route-dot {

          width: 10px;

          height: 10px;

          flex-shrink: 0;

          margin-top: 3px;

          border: 2px solid;

          border-radius: 50%;

        }



        .pickup-dot { border-color: #60b6ff; background: #60b6ff33; }

        .destination-dot { border-color: #34d399; background: #34d39933; }



        .tasks-route-point small, .tasks-card-footer small {

          display: block;

          margin-bottom: 6px;

          color: #8398b4;

          font-size: 9px;

          font-weight: 800;

          letter-spacing: 1px;

        }



        .tasks-route-point strong {

          font-size: 12px;

          overflow-wrap: anywhere;

        }



        .tasks-route-line {

          height: 20px;

          margin: 0 0 0 4px;

          border-left: 1px dashed #385170;

        }



        .tasks-card-footer {

          display: grid;

          grid-template-columns: repeat(2,minmax(0,1fr));

          gap: 15px;

          padding-top: 17px;

          border-top: 1px solid var(--tasks-border);

        }



        .tasks-card-footer strong {

          font-size: 11px;

          line-height: 1.6;

          overflow-wrap: anywhere;

        }



        .tasks-footer {

          padding: 25px 0 8px;

          color: #657991;

          font-size: 10px;

          text-align: center;

        }



        .tasks-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 20px;
        }

        .tasks-action-button {
          padding: 12px 18px;
          border: 0;
          border-radius: 9px;
          color: white;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
        }

        .tasks-acknowledge { background: #2563eb; }
        .tasks-complete { background: #047857; }

        .tasks-action-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .tasks-completed-message {
          color: #6ee7b7;
          font-size: 12px;
          font-weight: 700;
        }

        @media (max-width: 900px) {

          .tasks-sidebar { width: 210px; }

          .tasks-summary-grid { grid-template-columns: 1fr; }

        }



        @media (max-width: 650px) {

          .tasks-app { display: block; }

          .tasks-sidebar {

            width: 100%;

            min-height: auto;

            padding: 14px;

            border-right: 0;

            border-bottom: 1px solid var(--tasks-border);

          }

          .tasks-brand { padding-bottom: 15px; }

          .tasks-nav-label, .tasks-sidebar-footer { display: none; }

          .tasks-nav {

            display: flex;

            overflow-x: auto;

            padding-bottom: 4px;

          }

          .tasks-nav a { flex-shrink: 0; padding: 10px; }

          .tasks-nav a span { white-space: nowrap; }

          .tasks-main { padding: 23px 15px; }

          .tasks-topbar { align-items: flex-start; flex-direction: column; }

          .tasks-back-button { padding: 9px; font-size: 11px; }

          .tasks-intro { align-items: flex-start; padding: 17px; }

          .tasks-card-footer { grid-template-columns: 1fr; }

        }



        @media (prefers-reduced-motion: reduce) {

          .tasks-nav a { transition: none; }

        }

      `}</style>

    </div>

  );

}
