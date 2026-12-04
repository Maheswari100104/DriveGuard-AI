import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";


type LicenceData = {

  licenceNumber: string;

  licenceType: string;

  issueDate: string;

  expiryDate: string;

  documentName: string;

};



const STORAGE_KEY = "driveguard_driver_licence";



const emptyLicence: LicenceData = {

  licenceNumber: "",

  licenceType: "",

  issueDate: "",

  expiryDate: "",

  documentName: "",

};



export default function License() {

  const navigate = useNavigate();



  const [licence, setLicence] =
    useState<LicenceData>(emptyLicence);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [verificationStatus, setVerificationStatus] = useState("not_submitted");
  const [expiryStatus, setExpiryStatus] = useState("unknown");
  const [rejectionReason, setRejectionReason] = useState("");
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [showApprovalSuccess, setShowApprovalSuccess] = useState(false);
  const [approvedDriverName] = useState(
    localStorage.getItem("driveguard_user_name") ||
    localStorage.getItem("driveguard_name") ||
    "Driver"
  );



  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setLicence({ ...emptyLicence, ...JSON.parse(saved) });
      }
    } catch {
      setMessage("Unable to load saved licence details.");
    }

    const userId = localStorage.getItem("driveguard_user_id");
    if (!userId) {
      setMessage("Please sign in again. Your driver ID was not found.");
      return;
    }

    fetch(`http://127.0.0.1:8000/license/status/${encodeURIComponent(userId)}`)
    
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.detail || "Could not load licence status.");
        }
        
        const currentStatus = String(data.verification_status || "not_submitted").toLowerCase();
        setVerificationStatus(currentStatus);
        if (currentStatus === "approved" || currentStatus === "verified") {
          localStorage.setItem("driveguard_license_submitted", "true");
          setShowApprovalSuccess(true);
        }
        setExpiryStatus(data.expiry_status || "unknown");
        setRejectionReason(data.rejection_reason || "");
        setLicence((previous) => ({
          ...previous,
          issueDate: data.license_valid_from || previous.issueDate,
          expiryDate: data.license_expiry_date || previous.expiryDate,
        }));
      })
      .catch((error) => {
        console.error("Licence status error:", error);
        setMessage(error instanceof Error ? error.message : "Could not load licence status.");
      });
  }, []);



  const updateField = (

    field: keyof LicenceData,

    value: string

  ) => {

    setLicence((previous) => ({

      ...previous,

      [field]: value,

    }));

  };



  const handleDocument = (

    event: React.ChangeEvent<HTMLInputElement>

  ) => {

    const file = event.target.files?.[0];

    if (!file) return;



    const allowedTypes = [

      "application/pdf",

      "image/jpeg",

      "image/png",

      "image/webp",

    ];



    if (!allowedTypes.includes(file.type)) {

      setMessage("Choose a PDF, JPG, PNG or WEBP document.");

      event.target.value = "";

      return;

    }



    if (file.size > 5 * 1024 * 1024) {

      setMessage("The document must be 5 MB or smaller.");

      event.target.value = "";

      return;

    }




setSelectedFile(file);
    updateField("documentName", file.name);

    setMessage("");

  };



  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      licence.expiryDate &&
      licence.issueDate &&
      licence.expiryDate < licence.issueDate
    ) {
      setMessage("Expiry date cannot be before issue date.");
      return;
    }

    if (
      licence.expiryDate &&
      licence.expiryDate < new Date().toISOString().slice(0, 10)
    ) {
      setMessage("This licence appears to be expired. Check the dates.");
      return;
    }

    const userId = localStorage.getItem("driveguard_user_id");
    if (!userId) {
      setMessage("Please sign in again. Your driver ID was not found.");
      return;
    }

    if (!selectedFile) {
      setMessage("Please choose your licence document before submitting.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      // Keep licence number/category as a local draft; the current API does not persist these fields.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(licence));

      const formData = new FormData();
      formData.append("file", selectedFile);
      if (licence.issueDate) {
        formData.append("license_valid_from", licence.issueDate);
      }
      if (licence.expiryDate) {
        formData.append("license_expiry_date", licence.expiryDate);
      }

      const response = await fetch(
        `http://127.0.0.1:8000/license/upload/${encodeURIComponent(userId)}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || data.message || "Licence upload failed.");
      }

      setVerificationStatus(data.status || "pending");
      setExpiryStatus(
        licence.expiryDate < new Date().toISOString().slice(0, 10)
          ? "expired"
          : "valid"
      );
      setRejectionReason("");
      setSelectedFile(null);
      setMessage(data.message || "Licence uploaded and submitted for admin review.");

      // Refresh authoritative status from the backend.
      const statusResponse = await fetch(
        `http://127.0.0.1:8000/license/status/${encodeURIComponent(userId)}`
      );
      if (statusResponse.ok) {
        const statusData = await statusResponse.json();
        const currentStatus = String(statusData.verification_status || "pending").toLowerCase();
        setVerificationStatus(currentStatus);
        if (currentStatus === "approved" || currentStatus === "verified") {
          localStorage.setItem("driveguard_license_submitted", "true");
          setShowApprovalSuccess(true);
        }
        setExpiryStatus(statusData.expiry_status || "unknown");
        setRejectionReason(statusData.rejection_reason || "");
      }
    } catch (error) {
      console.error("Licence upload error:", error);
      setMessage(error instanceof Error ? error.message : "Could not upload the licence.");
    } finally {
      setSaving(false);
    }
  };

  const clearDraft = () => {

    localStorage.removeItem(STORAGE_KEY);

    setLicence(emptyLicence);



    setMessage("Local draft cleared.");

  };



  const isComplete =

    Boolean(licence.licenceNumber.trim()) &&

    Boolean(licence.licenceType) &&

    Boolean(licence.issueDate) &&

    Boolean(licence.expiryDate) &&

    Boolean(licence.documentName);



  const isExpired =

    Boolean(licence.expiryDate) &&

    licence.expiryDate < new Date().toISOString().slice(0, 10);



  const status = isExpired

    ? "Expired"

    : isComplete

      ? "Ready for submission"

      : "Incomplete";

