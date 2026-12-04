import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type DriverTask = {
  id: number;
  user_id: number;
  assigned_by: number;
  title: string;
  description?: string | null;
  pickup_location?: string | null;
  destination?: string | null;
  scheduled_at?: string | null;
  status: string;
  created_at?: string | null;
};

const API_BASE_URL = "http://127.0.0.1:8000";

function formatDate(value?: string | null) {
  if (!value) return "Date not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function TripHistory() {
  const [tasks, setTasks] = useState<DriverTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const userId = localStorage.getItem("driveguard_user_id");
    if (!userId) {
      setError("Your driver session was not found. Please sign in again.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadTasks = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/tasks/driver/${encodeURIComponent(userId)}`,
          { headers: { Accept: "application/json" } }
        );
        const data = await response.json().catch(() => []);
        if (!response.ok) {
          throw new Error(typeof data?.detail === "string" ? data.detail : "Unable to load trip history.");
        }
        if (!cancelled) setTasks(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not connect to the DriveGuard server.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadTasks();
    return () => { cancelled = true; };
  }, []);

  const completedTrips = tasks
    .filter((task) => task.status.toLowerCase().replaceAll("_", " ").trim() === "completed")
    .sort((a, b) => new Date(b.scheduled_at || b.created_at || 0).getTime() - new Date(a.scheduled_at || a.created_at || 0).getTime());

  return (
    <div className="trip-history-page">
      <style>{`
        .trip-history-page{min-height:100vh;background:#070d18;color:#edf4ff;padding:28px;font-family:Inter,system-ui,sans-serif}
        .trip-history-page *{box-sizing:border-box}
        .trip-history-wrap{max-width:1100px;margin:0 auto}
        .trip-history-top{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:24px}
        .trip-history-top h1{margin:0;font-size:30px}
        .trip-history-top p{color:#91a4c0;font-size:13px}
        .trip-history-link{color:#93c5fd;text-decoration:none;font-size:13px;font-weight:750}
        .trip-history-summary{padding:20px;background:#0d1728;border:1px solid #26364e;border-radius:14px;margin-bottom:18px}
        .trip-history-summary span{color:#91a4c0;font-size:12px}
        .trip-history-summary strong{display:block;font-size:30px;margin-top:8px}
        .trip-history-card{padding:19px;margin-bottom:12px;border:1px solid #26364e;border-radius:14px;background:#0d1728}
        .trip-history-card-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
        .trip-history-card h2{font-size:16px;margin:0 0 8px}
        .trip-history-card p{font-size:12px;line-height:1.6;color:#a4b5ce;margin:5px 0}
        .trip-history-done{background:#123d32;color:#86efac;padding:5px 9px;border-radius:20px;font-size:10px;font-weight:800;white-space:nowrap}
        .trip-history-empty,.trip-history-error{padding:18px;background:#0d1728;border:1px solid #26364e;border-radius:12px;color:#a4b5ce;font-size:13px;line-height:1.6}
        .trip-history-error{color:#fca5a5}
        @media(max-width:600px){.trip-history-page{padding:16px}.trip-history-top{align-items:flex-start;flex-direction:column}.trip-history-card-head{flex-direction:column}}
      `}</style>
      <main className="trip-history-wrap">
        <header className="trip-history-top">
          <div>
            <h1>Trip History</h1>
            <p>Completed tasks and trip details assigned to your driver account.</p>
          </div>
          <nav>
            <Link className="trip-history-link" to="/tasks">Task Assignment</Link>
            {" · "}
            <Link className="trip-history-link" to="/dashboard">Dashboard</Link>
          </nav>
        </header>

        <section className="trip-history-summary">
          <span>Completed trips</span>
          <strong>{loading ? "…" : completedTrips.length}</strong>
        </section>

        {loading ? <div className="trip-history-empty">Loading trip history…</div> :
          error ? <div className="trip-history-error">{error}</div> :
          completedTrips.length === 0 ? <div className="trip-history-empty">No completed trips yet. When you complete an assigned task in Task Assignment, it will appear here.</div> :
          completedTrips.map((task) => (
            <article className="trip-history-card" key={task.id}>
              <div className="trip-history-card-head">
                <div>
                  <h2>{task.title || `Task #${task.id}`}</h2>
                  {task.description && <p>{task.description}</p>}
                </div>
                <span className="trip-history-done">✓ COMPLETED</span>
              </div>
              <p><strong>Pickup:</strong> {task.pickup_location || "Not recorded"}</p>
              <p><strong>Destination:</strong> {task.destination || "Not recorded"}</p>
              <p><strong>Scheduled:</strong> {formatDate(task.scheduled_at)}</p>
              <p><strong>Assigned by:</strong> Admin #{task.assigned_by}</p>
              <p><strong>Task ID:</strong> #{task.id}</p>
            </article>
          ))
        }
      </main>
    </div>
  );
}
