import {

  useEffect,

  useRef,

  useState,

} from "react";



import "../App.css";

import Camera, {

  type DrowsinessResult,

  type EmotionResult,

} from "../components/Camera";







import {

  evaluateDriverSafety,

  acknowledgeDriverSafety,

  type DriverSafetyResult,

} from "../driverSafety";



import {

  speakDrowsinessWarning,

  speakCriticalDrowsinessWarning,

  speakRecoveryMessage,

  stopDriverVoice,

} from "../voiceAlert";



import {

  startWakeUpAudio,

  stopWakeUpAudio,

} from "../wakeUpAudio";



/* =========================================================

   DASHBOARD

   ========================================================= */



function Dashboard() {



  /* =======================================================

     LOGOUT

     ======================================================= */



  const handleLogout = () => {



    /*

     * Stop any active AI voice/audio before leaving.

     */



    stopDriverVoice();

    stopWakeUpAudio();



    if (

      alertDurationIntervalRef.current !==

      null

    ) {

      window.clearInterval(

        alertDurationIntervalRef.current

      );



      alertDurationIntervalRef.current =

        null;

    }



    /*

     * Clear only authentication/session data.

     *

     * Emergency configuration is intentionally preserved

     * so the driver does not have to configure the Fleet

     * Admin again after logging in.

     */



    localStorage.removeItem(

      "driveguard_user_id"

    );



    localStorage.removeItem(

      "driveguard_user_email"

    );



    localStorage.removeItem(

      "driveguard_user_name"

    );



    localStorage.removeItem(

      "driveguard_logged_in"

    );



    localStorage.removeItem(

      "driveguard_authentication_status"

    );



    /*

     * Return to the driver login page.

     */



    window.location.href = "/login";

  };





  /* =======================================================

     ADMIN DASHBOARD EMERGENCY ESCALATION

     ======================================================= */



  /*

   * Location is captured in the background when the

   * 15-second safety sequence starts.

   *

   * IMPORTANT:

   * The emergency request does NOT wait for GPS.

   */



  const emergencyLocationRef = useRef<{

    latitude: number | null;

    longitude: number | null;

  }>({

    latitude: null,

    longitude: null,

  });

  
const captureEmergencyLocation = (): Promise<{
  latitude: number | null;
  longitude: number | null;
}> => {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ latitude: null, longitude: null });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        emergencyLocationRef.current = location;
        console.log("DriveGuard GPS location captured:", location);
        resolve(location);
      },
      (error) => {
        console.warn("Could not capture GPS location:", error);
        resolve({ latitude: null, longitude: null });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};

  const triggerEmergencyEscalation =

    async () => {



      try {



        /*

         * Get authenticated driver ID.

         */



        const storedUserId =

          localStorage.getItem(

            "driveguard_user_id"

          );



        if (!storedUserId) {



          console.error(

            "DriveGuard: Driver user ID is missing."

          );



          return;

        }



        const userId =

          Number(storedUserId);



        if (

          !Number.isInteger(userId) ||

          userId <= 0

        ) {



          console.error(

            "DriveGuard: Invalid driver user ID.",

            storedUserId

          );



          return;

        }





        /*
         * Emergency dashboard alerts must not depend on a saved
         * trusted-person contact or the contact's SMS settings.
         * The backend routes dashboard alerts using the driver user ID.
         */
        let contact: {
          contact_id?: number;
          name?: string;
          phone?: string;
          enabled?: boolean;
          escalation_seconds?: number;
          alert_method?: string;
        } = {};

        const storedContact = localStorage.getItem(
          "driveguard_emergency_contact"
        );

        if (storedContact) {
          try {
            contact = JSON.parse(storedContact);
          } catch (error) {
            console.warn(
              "DriveGuard: Emergency contact settings are invalid; continuing with Admin Dashboard alert.",
              error
            );
          }
        }

        /*
         * Read driver's saved profile.
         */



        let profile: {

          fullName?: string;

          phone?: string;

          vehicle?: string;

          vehicleRegistration?: string;

        } = {};





        const storedProfile =

          localStorage.getItem(

            "driveguard_personal_profile"

          );





        if (storedProfile) {



          try {



            profile =

              JSON.parse(

                storedProfile

              );



          } catch (error) {



            console.warn(

              "DriveGuard: Driver profile could not be parsed.",

              error

            );



          }

        }





        /*

         * Use the latest location already captured.

         *

         * Never wait for GPS here.

         */



        const location = await captureEmergencyLocation();

       const driverName =

          profile.fullName ||

          localStorage.getItem(

            "driveguard_user_name"

          ) ||

          "DriveGuard Driver";





        /*

         * Emergency reason.

         */



        const reason =

          "12-second drowsiness safety sequence reached critical warning without driver recovery.";





        /*

         * SEND EMERGENCY TO ADMIN DASHBOARD

         *

         * No SMS.

         * No phone call.

         * No Exotel.

         */



        console.log(

          "DriveGuard: Sending emergency alert to Admin Dashboard.",

          {

            user_id: userId,

            driver_name: driverName,

            alert_method: "admin_dashboard",

            latitude:

              location.latitude,

            longitude:

              location.longitude,

          }

        );





        const response =

          await fetch(

            "http://127.0.0.1:8000/emergency/escalate",

            {

              method: "POST",



              headers: {

                "Content-Type":

                  "application/json",

              },



              body: JSON.stringify({



                user_id:

                  userId,



                contact_id:

                  typeof contact.contact_id ===

                  "number"

                    ? contact.contact_id

                    : null,



                contact_name:

                  contact.name ||

                  "Admin Dashboard",



                contact_phone:

                  contact.phone ||

                  "",



                driver_name:

                  driverName,



                reason:

                  reason,



                alert_method:

                  "admin_dashboard",



                latitude:

                  location.latitude,



                longitude:

                  location.longitude,



              }),

            }

          );





        const data =

          await response.json();





        if (!response.ok) {



          throw new Error(

            data?.detail ||

            "Emergency escalation failed."

          );



        }





        console.log(

          "DriveGuard: Emergency successfully sent to Admin Dashboard.",

          data

        );





        setEscalationTriggered(

          true

        );





      } catch (error) {



        console.error(

          "DriveGuard emergency escalation error:",

          error

        );



      }

    };





  /* =======================================================

     DETECTION STATE

     ======================================================= */



  const [

    drowsiness,

    setDrowsiness,

  ] =

    useState<DrowsinessResult>({

      drowsy: false,

      eye_status: "Waiting",

      face_detected: false,

      ear: 0,

      closed_frames: 0,

    });





  const [

    emotion,

    setEmotion,

  ] =

    useState<EmotionResult>({

      emotion: "Waiting",

      confidence: 0,

      face_detected: false,

    });





  /* =======================================================

     DRIVER SAFETY STATE

     ======================================================= */



  const [

    safety,

    setSafety,

  ] =

    useState<DriverSafetyResult>({

      state: "NORMAL",

      warningActive: false,

      critical: false,

      shouldSpeakWarning: false,

      shouldSpeakCritical: false,

      shouldSpeakRecovery: false,

      shouldEscalate: false,

      drowsinessDuration: 0,

    });





  const [

    escalationTriggered,

    setEscalationTriggered,

  ] = useState(false);



  const [

    alertDuration,

    setAlertDuration,

  ] = useState(0);



  const alertDurationIntervalRef =

    useRef<number | null>(null);





  /* =======================================================

     EMERGENCY ESCALATION GUARD

     ======================================================= */



  const emergencyEscalationTriggeredRef =

    useRef(false);





  /* =======================================================

     AUDIO TIMERS

     ======================================================= */



  /*

   * 2s

   * Wake-up music

   */



  const musicStartTimerRef =

    useRef<number | null>(

      null

    );





  /*

   * 12s

   * Critical voice

   */



  const criticalVoiceTimerRef =

    useRef<number | null>(

      null

    );





  /*

   * 15s

   * Admin Dashboard emergency alert

   */



  const emergencySequenceTimerRef =

    useRef<number | null>(

      null

    );





  /*

   * Prevent multiple audio sequences

   * from being scheduled at the same time.

   */



  const warningAudioSequenceRef =

    useRef(false);





  /* =======================================================

     CLEANUP

     ======================================================= */



  useEffect(() => {



    return () => {



      stopDriverVoice();

      stopWakeUpAudio();





      if (

        musicStartTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          musicStartTimerRef.current

        );



        musicStartTimerRef.current =

          null;

      }





      if (

        criticalVoiceTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          criticalVoiceTimerRef.current

        );



        criticalVoiceTimerRef.current =

          null;

      }





      if (

        emergencySequenceTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          emergencySequenceTimerRef.current

        );



        emergencySequenceTimerRef.current =

          null;

      }





      warningAudioSequenceRef.current =

        false;





      emergencyEscalationTriggeredRef.current =

        false;



    };



  }, []);





  /* =======================================================

     EMERGENCY ALERT DURATION

     ======================================================= */



  useEffect(() => {



    if (!escalationTriggered) {



      if (

        alertDurationIntervalRef.current !==

        null

      ) {



        window.clearInterval(

          alertDurationIntervalRef.current

        );



        alertDurationIntervalRef.current =

          null;

      }



      setAlertDuration(0);



      return;

    }





    const startedAt =

      Date.now();





    setAlertDuration(0);





    if (

      alertDurationIntervalRef.current !==

      null

    ) {



      window.clearInterval(

        alertDurationIntervalRef.current

      );

    }





    alertDurationIntervalRef.current =

      window.setInterval(() => {



        setAlertDuration(

          Math.floor(

            (Date.now() - startedAt) /

            1000

          )

        );



      }, 1000);





    return () => {



      if (

        alertDurationIntervalRef.current !==

        null

      ) {



        window.clearInterval(

          alertDurationIntervalRef.current

        );



        alertDurationIntervalRef.current =

          null;

      }



    };



  }, [escalationTriggered]);





  const formatAlertDuration =

    (seconds: number) => {



      const minutes =

        Math.floor(

          seconds / 60

        );



      const remainingSeconds =

        seconds % 60;





      return `${String(

        minutes

      ).padStart(2, "0")}:${String(

        remainingSeconds

      ).padStart(2, "0")}`;

    };





  /* =======================================================

     CLEAR ALL EMERGENCY SEQUENCE TIMERS

     ======================================================= */



  const clearEmergencySequenceTimers =

    () => {





      if (

        musicStartTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          musicStartTimerRef.current

        );



        musicStartTimerRef.current =

          null;

      }





      if (

        criticalVoiceTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          criticalVoiceTimerRef.current

        );



        criticalVoiceTimerRef.current =

          null;

      }





      if (

        emergencySequenceTimerRef.current !==

        null

      ) {



        window.clearTimeout(

          emergencySequenceTimerRef.current

        );



        emergencySequenceTimerRef.current =

          null;

      }



    };





  /* =======================================================

     AUTOMATIC WAKE-UP AUDIO



     0s  → First warning voice

     2s  → Wake-up music

     12s → Critical warning voice + Admin Dashboard emergency alert

     ======================================================= */



  const scheduleWakeUpAudio = () => {
    // Do not start a second sequence while one is already running.
    if (warningAudioSequenceRef.current) {
      console.log("DriveGuard: Wake-up sequence is already running.");
      return;
    }

    warningAudioSequenceRef.current = true;
    clearEmergencySequenceTimers();
    emergencyEscalationTriggeredRef.current = false;

    // Capture location in the background. The alert must not wait for GPS.
    captureEmergencyLocation();

    stopWakeUpAudio();
    stopDriverVoice();

    // 0 seconds: First warning voice.
    console.log("DriveGuard: First warning voice started at 0 seconds.");
    speakDrowsinessWarning();

    // 2 seconds: Wake-up music.
    musicStartTimerRef.current = window.setTimeout(() => {
      musicStartTimerRef.current = null;
      stopDriverVoice();
      console.log("DriveGuard: Wake-up song started at 2 seconds.");

      try {
        startWakeUpAudio();
      } catch (error) {
        console.error("DriveGuard: Unable to start wake-up audio.", error);
      }
    }, 2000);

    // 12 seconds: Critical warning AND emergency alert together.
    criticalVoiceTimerRef.current = window.setTimeout(() => {
      criticalVoiceTimerRef.current = null;
      stopWakeUpAudio();
      stopDriverVoice();

      console.log(
        "DriveGuard: Critical warning started at 12 seconds."
      );
      speakCriticalDrowsinessWarning();

      // Send the emergency alert at the same time as the critical warning.
      if (!emergencyEscalationTriggeredRef.current) {
        emergencyEscalationTriggeredRef.current = true;
        console.log(
          "DriveGuard: 12 seconds reached. Sending emergency alert to Admin Dashboard."
        );
        void triggerEmergencyEscalation();
      }
    }, 12000);

    console.log(
      "DriveGuard: Emergency sequence scheduled; critical warning and alert are set for 12 seconds."
    );
  };


  const cancelEmergencySequence = () => {



    clearEmergencySequenceTimers();



    stopWakeUpAudio();

    stopDriverVoice();





    warningAudioSequenceRef.current =

      false;





    /*

     * Allow a future drowsiness event to

     * trigger another emergency sequence.

     */



    emergencyEscalationTriggeredRef.current =

      false;





    console.log(

      "DriveGuard: Emergency audio sequence cancelled because driver recovered."

    );



  };





  /* =======================================================

     CAMERA / AI DETECTION

     ======================================================= */



  const handleDetection = (

    drowsinessResult:

      DrowsinessResult,



    emotionResult:

      EmotionResult

  ) => {



    setDrowsiness(

      drowsinessResult

    );



    setEmotion(

      emotionResult

    );





    const safetyResult =

      evaluateDriverSafety(

        drowsinessResult.drowsy

      );





    setSafety(

      safetyResult

    );





    /* =====================================================

       FIRST WARNING

       ===================================================== */



    if (

      safetyResult.shouldSpeakWarning

    ) {



      console.log(

        "DriveGuard: First drowsiness warning triggered."

      );





      /*

       * Entire sequence is controlled

       * from one function.

       */



      scheduleWakeUpAudio();



    }





    /* =====================================================

       DRIVER RECOVERY

       ===================================================== */



    if (

      safetyResult.shouldSpeakRecovery

    ) {



      console.log(

        "DriveGuard: Driver recovery detected."

      );





      /*

       * Stop warning audio only.

       *

       * IMPORTANT:

       * The Admin emergency remains ACTIVE until

       * the driver explicitly presses recovery.

       */



      cancelEmergencySequence();



      speakRecoveryMessage();



    }



  };





  /* =======================================================

     MANUAL EMERGENCY RECOVERY

     ======================================================= */



  const handleEmergencyRecovery =

    async () => {



      try {



        const storedUserId =

          localStorage.getItem(

            "driveguard_user_id"

          );





        if (!storedUserId) {



          console.warn(

            "DriveGuard: Driver user ID not found."

          );



          return;

        }





        const userId =

          Number(storedUserId);





        if (

          !Number.isInteger(userId) ||

          userId <= 0

        ) {



          console.warn(

            "DriveGuard: Invalid driver user ID.",

            storedUserId

          );



          return;

        }





        /*

         * Stop warning audio immediately.

         */



        cancelEmergencySequence();



        acknowledgeDriverSafety();





        /*

         * Resolve the active emergency in backend.

         */



        const response =

          await fetch(

            `http://127.0.0.1:8000/emergency/resolve/${userId}`,

            {

              method: "POST",



              headers: {

                Accept:

                  "application/json",

              },

            }

          );





        const data =

          await response.json();





        if (!response.ok) {



          throw new Error(

            data?.detail ||

            "Failed to resolve emergency alert."

          );



        }





        console.log(

          "DriveGuard: Driver manually confirmed recovery.",

          data

        );





        /*

         * Hide popup and stop timer only after

         * backend confirms the emergency is resolved.

         */



        setEscalationTriggered(

          false

        );



        setAlertDuration(0);



        speakRecoveryMessage();





      } catch (error) {



        console.error(

          "DriveGuard: Emergency recovery failed:",

          error

        );



      }



    };



      /* =======================================================

     MOOD EMOJI

     ======================================================= */



  const getMoodEmoji = () => {



    switch (

      emotion.emotion

    ) {



      case "Happy":

        return "😊";



      case "Sad":

        return "😢";



      case "Angry":

        return "😠";



      case "Surprised":

        return "😮";



      case "Fear":

        return "😨";



      case "Disgust":

        return "🤢";



      case "Neutral":

        return "😐";



      case "Unknown":

        return "?";



      default:

        return "…";

    }



  };





  /* =======================================================

     ALERTNESS

     ======================================================= */



  const getAlertness = () => {



    if (

      drowsiness.eye_status ===

      "Closed"

    ) {



      return 35;

    }





    if (

      drowsiness.drowsy

    ) {



      return 55;

    }





    if (

      drowsiness.face_detected

    ) {



      return 90;

    }





    return 70;



  };





  /* =======================================================

     ACKNOWLEDGE ALERT

     ======================================================= */



  const acknowledgeAlert = () => {



    /*

     * Stop audio sequence.

     */



    cancelEmergencySequence();





    /*

     * Reset emergency dashboard state.

     */



    setEscalationTriggered(

      false

    );





    /*

     * Tell safety engine the driver

     * has acknowledged the alert.

     */



    acknowledgeDriverSafety();





    /*

     * Recovery message.

     */



    speakRecoveryMessage();



  };





  /* =======================================================

     DRIVER DISPLAY NAME

     ======================================================= */