if (verificationStatus === "rejected") {
    return (
      <div className="licence-rejected-page">
        <div className="licence-rejected-card">
          <div className="licence-rejected-icon">!</div>

          <p className="licence-rejected-brand">DRIVEGUARD AI</p>

          <h1>WRONG LICENCE</h1>

          <h2>PLEASE CORRECT YOUR LICENCE</h2>

          <p className="licence-rejected-description">
            Your driving licence has been rejected by the administrator.
            Please check the rejection reason and upload the corrected
            licence document.
          </p>

          {rejectionReason && (
            <div className="licence-rejected-reason">
              <strong>Reason for rejection</strong>
              <p>{rejectionReason}</p>
            </div>
          )}

          <button
            type="button"
            className="licence-rejected-button"
            onClick={() => {
  setShowApprovalSuccess(false);
  setVerificationStatus("not_submitted");
  setMessage(
    "Please upload your corrected driving licence."
  );
}}
          >
            Correct & Re-upload Licence
          </button>
        </div>

        <style>{`
          .licence-rejected-page {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: #250707;
            color: #fff;
            font-family: Inter, system-ui, sans-serif;
          }

          .licence-rejected-card {
            width: 100%;
            max-width: 650px;
            padding: 44px 30px;
            text-align: center;
            background: #3b0b0b;
            border: 2px solid #ef4444;
            border-radius: 20px;
            box-shadow: 0 0 45px #ef444433;
          }

          .licence-rejected-icon {
            width: 76px;
            height: 76px;
            display: grid;
            place-items: center;
            margin: 0 auto 24px;
            border-radius: 50%;
            background: #7f1d1d;
            border: 2px solid #f87171;
            color: #fff;
            font-size: 48px;
            font-weight: 900;
          }

          .licence-rejected-brand {
            color: #fca5a5;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 2px;
          }

          .licence-rejected-card h1 {
            margin: 18px 0 10px;
            color: #f87171;
            font-size: clamp(30px, 6vw, 46px);
            font-weight: 900;
          }

          .licence-rejected-card h2 {
            margin: 0 0 22px;
            font-size: clamp(17px, 3vw, 23px);
          }

          .licence-rejected-description {
            max-width: 480px;
            margin: 0 auto 24px;
            color: #fecaca;
            font-size: 14px;
            line-height: 1.8;
          }

          .licence-rejected-reason {
            margin: 20px 0;
            padding: 16px;
            text-align: left;
            overflow-wrap: anywhere;
            background: #250707;
            border: 1px solid #991b1b;
            border-radius: 10px;
          }

          .licence-rejected-reason strong {
            color: #fca5a5;
          }

          .licence-rejected-reason p {
            margin-bottom: 0;
            color: #fff;
            line-height: 1.6;
          }

          .licence-rejected-button {
            width: 100%;
            max-width: 360px;
            padding: 15px 18px;
            border: 0;
            border-radius: 10px;
            background: #dc2626;
            color: white;
            font-size: 14px;
            font-weight: 800;
            cursor: pointer;
          }

          .licence-rejected-button:hover {
            background: #b91c1c;
          }
            .licence-page-wrapper {
  min-height: 100vh;
  padding: 32px;
  background: #070c17;
  color: #ffffff;
}

.licence-app {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  padding: 28px;
  background: #0b1220;
  border: 1px solid #263449;
  border-radius: 22px;
  box-sizing: border-box;
}

@media (max-width: 768px) {
  .licence-page-wrapper {
    padding: 12px;
  }

  .licence-app {
    padding: 16px;
    border-radius: 14px;
  }
}
        `}</style>
      </div>
    );
  }


  if (showApprovalSuccess) {
    
    return (
      
      <div className="licence-success-page">
        <div className="licence-success-card">
          <div className="licence-success-icon" aria-hidden="true">✓</div>
          <p className="licence-success-eyebrow">DRIVEGUARD AI</p>
          <h1>License Approved Successfully!</h1>
          <p className="licence-success-driver">Driver: <strong>{approvedDriverName}</strong></p>
          <p className="licence-success-description">
            Your driving licence has been approved successfully. You can now continue to your dashboard.
          </p>
          <button
            type="button"
            className="licence-success-button"
            onClick={() => navigate("/dashboard", { replace: true })}
          >
            Continue to Dashboard →
          </button>
        </div>
        <style>{`
          .licence-success-page { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; background:#070d18; color:#f1f5f9; font-family:Inter,system-ui,sans-serif; }
          .licence-success-card { width:100%; max-width:560px; padding:44px 30px; text-align:center; background:#0e1728; border:1px solid #233b50; border-radius:20px; box-shadow:0 24px 70px #0005; }
          .licence-success-icon { width:76px; height:76px; display:grid; place-items:center; margin:0 auto 24px; border-radius:50%; background:#064e3b; border:1px solid #10b981; color:#6ee7b7; font-size:42px; }
          .licence-success-eyebrow { color:#60b6ff; font-size:11px; font-weight:800; letter-spacing:2px; }
          .licence-success-card h1 { margin:16px 0; font-size:clamp(25px,5vw,34px); line-height:1.25; }
          .licence-success-driver { margin:20px 0; color:#cbd5e1; font-size:16px; }
          .licence-success-driver strong { color:#6ee7b7; }
          .licence-success-description { margin:0 auto 28px; max-width:400px; color:#94a3b8; font-size:14px; line-height:1.8; }
          .licence-success-button { width:100%; padding:15px 18px; border:0; border-radius:10px; background:linear-gradient(100deg,#2563eb,#0891b2); color:white; font-size:14px; font-weight:800; cursor:pointer; }
          .licence-success-button:hover { filter:brightness(1.12); }
          
        `}</style>
      </div>
    );
  }

  return (
     <div className="licence-page-wrapper">

    <div className="licence-app">

     


      <main className="licence-main">

        <header className="licence-topbar">

          <div>

            <p className="licence-eyebrow">DRIVER DOCUMENTS</p>

            <h1>Driving Licence</h1>

          </div>

          <button
  type="button"
  onClick={() => navigate("/dashboard")}
  className="licence-primary-button"
>
  Next →
</button>

        </header>



        <section className="licence-intro">

          <div className="licence-intro-icon">▣</div>

          <div>

            <h2>Your licence, securely organised</h2>
<p>
  Maintain your licence details, upload your document, and check
  its expiry and verification status.
</p>
          </div>

        </section>



        <div className="licence-summary-grid">

          <article className="licence-summary-card">

            <span>DOCUMENT STATUS</span>

            <strong className="licence-status-text">{status}</strong>

            <small>

              {isExpired

                ? "Renew your licence"

                : isComplete

                  ? "Details and document selected"

                  : "Complete all required fields"}

            </small>

          </article>



          <article className="licence-summary-card">

            <span>EXPIRY DATE</span>

            <strong>

              {licence.expiryDate || "Not provided"}

            </strong>

            <small>
  {expiryStatus === "expired"
    ? "Licence expired — renewal needed"
    : expiryStatus === "expiring_soon"
      ? "Licence expires within 30 days"
      : expiryStatus === "valid"
        ? "Licence is within its validity period"
        : "Check the expiry date on your licence"}
</small>

          </article>



          <article className="licence-summary-card">

            <span>VERIFICATION</span>

<strong className="licence-pending">
  {verificationStatus.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())}
