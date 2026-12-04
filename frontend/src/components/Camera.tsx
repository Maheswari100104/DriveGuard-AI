import {
  useEffect,
  useRef,
  useState,
} from "react";


// =====================================================
// Types
// =====================================================

export interface DrowsinessResult {
  drowsy: boolean;
  eye_status: string;
  face_detected: boolean;
  ear: number;
  closed_frames: number;
}

export interface EmotionProbabilities {
  Angry?: number;
  Disgust?: number;
  Fear?: number;
  Happy?: number;
  Neutral?: number;
  Sad?: number;
  Surprised?: number;
}

export interface EmotionResult {
  emotion: string;
  confidence: number;
  face_detected: boolean;
  probabilities?: EmotionProbabilities;
}

interface CameraProps {
  userId?: number;

  onDetection?: (
    drowsiness: DrowsinessResult,
    emotion: EmotionResult
  ) => void;
}


// =====================================================
// Camera Component
// =====================================================

export default function Camera({
  userId,
  onDetection,
}: CameraProps) {

  const videoRef =
    useRef<HTMLVideoElement | null>(null);

  const streamRef =
    useRef<MediaStream | null>(null);

  const canvasRef =
    useRef<HTMLCanvasElement | null>(null);

  const intervalRef =
    useRef<number | null>(null);

  const sendingFrameRef =
    useRef(false);

  const onDetectionRef =
    useRef(onDetection);

  const [cameraStatus, setCameraStatus] =
    useState<
      "starting" | "ready" | "error"
    >("starting");

  const [errorMessage, setErrorMessage] =
    useState("");


  // ===================================================
  // Keep latest callback
  // ===================================================

  useEffect(() => {

    onDetectionRef.current =
      onDetection;

  }, [onDetection]);


  // ===================================================
  // Start camera
  // ===================================================

  useEffect(() => {

    let cancelled = false;

    async function startCamera() {

      try {

        console.log(
          "Starting DriveGuard camera..."
        );


        if (
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {

          throw new Error(
            "Camera access is not supported by this browser."
          );

        }


        const stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              width: {
                ideal: 1280,
              },
              height: {
                ideal: 720,
              },
              facingMode: "user",
            },
            audio: false,
          });


        if (cancelled) {

          stream
            .getTracks()
            .forEach(track =>
              track.stop()
            );

          return;

        }


        streamRef.current =
          stream;


        const video =
          videoRef.current;


        if (video === null) {

          stream
            .getTracks()
            .forEach(track =>
              track.stop()
            );

          return;

        }


        video.srcObject =
          stream;

        video.muted =
          true;

        video.playsInline =
          true;

        video.autoplay =
          true;


        // =============================================
        // Wait for video metadata
        // =============================================

        await new Promise<void>(
          resolve => {

            if (
              video.readyState >= 2
            ) {

              resolve();

              return;

            }


            const handleLoadedMetadata =
              () => {

                video.removeEventListener(
                  "loadedmetadata",
                  handleLoadedMetadata
                );

                resolve();

              };


            video.addEventListener(
              "loadedmetadata",
              handleLoadedMetadata
            );

          }
        );


        if (cancelled) {
          return;
        }


        // =============================================
        // Start playback
        // =============================================

        await video.play();


        if (cancelled) {
          return;
        }


        console.log(
          "Camera started successfully."
        );


        setCameraStatus(
          "ready"
        );

        setErrorMessage("");


      } catch (error) {

        if (cancelled) {
          return;
        }


        console.error(
          "Camera error:",
          error
        );


        setCameraStatus(
          "error"
        );


        if (
          error instanceof DOMException
        ) {

          if (
            error.name ===
            "NotAllowedError"
          ) {

            setErrorMessage(
              "Camera permission was denied. Please allow camera access in your browser."
            );

          } else if (
            error.name ===
            "NotFoundError"
          ) {

            setErrorMessage(
              "No camera was found."
            );

          } else if (
            error.name ===
            "NotReadableError"
          ) {

            setErrorMessage(
              "The camera is already being used by another application."
            );

          } else if (
            error.name ===
            "AbortError"
          ) {

            setErrorMessage(
              "Camera startup was interrupted. Please refresh the page."
            );

          } else {

            setErrorMessage(
              error.message ||
              "Unable to start the camera."
            );

          }

        } else if (
          error instanceof Error
        ) {

          setErrorMessage(
            error.message
          );

        } else {

          setErrorMessage(
            "Unable to access the camera."
          );

        }

      }

    }


    startCamera();


    // =================================================
    // Cleanup
    // =================================================

    return () => {

      cancelled = true;


      if (
        intervalRef.current !== null
      ) {

        window.clearInterval(
          intervalRef.current
        );

        intervalRef.current =
          null;

      }


      const video =
        videoRef.current;


      if (video) {

        video.pause();

        video.srcObject =
          null;

      }


      if (streamRef.current) {

        streamRef.current
          .getTracks()
          .forEach(track =>
            track.stop()
          );

        streamRef.current =
          null;

      }

    };

  }, []);


  // =====================================================
  // Send camera frame to backend
  // =====================================================

  useEffect(() => {

    if (
      cameraStatus !== "ready"
    ) {

      return;

    }


    const currentVideo =
      videoRef.current;

    const currentCanvas =
      canvasRef.current;


    if (
      currentVideo === null ||
      currentCanvas === null
    ) {

      console.error(
        "Camera video or canvas element is unavailable."
      );

      return;

    }


    const videoElement:
      HTMLVideoElement =
      currentVideo;

    const canvasElement:
      HTMLCanvasElement =
      currentCanvas;


    // ===================================================
    // Send one frame
    // ===================================================

    async function sendFrame() {

      if (
        sendingFrameRef.current
      ) {

        return;

      }


      if (
        videoElement.readyState <
        HTMLMediaElement.HAVE_CURRENT_DATA
      ) {

        return;

      }


      if (
        videoElement.videoWidth === 0 ||
        videoElement.videoHeight === 0
      ) {

        return;

      }


      sendingFrameRef.current =
        true;


      try {

        // =============================================
        // Canvas dimensions
        // =============================================

        canvasElement.width =
          videoElement.videoWidth;

        canvasElement.height =
          videoElement.videoHeight;


        // =============================================
        // Canvas context
        // =============================================

        const context =
          canvasElement.getContext("2d");


        if (context === null) {

          return;

        }


        // =============================================
        // Capture video frame
        // =============================================

        context.drawImage(
          videoElement,
          0,
          0,
          canvasElement.width,
          canvasElement.height
        );


        // =============================================
        // Convert frame to JPEG
        // =============================================

        const blob =
          await new Promise<Blob | null>(
            resolve => {

              canvasElement.toBlob(
                resolve,
                "image/jpeg",
                0.75
              );

            }
          );


        if (blob === null) {

          return;

        }


        // =============================================
        // Prepare upload
        // =============================================

        const formData =
          new FormData();


        formData.append(
          "file",
          blob,
          "frame.jpg"
        );


        // =============================================
        // Add driver ID
        // =============================================

        if (
          userId !== undefined &&
          Number.isFinite(userId)
        ) {

          formData.append(
            "user_id",
            String(userId)
          );

        }


        // =============================================
        // Send to FastAPI
        // =============================================

        const response =
          await fetch(
            "http://127.0.0.1:8000/camera/frame",
            {
              method: "POST",
              body: formData,
            }
          );


        if (!response.ok) {

          throw new Error(
            `Backend returned HTTP ${response.status}`
          );

        }


        const data =
          await response.json();


        // =============================================
        // Process response
        // =============================================

        if (
          data.success
        ) {

          console.log(
            "Detection:",
            data.drowsiness
          );


          console.log(
            "Emotion:",
            data.emotion
          );


          onDetectionRef.current?.(
            data.drowsiness,
            data.emotion
          );

        }


      } catch (error) {

        console.error(
          "Frame processing error:",
          error
        );

      } finally {

        sendingFrameRef.current =
          false;

      }

    }


    // ===================================================
    // Process first frame immediately
    // ===================================================

    void sendFrame();


    // ===================================================
    // Process every 500ms
    // ===================================================

    intervalRef.current =
      window.setInterval(
        () => {
          void sendFrame();
        },
        500
      );


    // ===================================================
    // Cleanup interval
    // ===================================================

    return () => {

      if (
        intervalRef.current !== null
      ) {

        window.clearInterval(
          intervalRef.current
        );

        intervalRef.current =
          null;

      }

    };

  }, [cameraStatus, userId]);


  // =====================================================
  // Retry camera
  // =====================================================

  function retryCamera() {

    window.location.reload();

  }


  // =====================================================
  // Render
  // =====================================================

  return (

    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "420px",
        background: "#05070a",
        borderRadius: "16px",
        overflow: "hidden",
      }}
    >

      {/* =================================================
          Camera video
      ================================================= */}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display:
            cameraStatus === "error"
              ? "none"
              : "block",
          transform:
            "scaleX(-1)",
        }}
      />


      {/* =================================================
          Hidden canvas
      ================================================= */}

      <canvas
        ref={canvasRef}
        style={{
          display: "none",
        }}
      />


      {/* =================================================
          Starting state
      ================================================= */}

      {cameraStatus ===
        "starting" && (

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: "12px",
            color: "white",
            background:
              "rgba(5, 7, 10, 0.95)",
          }}
        >

          <div
            style={{
              fontSize: "36px",
            }}
          >
            📷
          </div>


          <div
            style={{
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            Starting camera...
          </div>


          <div
            style={{
              fontSize: "13px",
              opacity: 0.7,
            }}
          >
            Please allow camera access
          </div>

        </div>

      )}


      {/* =================================================
          Error state
      ================================================= */}

      {cameraStatus ===
        "error" && (

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: "14px",
            padding: "30px",
            textAlign: "center",
            color: "white",
            background:
              "#05070a",
          }}
        >

          <div
            style={{
              fontSize: "48px",
            }}
          >
            📷
          </div>


          <div
            style={{
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Camera unavailable
          </div>


          <div
            style={{
              maxWidth: "420px",
              fontSize: "14px",
              lineHeight: 1.5,
              opacity: 0.75,
            }}
          >
            {errorMessage}
          </div>


          <button
            onClick={retryCamera}
            style={{
              marginTop: "8px",
              padding:
                "10px 20px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Retry Camera
          </button>

        </div>

      )}


      {/* =================================================
          Camera status
      ================================================= */}

      {cameraStatus ===
        "ready" && (

        <div
          style={{
            position: "absolute",
            top: "14px",
            left: "14px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding:
              "7px 11px",
            borderRadius: "20px",
            background:
              "rgba(0, 0, 0, 0.55)",
            color: "white",
            fontSize: "12px",
            fontWeight: 600,
          }}
        >

          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background:
                "#22c55e",
            }}
          />

          CAMERA ACTIVE

        </div>

      )}

    </div>

  );
}