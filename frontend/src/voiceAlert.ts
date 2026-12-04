let lastSpokenMessage = "";
let lastSpokenTime = 0;

const DEFAULT_COOLDOWN = 8000;


// =====================================================
// Get driver's name
// =====================================================

function getDriverName(): string {
  try {
    // Get the currently logged-in driver's ID
    const userId =
      localStorage.getItem("driveguard_user_id");

    // -------------------------------------------------------
    // Read this driver's own profile
    // -------------------------------------------------------
    if (userId) {
      const userProfileKey =
        `driveguard_personal_profile_${userId}`;

      const storedProfile =
        localStorage.getItem(userProfileKey);

      if (storedProfile) {
        const profile =
          JSON.parse(storedProfile);

        const name =
          profile.fullName ||
          profile.name ||
          "";

        if (
          typeof name === "string" &&
          name.trim().length > 0
        ) {
          return name.trim();
        }
      }
    }

    // -------------------------------------------------------
    // Fallback
    // -------------------------------------------------------
    const savedUserName =
      localStorage.getItem(
        "driveguard_user_name"
      );

    if (
      savedUserName &&
      savedUserName.trim()
    ) {
      return savedUserName.trim();
    }

  } catch (error) {
    console.warn(
      "DriveGuard: Unable to read driver name.",
      error
    );
  }

  return "Driver";
}
// =====================================================
// Get English voice
// =====================================================

function getEnglishVoice(): SpeechSynthesisVoice | null {
  const voices =
    window.speechSynthesis.getVoices();

  return (
    voices.find(
      (voice) =>
        voice.lang
          .toLowerCase()
          .startsWith("en-us")
    ) ||
    voices.find(
      (voice) =>
        voice.lang
          .toLowerCase()
          .startsWith("en-gb")
    ) ||
    voices.find(
      (voice) =>
        voice.lang
          .toLowerCase()
          .startsWith("en")
    ) ||
    null
  );
}


// =====================================================
// Speak driver message
// =====================================================

export function speakDriverMessage(
  message: string,
  cooldown = DEFAULT_COOLDOWN
) {
  if (
    !("speechSynthesis" in window)
  ) {
    console.error(
      "Browser speech synthesis is not supported."
    );

    return;
  }

  const now = Date.now();

  if (
    message === lastSpokenMessage &&
    now - lastSpokenTime < cooldown
  ) {
    return;
  }

  lastSpokenMessage = message;
  lastSpokenTime = now;

  // Stop any previous speech.
  window.speechSynthesis.cancel();

  const utterance =
    new SpeechSynthesisUtterance(
      message
    );

  const voice =
    getEnglishVoice();

  if (voice) {
    utterance.voice = voice;
  }

  utterance.lang = "en-US";

  // Keep your existing voice settings.
  utterance.rate = 0.85;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  utterance.onstart = () => {
    console.log(
      "DriveGuard voice STARTED:",
      message
    );
  };

  utterance.onend = () => {
    console.log(
      "DriveGuard voice FINISHED."
    );
  };

  utterance.onerror = (event) => {
    console.error(
      "DriveGuard speech error:",
      event.error
    );
  };

  window.speechSynthesis.speak(
    utterance
  );
}


// =====================================================
// FIRST DROWSINESS WARNING
// =====================================================

export function speakDrowsinessWarning() {
  const driverName =
    getDriverName();

  speakDriverMessage(
    `Warning ${driverName}. You appear to be drowsy. Please stay alert and keep your eyes on the road.`,
    10000
  );
}


// =====================================================
// CRITICAL DROWSINESS WARNING
// =====================================================

export function speakCriticalDrowsinessWarning() {
  const driverName =
    getDriverName();

  speakDriverMessage(
    `${driverName}, you have remained drowsy for an extended period. Please stop the vehicle at a safe location and take a break.`,
    15000
  );
}


// =====================================================
// RECOVERY MESSAGE
// =====================================================

export function speakRecoveryMessage() {
  const driverName =
    getDriverName();

  speakDriverMessage(
    `Good job ${driverName}. Your alertness has improved. Please continue driving safely.`,
    10000
  );
}


// =====================================================
// FACE MISSING MESSAGE
// =====================================================

export function speakFaceMissingMessage() {
  speakDriverMessage(
    "Please position yourself correctly in front of the camera.",
    15000
  );
}


// =====================================================
// STOP DRIVER VOICE
// =====================================================

export function stopDriverVoice() {
  if (
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.cancel();
  }
}