</strong>
<small>
  {rejectionReason ||
    (verificationStatus === "pending"
      ? "Submitted and waiting for admin review"
      : verificationStatus === "verified"
        ? "Your licence has been verified"
        : verificationStatus === "rejected"
          ? "Please review the rejection reason"
          : "Submit your licence document for review")}
</small>

          </article>

        </div>



        <form className="licence-form-card" onSubmit={handleSave}>

          <div className="licence-section-heading">

            <div>

              <h2>Licence information</h2>

              <p>Enter the details exactly as shown on your licence.</p>

            </div>

            <span className="licence-required">* Required</span>

          </div>



          <div className="licence-form-grid">

            <label className="licence-field">

              Licence number *

              <input

                required

                value={licence.licenceNumber}

                onChange={(e) =>

                  updateField("licenceNumber", e.target.value)

                }

                placeholder="Enter licence number"

                autoComplete="off"

                maxLength={40}

              />

            </label>



            <label className="licence-field">

              Licence category *

              <select

                required

                value={licence.licenceType}

                onChange={(e) =>

                  updateField("licenceType", e.target.value)

                }

              >

                <option value="">Select category</option>

                <option value="MCWG">Motorcycle with gear</option>

                <option value="MCWOG">Motorcycle without gear</option>

                <option value="LMV">Light motor vehicle</option>

                <option value="Transport">Transport vehicle</option>

                <option value="Other">Other / multiple categories</option>

              </select>

            </label>



            <label className="licence-field">

              Issue date *

              <input

                required

                type="date"

                value={licence.issueDate}

                onChange={(e) =>

                  updateField("issueDate", e.target.value)

                }

                max={new Date().toISOString().slice(0, 10)}

              />

            </label>



            <label className="licence-field">

              Expiry date *

              <input

                required

                type="date"

                value={licence.expiryDate}

                onChange={(e) =>

                  updateField("expiryDate", e.target.value)

                }

                min={licence.issueDate || undefined}

              />

            </label>

          </div>



          <div className="licence-upload-area">

            <div className="licence-upload-icon">↑</div>

            <div className="licence-upload-copy">

              <strong>Upload your licence document *</strong>

              <p>PDF, JPG, PNG or WEBP · Maximum 5 MB</p>

              {licence.documentName && (

                <p className="licence-file-name">

                  Selected: {licence.documentName}

                </p>

              )}

            </div>

            <label className="licence-upload-button">

              Choose file

              <input

                type="file"

                accept=".pdf,.jpg,.jpeg,.png,.webp"

                onChange={handleDocument}

              />

            </label>

          </div>