const getDriverDisplayName = (): string => {

  // First get the currently logged-in driver's ID

  const userId = localStorage.getItem("driveguard_user_id");



  // ---------------------------------------------------------

  // 1. Read the user-specific profile

  // ---------------------------------------------------------

  if (userId) {

    const userProfileKey =

      `driveguard_personal_profile\_${userId}`;



    const savedProfile =

      localStorage.getItem(userProfileKey);



    if (savedProfile) {

      try {

        const profile = JSON.parse(savedProfile);



        if (

          profile &&

          typeof profile.fullName === "string" &&

          profile.fullName.trim()

        ) {

          return profile.fullName.trim();

        }

      } catch (error) {

        console.warn(

          "DriveGuard: Unable to read driver profile.",

          error

        );

      }

    }

  }



  // ---------------------------------------------------------

  // 2. Fallback to saved user name

  // ---------------------------------------------------------

  const savedUserName =

    localStorage.getItem("driveguard_user_name");



  if (

    savedUserName &&

    savedUserName.trim()

  ) {

    return savedUserName.trim();

  }



  // ---------------------------------------------------------

  // 3. Final fallback

  // ---------------------------------------------------------

  return "Driver";

};



  const displayName =

    getDriverDisplayName();





  /* =======================================================

     RENDER

     ======================================================= */



  return (



    <div className="dashboard-page dg-redesign">
      <style>{`
        .dg-redesign { min-height:100vh; display:grid; grid-template-columns:238px minmax(0,1fr); background:#070d18; color:#eaf1ff; }
        .dg-redesign .dg-sidebar { position:sticky; top:0; height:100vh; padding:22px 14px; display:flex; flex-direction:column; gap:22px; background:#0b1423; border-right:1px solid #1e2b40; }
        .dg-redesign .dg-brand { display:flex; align-items:center; gap:12px; padding:0 8px 20px; border-bottom:1px solid #1e2b40; }
        .dg-redesign .dg-brand-icon { display:grid; place-items:center; width:44px; height:44px; border-radius:13px; background:linear-gradient(135deg,#2563eb,#06b6d4); font-size:23px; }
        .dg-redesign .dg-brand strong,.dg-redesign .dg-brand small { display:block; } .dg-redesign .dg-brand strong { font-size:16px; } .dg-redesign .dg-brand small { margin-top:4px; color:#8fa5c5; font-size:10px; }
        .dg-redesign .dg-nav { display:grid; gap:7px; } .dg-redesign .dg-nav a { display:flex; gap:11px; align-items:center; min-height:43px; padding:10px 12px; border-radius:10px; color:#a9bad5; text-decoration:none; font-size:13px; }
        .dg-redesign .dg-nav a:first-child { color:#fff; background:#15376a; border-left:3px solid #2685ff; } .dg-redesign .dg-profile-link { margin-top:auto; padding:12px; border:1px solid #23344c; border-radius:12px; color:#cbd8ee; font-size:12px; }
        .dg-redesign .dg-workspace { min-width:0; } .dg-redesign .dashboard-header { padding:18px 28px; } .dg-redesign .dashboard-main { width:min(1500px,100%); margin:0 auto; padding:0 28px 28px; }
        .dg-redesign .dashboard-hero,.dg-redesign .panel,.dg-redesign .camera-panel,.dg-redesign .metric-panel { background:linear-gradient(145deg,#101b2e,#0b1321); border:1px solid #22324a; border-radius:15px; }
        .dg-redesign .dashboard-hero { padding:22px; } .dg-redesign .safety-indicator { display:flex; align-items:center; gap:9px; padding:9px 12px; border:1px solid; border-radius:12px; }
        .dg-redesign .safety-indicator strong,.dg-redesign .safety-indicator small { display:block; } .dg-redesign .safety-indicator strong { font-size:12px; } .dg-redesign .safety-indicator small { margin-top:3px; font-size:10px; } .dg-redesign .safety-indicator-icon { font-size:22px; }
        .dg-redesign .safety-indicator-warning { color:#facc15; background:rgba(234,179,8,.12); border-color:rgba(250,204,21,.6); } .dg-redesign .safety-indicator-critical { color:#fca5a5; background:rgba(220,38,38,.16); border-color:rgba(248,113,113,.75); }
        .dg-redesign .license-panel { display:flex; flex-direction:column; gap:15px; padding:18px; } .dg-redesign .license-status { padding:5px 9px; border-radius:20px; color:#facc15; background:rgba(234,179,8,.12); font-size:10px; font-weight:800; }
        .dg-redesign .license-content { display:flex; align-items:flex-start; gap:12px; } .dg-redesign .license-icon { display:grid; place-items:center; flex-shrink:0; width:46px; height:46px; border-radius:12px; background:rgba(37,99,235,.2); font-size:24px; }
        .dg-redesign .license-details strong { font-size:13px; } .dg-redesign .license-details p { margin-top:6px; color:#91a4c0; font-size:11px; line-height:1.6; } .dg-redesign .license-button { min-height:42px; width:100%; padding:10px; border:0; border-radius:9px; background:linear-gradient(90deg,#2563eb,#0ea5e9); color:white; font-weight:750; cursor:pointer; }
        .dg-redesign .driver-alert-panel.warning { border-color:#eab308; } .dg-redesign .driver-alert-panel.critical,.dg-redesign .escalation-panel { border-color:#ef4444; }
        @media(max-width:1100px) { .dg-redesign { grid-template-columns:190px minmax(0,1fr); } .dg-redesign .dashboard-main { padding:0 18px 24px; } }
        @media(max-width:760px) { .dg-redesign { display:block; } .dg-redesign .dg-sidebar { position:static; height:auto; padding:12px; } .dg-redesign .dg-nav { grid-template-columns:repeat(2,minmax(0,1fr)); } .dg-redesign .dg-profile-link { display:none; } .dg-redesign .dashboard-header { padding:14px; } .dg-redesign .dashboard-main { padding:0 12px 18px; } .dg-redesign .header-actions { flex-wrap:wrap; } }
        @media(prefers-reduced-motion:reduce) { .dg-redesign * { animation:none !important; transition:none !important; } }
      `}</style>
      <aside className="dg-sidebar" aria-label="Driver navigation">
        <div className="dg-brand"><span className="dg-brand-icon">🚘</span><div><strong>DriveGuard AI</strong><small>DRIVER SAFETY PLATFORM</small></div></div>
        <nav className="dg-nav" aria-label="Driver navigation">
          <a href="/dashboard">▦ Dashboard</a>
          <a href="/profile">♙ My Profile</a>
          <a href="/safety-settings">⚙ Safety Settings</a>
          <a href="/tasks">▤ Task Assignment</a>
          <a href="/trip-history">◷ Trip History</a>
        </nav>
        <div className="dg-profile-link">Signed in as<br/><strong>{displayName}</strong></div>
      </aside>
      <div className="dg-workspace">



      {/* =================================================

          HEADER

          ================================================= */}



      <header className="dashboard-header">



        <div className="brand-area">



          <div className="brand-mark">

            🚗

          </div>



          <div>



            <h1>

              DriveGuard AI

            </h1>



            <span>

              Intelligent Driver Safety System

            </span>



          </div>



        </div>





        <div className="header-actions">



          <div className="system-status">



            <span className="status-dot" />



            <div>



              <strong>

                System Online

              </strong>



              <span>

                AI monitoring active

              </span>



            </div>



          </div>





          {!escalationTriggered && safety.warningActive && (
            <div className="safety-indicator safety-indicator-warning" role="status"><span className="safety-indicator-icon" aria-hidden="true">⚠️</span><span><strong>Warning</strong><small>Drowsiness detected</small></span></div>
          )}
          {escalationTriggered && (
            <div className="safety-indicator safety-indicator-critical" role="alert"><span className="safety-indicator-icon" aria-hidden="true">🚨</span><span><strong>Emergency alert sent</strong><small>Confirm recovery safely</small></span></div>
          )}

          <button

            type="button"

            className="logout-button"

            onClick={handleLogout}

          >

            Logout

          </button>



        </div>



      </header>





      <main className="dashboard-main">



        {/* =================================================

            DRIVER OVERVIEW

            ================================================= */}



        <section className="dashboard-hero">



          <div>



            <span className="eyebrow">

              DRIVER MONITORING

            </span>



            <h2>

              Welcome back, {displayName}

            </h2>



            <p>

              Your AI safety assistant is actively

              monitoring alertness, facial state,

              and driving readiness.

            </p>



          </div>





          <div className="hero-status">



            <span>

              CURRENT ALERTNESS

            </span>



            <strong>

              {getAlertness()}%

            </strong>



            <small>

              Real-time AI estimate

            </small>



          </div>



        </section>





        {/* =================================================

            LIVE MONITORING

            ================================================= */}



        <section className="monitoring-section">



          <div className="section-heading">



            <div>



              <span className="panel-label">

                LIVE MONITORING

              </span>



              <h2>

                Driver Camera

              </h2>



            </div>



            <span className="live-badge">

              ● LIVE

            </span>



          </div>





          <div className="camera-layout">



            <div className="camera-panel panel">



              <div className="camera-header">



                <div>



                  <strong>

                    Driver View

                  </strong>



                  <span>

                    AI face and eye tracking

                  </span>



                </div>



                <span>

                  30 FPS

                </span>



              </div>





              <div className="camera-wrapper">



                <Camera

                  onDetection={

                    handleDetection

                  }

                />



              </div>



            </div>





            <div className="camera-side">



              {/* =================================================

                  DROWSINESS

                  ================================================= */}



              <div className="panel metric-panel">



                <div className="metric-heading">



                  <div>



                    <span>

                      DROWSINESS

                    </span>



                    <strong>

                      {

                        drowsiness.drowsy

                          ? "Detected"

                          : "Normal"

                      }

                    </strong>



                  </div>



                  <div className="metric-icon">

                    ◉

                  </div>



                </div>





                <div className="metric-detail">



                  <span>

                    DURATION

                  </span>



                  <strong>

                    {

                      safety.drowsinessDuration.toFixed(

                        1

                      )

                    }s

                  </strong>



                </div>





                <small>

                  Continuous alertness analysis

                </small>



              </div>





              {/* =================================================

                  EYE STATUS

                  ================================================= */}



              <div className="panel metric-panel">



                <div className="metric-heading">



                  <div>



                    <span>

                      EYE STATUS

                    </span>



                    <strong>

                      {

                        drowsiness.eye_status

                      }

                    </strong>



                  </div>



                  <div className="metric-icon">

                    ◉

                  </div>



                </div>





                <div className="metric-detail">



                  <span>

                    EAR

                  </span>



                  <strong>

                    {

                      drowsiness.ear.toFixed(

                        3

                      )

                    }

                  </strong>



                </div>





                <small>

                  Eye aspect measurement

                </small>



              </div>





              {/* =================================================

                  FACE DETECTION

                  ================================================= */}



              <div className="panel metric-panel">



                <div className="metric-heading">



                  <div>



                    <span>

                      FACE DETECTION

                    </span>



                    <strong>

                      {

                        drowsiness.face_detected

                          ? "Detected"

                          : "Searching"

                      }

                    </strong>



                  </div>



                  <div className="metric-icon">

                    ◉

                  </div>



                </div>





                <div className="metric-detail">



                  <span>

                    STATUS

                  </span>



                  <strong>

                    {

                      drowsiness.face_detected

                        ? "ACTIVE"

                        : "WAITING"

                    }

                  </strong>



                </div>





                <small>

                  Driver identification active

                </small>



              </div>



            </div>



          </div>



        </section>





        {/* =================================================

            LOWER DASHBOARD

            ================================================= */}



        <section className="bottom-grid">



          {/* =================================================

              DRIVER MOOD

              ================================================= */}



          <div className="panel emotion-panel">



            <div className="panel-header">



              <div>



                <span className="panel-label">

                  DRIVER MOOD

                </span>



                <h3>

                  Emotional State

                </h3>



              </div>



              <span className="ai-badge">

                LIVE AI

              </span>



            </div>





            <div className="mood-display">



              <div className="mood-face">

                {getMoodEmoji()}

              </div>



              <div>



                <h4>

                  {emotion.emotion}

                </h4>



                <p>

                  AI confidence:{" "}

                  {

                    (

                      emotion.confidence *

                      100

                    ).toFixed(0)

                  }%

                </p>



              </div>



            </div>





            <div className="mood-bar">



              <div

                style={{

                  width:

                    `${emotion.confidence * 100}%`,

                }}

              />



            </div>





            <small className="panel-note">

              Facial emotion analysis

              is running with the current

              detection pipeline.

            </small>



          </div>





          {/* =================================================

              ADAPTIVE AUDIO

              ================================================= */}



          <div className="panel music-panel">



            <div className="panel-header">



              <div>



                <span className="panel-label">

                  ADAPTIVE AUDIO

                </span>



                <h3>

                  Driver Sound

                </h3>



              </div>



              <span className="audio-status">

                AUTOMATIC

              </span>



            </div>





            <div className="music-content">



              <div className="album-art">

                ♪

              </div>



              <div className="music-info">



                <strong>

                  Focus Mode

                </strong>



                <span>

                  Automatic wake-up audio

                </span>



              </div>





              <div

                className="music-control"

                aria-label="Automatic wake-up audio"

                title="Wake-up audio starts automatically after the first warning"

              >

                ♪

              </div>



            </div>





            <div className="volume-row">



              <span>

                Volume

              </span>



              <div className="volume-track">



                <div />



              </div>



              <span>

                100%

              </span>



            </div>



          </div>





          {/* =================================================

              RECENT EVENTS

              ================================================= */}



          <div className="panel events-panel">



            <div className="panel-header">



              <div>



                <span className="panel-label">

                  ACTIVITY

                </span>



                <h3>

                  Recent Events

                </h3>



              </div>



              <span className="event-count">

                LIVE

              </span>



            </div>





            <div className="events-list">



              <div className="event">



                <div className="event-marker success">

                  ✓

                </div>



                <div>



                  <strong>

                    Monitoring active

                  </strong>



                  <span>

                    Driver camera initialized

                  </span>



                </div>



                <time>

                  Now

                </time>



              </div>





              <div className="event">



                <div className="event-marker">

                  ◉

                </div>



                <div>



                  <strong>

                    Face tracking

                  </strong>



                  <span>

                    Facial landmarks being analyzed

                  </span>



                </div>



                <time>

                  Live

                </time>



              </div>





              <div className="event">



                <div className="event-marker">

                  ♪

                </div>



                <div>



                  <strong>

                    Audio system

                  </strong>



                  <span>

                    Automatic wake-up audio

                  </span>



                </div>



                <time>

                  Auto

                </time>



              </div>



            </div>



          </div>



        </section>






        {/* =================================================
            DRIVER SAFETY ALERT

            ================================================= */}



        {(

          safety.warningActive ||

          safety.critical

        ) && (



          <section

            className={`driver-alert-panel ${

              safety.critical

                ? "critical"

                : "warning"

            }`}

          >



            <div className="driver-alert-content">



              <span className="driver-alert-label">

                DRIVER SAFETY ALERT

              </span>



              <h2>

                {

                  safety.critical

                    ? "Please stop at a safe location"

                    : "You appear to be drowsy"

                }

              </h2>



              <p>

                {

                  safety.critical

                    ? "Your drowsiness has continued. Stop driving when it is safe to do so and take a break."

                    : "Please consider taking a break before continuing your journey."

                }

              </p>



            </div>





            <button

              type="button"

              className="awake-button"

              onClick={

                acknowledgeAlert

              }

            >



              <span>

                ✓

              </span>



              I'M AWAKE



            </button>



          </section>



        )}





        {/* =================================================

            ADMIN DASHBOARD EMERGENCY

            ================================================= */}



        {escalationTriggered && (



          <section

            className="escalation-panel"

          >



            <div className="escalation-icon">

              !

            </div>





            <div className="escalation-content">



              <span

                style={{

                  display: "block",

                  color: "#fb7185",

                  fontSize: "10px",

                  fontWeight: 800,

                  letterSpacing: "0.12em",

                  textTransform:

                    "uppercase",

                  marginBottom: "6px",

                }}

              >

                Emergency Alert Sent

              </span>





              <strong>

                Please confirm that you are awake

              </strong>





              <p>

                Your emergency alert has been

                sent to the Admin Dashboard.

                The alert will remain active

                until you confirm your recovery.

              </p>





              <div

                style={{

                  marginTop: "14px",

                  padding: "13px 15px",

                  borderRadius: "12px",

                  background:

                    "rgba(2, 6, 23, 0.35)",

                  border:

                    "1px solid rgba(148, 163, 184, 0.12)",

                }}

              >



                <div

                  style={{

                    color: "#64748b",

                    fontSize: "9px",

                    fontWeight: 800,

                    letterSpacing:

                      "0.08em",

                    textTransform:

                      "uppercase",

                  }}

                >

                  Driver

                </div>





                <div

                  style={{

                    marginTop: "5px",

                    color: "#f8fafc",

                    fontSize: "15px",

                    fontWeight: 750,

                  }}

                >

                  {displayName}

                </div>





                <div

                  style={{

                    marginTop: "12px",

                    display: "flex",

                    alignItems: "center",

                    justifyContent:

                      "space-between",

                    gap: "12px",

                  }}

                >



                  <span

                    style={{

                      color: "#64748b",

                      fontSize: "9px",

                      fontWeight: 800,

                      letterSpacing:

                        "0.08em",

                      textTransform:

                        "uppercase",

                    }}

                  >

                    Alert Duration

                  </span>





                  <strong

                    style={{

                      color: "#38bdf8",

                      fontSize: "20px",

                      fontVariantNumeric:

                        "tabular-nums",

                    }}

                  >

                    {

                      formatAlertDuration(

                        alertDuration

                      )

                    }

                  </strong>



                </div>



              </div>





              <p

                style={{

                  marginTop: "12px",

                  color: "#fcd34d",

                  fontSize: "11px",

                }}

              >

                The timer continues until

                you press the recovery button.

              </p>



            </div>





            <button

              type="button"

              className="escalation-dismiss"

              onClick={() => {

                void handleEmergencyRecovery();

              }}

            >

              ✓ I'M AWAKE — RECOVER

            </button>



          </section>



        )}



      </main>
      </div>
    </div>
  );



}





export default Dashboard;