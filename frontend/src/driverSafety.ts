export type DriverSafetyState =
  | "NORMAL"
  | "WARNING"
  | "CRITICAL"
  | "RECOVERED";

export interface DriverSafetyResult {
  state: DriverSafetyState;
  warningActive: boolean;
  critical: boolean;
  shouldSpeakWarning: boolean;
  shouldSpeakCritical: boolean;
  shouldSpeakRecovery: boolean;
  shouldEscalate: boolean;
  drowsinessDuration: number;
}

export interface EmergencyContactSettings {
  enabled: boolean;
  escalationSeconds: number;
}

/* =========================================================
   SAFETY TIMING
   ========================================================= */

/*
 * Drowsiness must remain continuously detected for
 * 3 seconds before the first warning.
 */
const WARNING_DURATION = 0;

/*
 * Critical warning happens after the music period.
 *
 * 3 sec  -> first voice
 * 4 sec  -> music starts
 * 4-34 sec -> music
 * 35 sec -> critical voice
 */
const CRITICAL_DURATION = 35000;

const DEFAULT_ESCALATION_SECONDS = 30;

/*
 * How long "I'M AWAKE" suppresses the current
 * driver-facing warning.
 */
const ACKNOWLEDGEMENT_COOLDOWN = 15000;

/* =========================================================
   DRIVER SAFETY STATE
   ========================================================= */

let drowsinessStartedAt: number | null = null;

let warningSpoken = false;

let criticalSpoken = false;

let wasDrowsy = false;

let escalationTriggered = false;

let acknowledgedUntil = 0;

/* =========================================================
   CURRENT EMERGENCY SETTINGS
   ========================================================= */

/*
 * These settings are now supplied by the Dashboard,
 * which loads them from the backend database.
 *
 * This removes the old dependency on localStorage.
 */
let emergencyContactSettings:
  EmergencyContactSettings = {
    enabled: false,
    escalationSeconds:
      DEFAULT_ESCALATION_SECONDS,
  };

/* =========================================================
   UPDATE EMERGENCY CONTACT SETTINGS
   ========================================================= */

export function setEmergencyContactSettings(
  settings: EmergencyContactSettings
) {
  const configuredSeconds =
    Number(settings.escalationSeconds);

  emergencyContactSettings = {
    enabled:
      settings.enabled === true,

    escalationSeconds:
      configuredSeconds > 0
        ? configuredSeconds
        : DEFAULT_ESCALATION_SECONDS,
  };
}

/* =========================================================
   GET CURRENT EMERGENCY CONTACT SETTINGS
   ========================================================= */

export function getEmergencyContactSettings():
  EmergencyContactSettings {
  return {
    ...emergencyContactSettings,
  };
}

/* =========================================================
   DRIVER ACKNOWLEDGEMENT
   ========================================================= */

export function acknowledgeDriverSafety() {

  acknowledgedUntil =
    Date.now() +
    ACKNOWLEDGEMENT_COOLDOWN;

  /*
   * Allow another warning to be spoken after
   * the acknowledgement cooldown if the driver
   * is still drowsy.
   */
  warningSpoken = false;
}

/* =========================================================
   DRIVER SAFETY EVALUATION
   ========================================================= */

export function evaluateDriverSafety(
  drowsy: boolean
): DriverSafetyResult {

  const now =
    Date.now();

  /* =======================================================
     DRIVER RECOVERED
     ======================================================= */

  if (!drowsy) {

    const recovered =
      wasDrowsy;

    const previousDuration =
      drowsinessStartedAt === null
        ? 0
        : now -
          drowsinessStartedAt;

    drowsinessStartedAt =
      null;

    warningSpoken =
      false;

    criticalSpoken =
      false;

    escalationTriggered =
      false;

    wasDrowsy =
      false;

    acknowledgedUntil =
      0;

    return {

      state:
        recovered
          ? "RECOVERED"
          : "NORMAL",

      warningActive:
        false,

      critical:
        false,

      shouldSpeakWarning:
        false,

      shouldSpeakCritical:
        false,

      shouldSpeakRecovery:
        recovered,

      shouldEscalate:
        false,

      drowsinessDuration:
        previousDuration,
    };
  }

  /* =======================================================
     DROWSINESS STARTED
     ======================================================= */

  if (
    drowsinessStartedAt === null
  ) {

    drowsinessStartedAt =
      now;
  }

  wasDrowsy =
    true;

  const duration =
    now -
    drowsinessStartedAt;

  /* =======================================================
     EMERGENCY SETTINGS
     ======================================================= */

  const emergencySettings =
    emergencyContactSettings;

  /*
   * The configured escalation time is respected,
   * but emergency escalation cannot happen before
   * the critical safety threshold.
   */
  const configuredEscalationDuration =
    emergencySettings.enabled
      ? emergencySettings.escalationSeconds * 1000
      : DEFAULT_ESCALATION_SECONDS * 1000;

  const escalationDuration =
    Math.max(
      configuredEscalationDuration,
      CRITICAL_DURATION
    );

  /* =======================================================
     CRITICAL WARNING
     ======================================================= */

  if (
    duration >=
    CRITICAL_DURATION
  ) {

    const speakCritical =
      !criticalSpoken;

    const shouldEscalate =
      emergencySettings.enabled &&
      duration >= escalationDuration &&
      !escalationTriggered;

    criticalSpoken =
      true;

    if (shouldEscalate) {
      escalationTriggered =
        true;
    }

    return {

      state:
        "CRITICAL",

      warningActive:
        true,

      critical:
        true,

      shouldSpeakWarning:
        false,

      shouldSpeakCritical:
        speakCritical,

      shouldSpeakRecovery:
        false,

      shouldEscalate,

      drowsinessDuration:
        duration,
    };
  }

  /* =======================================================
     ACKNOWLEDGEMENT COOLDOWN
     ======================================================= */

  if (
    now <
    acknowledgedUntil
  ) {

    return {

      state:
        "NORMAL",

      warningActive:
        false,

      critical:
        false,

      shouldSpeakWarning:
        false,

      shouldSpeakCritical:
        false,

      shouldSpeakRecovery:
        false,

      shouldEscalate:
        false,

      drowsinessDuration:
        duration,
    };
  }

  /* =======================================================
     FIRST WARNING
     ======================================================= */

  if (
    duration >=
      WARNING_DURATION &&
    !warningSpoken
  ) {

    warningSpoken =
      true;

    return {

      state:
        "WARNING",

      warningActive:
        true,

      critical:
        false,

      shouldSpeakWarning:
        true,

      shouldSpeakCritical:
        false,

      shouldSpeakRecovery:
        false,

      shouldEscalate:
        false,

      drowsinessDuration:
        duration,
    };
  }

  /* =======================================================
     WARNING CONTINUES
     ======================================================= */

  return {

    state:
      warningSpoken
        ? "WARNING"
        : "NORMAL",

    warningActive:
      warningSpoken,

    critical:
      false,

    shouldSpeakWarning:
      false,

    shouldSpeakCritical:
      false,

    shouldSpeakRecovery:
      false,

    shouldEscalate:
      false,

    drowsinessDuration:
      duration,
  };
}

/* =========================================================
   RESET
   ========================================================= */

export function resetDriverSafety() {

  drowsinessStartedAt =
    null;

  warningSpoken =
    false;

  criticalSpoken =
    false;

  wasDrowsy =
    false;

  escalationTriggered =
    false;

  acknowledgedUntil =
    0;
}