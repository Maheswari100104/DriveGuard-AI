const WAKE_UP_DURATION = 30000;

let wakeUpAudio: HTMLAudioElement | null = null;
let stopTimer: number | null = null;


/* =========================================================
   GET AUDIO
   ========================================================= */

function getWakeUpAudio(): HTMLAudioElement {

  if (wakeUpAudio === null) {

    wakeUpAudio =
      new Audio("/wake-up.mp3");

    wakeUpAudio.preload = "auto";
    wakeUpAudio.loop = true;
    wakeUpAudio.volume = 1.0;


    wakeUpAudio.addEventListener(
      "loadeddata",
      () => {

        console.log(
          "DriveGuard wake-up audio loaded."
        );

      }
    );


    wakeUpAudio.addEventListener(
      "canplaythrough",
      () => {

        console.log(
          "DriveGuard wake-up audio ready."
        );

      }
    );


    wakeUpAudio.addEventListener(
      "play",
      () => {

        console.log(
          "DriveGuard wake-up audio PLAYING."
        );

      }
    );


    wakeUpAudio.addEventListener(
      "pause",
      () => {

        console.log(
          "DriveGuard wake-up audio PAUSED."
        );

      }
    );


    wakeUpAudio.addEventListener(
      "error",
      () => {

        console.error(
          "DriveGuard wake-up audio error:",
          wakeUpAudio?.error
        );

      }
    );

  }


  return wakeUpAudio;
}


/* =========================================================
   START WAKE-UP AUDIO
   ========================================================= */

export function startWakeUpAudio(): boolean {

  console.log(
    "DriveGuard attempting automatic wake-up audio..."
  );


  /*
   * Clear any previous playback/timer.
   */
  stopWakeUpAudio();


  const audio =
    getWakeUpAudio();


  audio.loop = true;
  audio.volume = 1.0;
  audio.currentTime = 0;


  const playPromise =
    audio.play();


  playPromise
    .then(() => {

      console.log(
        "DriveGuard wake-up audio started automatically."
      );

      console.log(
        "Wake-up audio will play for 30 seconds."
      );

    })
    .catch((error) => {

      console.error(
        "DriveGuard automatic wake-up audio was blocked:",
        error
      );

      console.warn(
        "Browser autoplay policy prevented audible playback."
      );

    });


  /*
   * Automatically stop the music after
   * 30 seconds.
   */
  stopTimer =
    window.setTimeout(() => {

      console.log(
        "DriveGuard 30-second wake-up audio period completed."
      );

      stopWakeUpAudio();

    }, WAKE_UP_DURATION);


  return true;
}


/* =========================================================
   STOP WAKE-UP AUDIO
   ========================================================= */

export function stopWakeUpAudio(): void {

  if (
    stopTimer !== null
  ) {

    window.clearTimeout(
      stopTimer
    );

    stopTimer = null;
  }


  if (
    wakeUpAudio !== null
  ) {

    wakeUpAudio.pause();

    wakeUpAudio.currentTime = 0;
  }

}


/* =========================================================
   CHECK PLAYING STATE
   ========================================================= */

export function isWakeUpAudioPlaying(): boolean {

  return (
    wakeUpAudio !== null &&
    !wakeUpAudio.paused &&
    !wakeUpAudio.ended
  );

}