<p className="licence-demo-note">
  <strong>Note:</strong> Your document and licence dates are submitted
  to the DriveGuard backend. Licence number and category remain in
  this browser draft until backend fields are added.
</p>



          {message && (

            <div className="licence-message" role="status">

              {message}

            </div>

          )}



          <div className="licence-form-actions">

            <button

              type="button"

              className="licence-secondary-button"

              onClick={clearDraft}

            >

              Clear draft

            </button>

  <button
  type="submit"
  className="licence-primary-button"
  disabled={saving}
>
  {saving ? "Uploading..." : "Upload & submit for review →"}
</button>

          </div>

        </form>



        <section className="licence-help-card">

          <span className="licence-help-icon">i</span>

          <div>

            <strong>Keep your licence up to date</strong>

<p>
  Your document is sent for admin review. Check the verification
  status above after submission.
</p>

          </div>

        </section>



        <footer className="licence-footer">

          DriveGuard AI · Driver safety and document management

        </footer>

      </main>



      <style>{`

        .licence-app {

          --licence-bg: #070d18;

          --licence-panel: #0e1728;

          --licence-panel-light: #111d31;

          --licence-border: #23324a;

          --licence-text: #f1f5f9;

          --licence-muted: #8fa2bc;

          --licence-blue: #2996ff;

          min-height: 100vh;

          display: flex;

          background: var(--licence-bg);

          color: var(--licence-text);

          font-family: Inter, system-ui, sans-serif;

        }



        .licence-app * { box-sizing: border-box; }

        .licence-app button,

        .licence-app input,

        .licence-app select { font: inherit; }



        .licence-sidebar {

          width: 250px;

          flex-shrink: 0;

          min-height: 100vh;

          padding: 26px 16px;

          display: flex;

          flex-direction: column;

          background: #0b1424;

          border-right: 1px solid var(--licence-border);

        }



        .licence-brand {

          display: flex;

          align-items: center;

          gap: 12px;

          padding: 2px 8px 30px;

          color: var(--licence-text);

          text-decoration: none;

        }



        .licence-brand-icon {

          width: 43px;

          height: 43px;

          display: grid;

          place-items: center;

          border-radius: 12px;

          background: linear-gradient(135deg,#2563eb,#0ea5e9);

          font-weight: 900;

        }



        .licence-brand strong,

        .licence-brand small,

        .licence-sidebar-footer strong,

        .licence-sidebar-footer small {

          display: block;

        }



        .licence-brand strong { font-size: 14px; }

        .licence-brand small {

          color: var(--licence-muted);

          margin-top: 4px;

          font-size: 9px;

          letter-spacing: 1.3px;

        }



        .licence-nav-label {

          margin: 4px 10px 12px;

          color: #71849f;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.3px;

        }



        .licence-nav { display: grid; gap: 6px; }



        .licence-nav a {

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



        .licence-nav a:hover,

        .licence-nav a.active {

          background: #152a45;

          color: #60b6ff;

        }



        .licence-nav a.active {

          box-shadow: inset 3px 0 #2996ff;

        }



        .licence-nav a:first-child { margin-top: 2px; }



        .licence-sidebar-footer {

          display: flex;

          align-items: center;

          gap: 10px;

          margin-top: auto;

          padding: 16px 8px 0;

          border-top: 1px solid var(--licence-border);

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

        .licence-safe-dot {

          width: 9px;

          height: 9px;

          border-radius: 50%;

          background: #34d399;

          box-shadow: 0 0 10px #34d39955;

        }



        .licence-sidebar-footer strong { font-size: 11px; }

        .licence-sidebar-footer small {

          margin-top: 4px;

          font-size: 10px;

          color: var(--licence-muted);

        }



        .licence-main {

          width: min(1200px, 100%);

          min-width: 0;

          margin: 0 auto;

          padding: 32px clamp(18px, 4vw, 48px);

        }



        .licence-topbar {

          display: flex;

          justify-content: space-between;

          align-items: center;

          gap: 16px;

          margin-bottom: 26px;

        }



        .licence-eyebrow {

          margin: 0 0 9px;

          color: #49b3ff;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: 1.5px;

        }



        .licence-topbar h1 {

          margin: 0;

          font-size: clamp(25px,3vw,34px);

          letter-spacing: -.7px;

        }



        .licence-back-button,

        .licence-secondary-button {

          padding: 11px 15px;

          border: 1px solid var(--licence-border);

          border-radius: 9px;

          background: transparent;

          color: #dbeafe;

          cursor: pointer;

        }



        .licence-intro {

          display: flex;

          align-items: center;

          gap: 17px;

          padding: 22px;

          border: 1px solid #21436b;

          border-radius: 14px;

          background: linear-gradient(110deg,#102441,#0d1728);

        }



        .licence-intro-icon {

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



        .licence-intro h2 {

          margin: 0 0 8px;

          font-size: 17px;

        }



        .licence-intro p,

        .licence-section-heading p {

          margin: 0;

          color: var(--licence-muted);

          font-size: 12px;

          line-height: 1.7;

        }



        .licence-summary-grid {

          display: grid;

          grid-template-columns: repeat(3,minmax(0,1fr));

          gap: 14px;

          margin: 22px 0;

        }



        .licence-summary-card {

          min-width: 0;

          padding: 19px;

          border: 1px solid var(--licence-border);

          border-radius: 12px;

          background: var(--licence-panel);

        }



        .licence-summary-card span {

          display: block;

          color: #8398b4;

          font-size: 9px;

          font-weight: 800;

          letter-spacing: 1.2px;

        }



        .licence-summary-card strong {

          display: block;

          overflow-wrap: anywhere;

          margin: 12px 0 7px;

          font-size: 17px;

        }



        .licence-summary-card small {

          color: var(--licence-muted);

          font-size: 11px;

          line-height: 1.5;

        }



        .licence-status-text { color: #fbbf24; }

        .licence-pending { color: #60b6ff; }



        .licence-form-card {

          padding: clamp(19px,3vw,30px);

          border: 1px solid var(--licence-border);

          border-radius: 14px;

          background: var(--licence-panel);

        }



        .licence-section-heading {

          display: flex;

          justify-content: space-between;

          gap: 15px;

          margin-bottom: 25px;

        }



        .licence-section-heading h2 {

          margin: 0 0 8px;

          font-size: 18px;

        }



        .licence-required {

          align-self: flex-start;

          color: #8fa2bc;

          font-size: 10px;

          white-space: nowrap;

        }



        .licence-form-grid {

          display: grid;

          grid-template-columns: repeat(2,minmax(0,1fr));

          gap: 21px;

        }



        .licence-field {

          display: grid;

          gap: 9px;

          color: #dbe6f5;

          font-size: 12px;

          font-weight: 700;

        }



        .licence-field input,

        .licence-field select {

          width: 100%;

          min-height: 46px;

          padding: 12px;

          border: 1px solid #2a3b55;

          border-radius: 8px;

          outline: none;

          background: #091323;

          color: #f1f5f9;

          font-size: 13px;

        }



        .licence-field input:focus,

        .licence-field select:focus {

          border-color: #2996ff;

          box-shadow: 0 0 0 3px #2996ff20;

        }



        .licence-field input::placeholder { color: #60738e; }



        .licence-upload-area {

          display: flex;

          align-items: center;

          gap: 15px;

          margin-top: 27px;

          padding: 20px;

          border: 1px dashed #385170;

          border-radius: 11px;

          background: #0a1424;

        }



        .licence-upload-icon {

          display: grid;

          place-items: center;

          flex-shrink: 0;

          width: 45px;

          height: 45px;

          border-radius: 10px;

          background: #172e4a;

          color: #60b6ff;

          font-size: 25px;

        }



        .licence-upload-copy { flex: 1; min-width: 0; }

        .licence-upload-copy strong { font-size: 12px; }

        .licence-upload-copy p {

          margin: 6px 0 0;

          color: var(--licence-muted);

          font-size: 11px;

          overflow-wrap: anywhere;

        }



        .licence-file-name { color: #6ee7b7 !important; }



        .licence-upload-button {

          position: relative;

          display: inline-flex;

          align-items: center;

          justify-content: center;

          min-height: 40px;

          padding: 10px 13px;

          border: 1px solid #345577;

          border-radius: 8px;

          color: #c6e5ff;

          font-size: 11px;

          font-weight: 700;

          white-space: nowrap;

          cursor: pointer;

        }



        .licence-upload-button input {

          position: absolute;

          width: 1px;

          height: 1px;

          overflow: hidden;

          clip-path: inset(50%);

        }



        .licence-upload-button:focus-within {

          outline: 2px solid #60b6ff;

          outline-offset: 3px;

        }



        .licence-demo-note {

          margin: 19px 0 0;

          padding: 12px 14px;

          border-radius: 8px;

          background: #172337;

          color: #a7b6cc;

          font-size: 11px;

          line-height: 1.7;

        }



        .licence-demo-note strong { color: #fbbf24; }



        .licence-message {

          margin-top: 17px;

          padding: 12px 14px;

          border: 1px solid #315a7d;

          border-radius: 8px;

          background: #10243b;

          color: #c4e6ff;

          font-size: 12px;

          line-height: 1.6;

          overflow-wrap: anywhere;

        }



        .licence-form-actions {

          display: flex;

          justify-content: flex-end;

          flex-wrap: wrap;

          gap: 12px;

          margin-top: 25px;

          padding-top: 22px;

          border-top: 1px solid var(--licence-border);

        }



        .licence-primary-button {

          min-height: 44px;

          padding: 12px 19px;

          border: 0;

          border-radius: 9px;

          background: linear-gradient(100deg,#2563eb,#0891b2);

          color: white;

          font-size: 12px;

          font-weight: 800;

          cursor: pointer;

        }



        .licence-primary-button:hover { filter: brightness(1.12); }



        .licence-help-card {

          display: flex;

          align-items: flex-start;

          gap: 13px;

          margin-top: 20px;

          padding: 18px;

          border: 1px solid var(--licence-border);

          border-radius: 11px;

          background: #0d1727;

        }



        .licence-help-icon {

          display: grid;

          place-items: center;

          width: 26px;

          height: 26px;

          flex-shrink: 0;

          border: 1px solid #315a7d;

          border-radius: 50%;

          color: #60b6ff;

          font-weight: 800;

        }



        .licence-help-card strong { font-size: 12px; }

        .licence-help-card p {

          margin: 6px 0 0;

          color: var(--licence-muted);

          font-size: 11px;

          line-height: 1.7;

        }



        .licence-footer {

          padding: 25px 0 8px;

          color: #657991;

          font-size: 10px;

          text-align: center;

        }



        @media (max-width: 900px) {

          .licence-sidebar { width: 210px; }

          .licence-summary-grid { grid-template-columns: 1fr; }

        }



        @media (max-width: 650px) {

          .licence-app { display: block; }

          .licence-sidebar {

            width: 100%;

            min-height: auto;

            padding: 14px;

            border-right: 0;

            border-bottom: 1px solid var(--licence-border);

          }



          .licence-brand { padding-bottom: 15px; }

          .licence-nav-label,

          .licence-sidebar-footer { display: none; }

          .licence-nav {

            display: flex;

            overflow-x: auto;

            padding-bottom: 4px;

          }



          .licence-nav a {

            flex-shrink: 0;

            padding: 10px;

          }



          .licence-nav a span { white-space: nowrap; }

          .licence-main { padding: 23px 15px; }

          .licence-form-grid { grid-template-columns: 1fr; }

          .licence-upload-area { flex-wrap: wrap; }

          .licence-upload-button { margin-left: 60px; }

          .licence-intro { align-items: flex-start; padding: 17px; }

          .licence-topbar { align-items: flex-start; }

          .licence-back-button { padding: 9px; font-size: 11px; }

        }



        @media (prefers-reduced-motion: reduce) {

          .licence-nav a { transition: none; }

        }

      `}</style>

    </div>
    </div>

  );

}
