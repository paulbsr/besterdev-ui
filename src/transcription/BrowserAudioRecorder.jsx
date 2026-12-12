import React, { useEffect, useRef, useState } from "react";
import { FaMicrophone, FaPause, FaPlay, FaStop } from "react-icons/fa";

function BrowserAudioRecorder({ disabled, maxFileSize, onActiveChange, onStart, onRecording, children }) {
    const [phase, setPhase] = useState("idle");
    const [error, setError] = useState("");
    const [size, setSize] = useState(0);
    const [duration, setDuration] = useState(0);
    const recorderRef = useRef(null);
    const streamRef = useRef(null);
    const mountedRef = useRef(false);
    const pendingRef = useRef(false);
    const elapsedRef = useRef(0);
    const startedRef = useRef(0);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            const recorder = recorderRef.current;
            if (recorder && recorder.state !== "inactive") {
                recorder.ondataavailable = null;
                recorder.onstop = null;
                recorder.onerror = null;
                recorder.stop();
            }
            streamRef.current?.getTracks().forEach(track => track.stop());
        };
    }, []);

    useEffect(() => {
        if (phase !== "recording") return undefined;
        const timer = setInterval(() => {
            setDuration(elapsedRef.current + Date.now() - startedRef.current);
        }, 250);
        return () => clearInterval(timer);
    }, [phase]);

    useEffect(() => {
        if (phase !== "recording" && phase !== "paused" && phase !== "stopping") return undefined;
        const warnBeforeUnload = (event) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warnBeforeUnload);
        return () => window.removeEventListener("beforeunload", warnBeforeUnload);
    }, [phase]);

    const startRecording = async () => {
        if (pendingRef.current) return;
        setError("");

        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
            setError("Recording requires a supported browser and HTTPS (or localhost).");
            return;
        }

        const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
            .find(type => MediaRecorder.isTypeSupported(type));
        if (!mimeType) {
            setError("This browser does not support a compatible recording format.");
            return;
        }

        pendingRef.current = true;
        setPhase("requesting");
        onActiveChange(true);
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!mountedRef.current) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }

            streamRef.current = stream;
            const recorder = new MediaRecorder(stream, { mimeType });
            recorderRef.current = recorder;
            const chunks = [];
            let totalSize = 0;
            let recordingError = "";

            recorder.ondataavailable = event => {
                if (!event.data.size) return;
                totalSize += event.data.size;
                if (mountedRef.current) setSize(totalSize);
                if (totalSize > maxFileSize) {
                    recordingError = "Recording exceeded the 25 MB limit and was discarded. Please record a shorter conversation.";
                    if (recorder.state !== "inactive") recorder.stop();
                    return;
                }
                chunks.push(event.data);
            };
            recorder.onerror = event => {
                recordingError = `Recording failed: ${event.error?.message || "Unknown recorder error."}`;
                if (recorder.state !== "inactive") recorder.stop();
            };
            recorder.onstop = () => {
                stream.getTracks().forEach(track => track.stop());
                streamRef.current = null;
                recorderRef.current = null;
                if (!mountedRef.current) return;
                setPhase("idle");
                onActiveChange(false);
                if (recordingError) {
                    setError(recordingError);
                    return;
                }
                if (!totalSize) {
                    setError("The recording was empty. Please try again.");
                    return;
                }
                const actualType = recorder.mimeType || mimeType;
                const extension = actualType.startsWith("audio/mp4") ? "mp4" : "webm";
                onRecording(
                    new File(chunks, `recording.${extension}`, { type: actualType }),
                    Math.round(elapsedRef.current / 1000)
                );
            };

            recorder.start(1000);
            elapsedRef.current = 0;
            startedRef.current = Date.now();
            setDuration(0);
            setSize(0);
            onStart();
            setPhase("recording");
        } catch (recordingError) {
            stream?.getTracks().forEach(track => track.stop());
            streamRef.current = null;
            recorderRef.current = null;
            if (mountedRef.current) {
                setPhase("idle");
                onActiveChange(false);
                setError(`Could not start recording: ${recordingError.message || "Microphone access failed."}`);
            }
        } finally {
            pendingRef.current = false;
        }
    };

    const pauseOrResume = () => {
        const recorder = recorderRef.current;
        try {
            if (recorder.state === "recording") {
                recorder.pause();
                elapsedRef.current += Date.now() - startedRef.current;
                setDuration(elapsedRef.current);
                setPhase("paused");
            } else if (recorder.state === "paused") {
                recorder.resume();
                startedRef.current = Date.now();
                setPhase("recording");
            }
        } catch (pauseError) {
            setError(`Could not change recording state: ${pauseError.message}`);
        }
    };

    const stopRecording = () => {
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") {
            if (recorder.state === "recording") {
                elapsedRef.current += Date.now() - startedRef.current;
                setDuration(elapsedRef.current);
            }
            setPhase("stopping");
            recorder.stop();
        }
    };

    const seconds = Math.floor(duration / 1000);
    const active = phase === "recording" || phase === "paused";

    return (
        <div className="audio-intelligence-recorder">
            {/* <h3>Make an Audio Recording</h3> */}
            <div className="audio-intelligence-recorder-controls" role="group" aria-label="Recording and file selection">
                <button type="button" className="audio-intelligence-submit" onClick={startRecording} disabled={disabled || phase !== "idle"}>
                    <FaMicrophone className="audio-intelligence-button-icon" aria-hidden="true" />
                    {phase === "requesting" ? "Waiting for microphone..." : "Record"}
                </button>
                <button type="button" className="audio-intelligence-submit" onClick={pauseOrResume} disabled={!active}>
                    {phase === "paused"
                        ? <FaPlay className="audio-intelligence-button-icon" aria-hidden="true" />
                        : <FaPause className="audio-intelligence-button-icon" aria-hidden="true" />}
                    {phase === "paused" ? "Resume" : "Pause"}
                </button>
                <button type="button" className="audio-intelligence-submit" onClick={stopRecording} disabled={!active}>
                    <FaStop className="audio-intelligence-button-icon" aria-hidden="true" />
                    Stop
                </button>
                {children}
            </div>
            <div aria-live="polite">
                {active && (
                    <span className={`audio-intelligence-recording-indicator audio-intelligence-recording-indicator--${phase}`}>
                        <span className="audio-intelligence-recording-indicator-dot" aria-hidden="true" />
                        {phase === "recording" ? "Recording in progress" : "Recording paused"}
                    </span>
                )}
            </div>
            <p>Duration: {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")} · Size: {(size / 1024 / 1024).toFixed(2)} MB</p>
            {error && <p className="audio-intelligence-recorder-error" role="alert">{error}</p>}
        </div>
    );
}

export default BrowserAudioRecorder;
