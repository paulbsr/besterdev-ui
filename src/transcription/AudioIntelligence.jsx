import React, { useState } from "react";
import OAuth2APIClient from "../oauth2/OAuth2APIClient.jsx";
import BannerWhite from "../banners/BannerWhite";
import BannerLight from "../banners/BannerLight";
import GradientLine from "../gradientlines/GradientLine";
import GradientLineThin from "../gradientlines/GradientLineThin";
import BreakingNews from "../breakingnews/BreakingNews";
import CyclopediaTicker from "../cyclopedia/CyclopediaTicker";
import CombinedCreateFP from "../quicks/CombinedCreateFP";
import Footer from "../Footer";
import ToastComponent from "../ToastComponent";
import "../HomePage.css";
import "./AudioIntelligence.css";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const formatTranscriptSentences = (text) => {
    const trimmedText = text.trim();

    if (!trimmedText) {
        return "";
    }

    if (typeof Intl.Segmenter !== "function") {
        return trimmedText.replace(/([.!?]["')\]]?)(\s+)(?=\S)/g, "$1\n");
    }

    const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });

    return Array.from(segmenter.segment(trimmedText), ({ segment }) => segment.trim())
        .filter(Boolean)
        .join("\n");
};


// =====================================================
// ANALYSIS DISPLAY
// =====================================================

function AnalysisDisplay({ data }) {

    if (!data) {
        return <p>Analysis will appear here...</p>;
    }

    const formatLabel = (key) => {
        return key
            .replace(/([A-Z])/g, " $1")
            .replace(/_/g, " ")
            .replace(/^./, (char) => char.toUpperCase());
    };

    const renderValue = (value) => {

        if (value === null || value === undefined) {
            return <span>Not available</span>;
        }

        if (Array.isArray(value)) {

            if (value.length === 0) {
                return <span>None</span>;
            }

            return (
                <ul>
                    {value.map((item, index) => (
                        <li key={index}>
                            {renderValue(item)}
                        </li>
                    ))}
                </ul>
            );
        }

        if (typeof value === "object") {
            return (
                <div style={{ marginLeft: "15px" }}>
                    {Object.entries(value).map(([key, val]) => (
                        <div key={key} style={{ marginBottom: "10px" }}>
                            <strong>{formatLabel(key)}:</strong>
                            <div>{renderValue(val)}</div>
                        </div>
                    ))}
                </div>
            );
        }

        if (typeof value === "boolean") {
            return value ? "Yes" : "No";
        }

        return String(value);
    };

    return (
        <div>
            {Object.entries(data).map(([key, value]) => (
                <div key={key} style={{ marginBottom: "15px" }}>
                    <h4>{formatLabel(key)}</h4>
                    {renderValue(value)}
                </div>
            ))}
        </div>
    );
}


// =====================================================
// AUDIO INTELLIGENCE
// =====================================================

function AudioIntelligence() {

    const [file, setFile] = useState(null);
    const [consentConfirmed, setConsentConfirmed] = useState(false);

    const [status, setStatus] = useState("Not started");
    const [statusPhase, setStatusPhase] = useState("idle");
    const [transcript, setTranscript] = useState("");
    const [analysis, setAnalysis] = useState(null);

    const [isProcessing, setIsProcessing] = useState(false);


    // =================================================
    // FILE SELECTION
    // =================================================

    const handleFileChange = (event) => {

        const selectedFile = event.target.files[0] || null;

        setFile(selectedFile);

        // Reset previous processing results.
        setTranscript("");
        setAnalysis(null);
        setConsentConfirmed(false);
        setStatus("Not started");
        setStatusPhase("idle");
    };


    // =================================================
    // ERROR HANDLING
    // =================================================

    const getErrorMessage = (error) => {

        return (
            error.response?.data?.message ||
            error.response?.data?.error ||
            error.message ||
            "An unexpected error occurred."
        );
    };


    // =================================================
    // BROWSER VALIDATION
    // =================================================

    const validateFile = () => {

        if (!file) {
            alert("Please select a file.");
            return false;
        }

        if (file.size === 0) {
            alert("The selected file is empty.");
            return false;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert("The maximum file size is 25 MB.");
            return false;
        }

        if (file.name.length > 255) {
            alert("The filename cannot exceed 255 characters.");
            return false;
        }

        if (!consentConfirmed) {
            alert("Please confirm that you have the necessary consent to upload and process this recording.");
            return false;
        }

        return true;
    };


    // =================================================
    // COMPLETE WORKFLOW
    // =================================================

    const handleGo = async () => {

        if (isProcessing || !validateFile()) {
            return;
        }

        setIsProcessing(true);
        setStatusPhase("processing");

        setTranscript("");
        setAnalysis(null);

        try {

            // -----------------------------------------
            // STEP 1: CREATE RECORDING
            // -----------------------------------------

            setStatus("1/5 Creating recording...");

            const createResponse = await OAuth2APIClient.post(
                "/api/v1/transcription",
                {
                    title: file.name.substring(0, 255),
                    originalFilename: file.name,
                    contentType: file.type || "application/octet-stream",
                    fileSize: file.size,
                    consentConfirmed: true
                },
                {
                    caller: "AudioIntelligence"
                }
            );

            const {
                recordingId: newRecordingId,
                uploadUrl,
                uploadMethod
            } = createResponse.data;

            if (!newRecordingId || !uploadUrl) {
                throw new Error(
                    "The API did not return a recording ID or upload URL."
                );
            }

            // -----------------------------------------
            // STEP 2: UPLOAD DIRECTLY TO S3
            // -----------------------------------------

            setStatus("2/5 Uploading file to AWS S3 Storage.....");

            const s3Response = await fetch(uploadUrl, {
                method: uploadMethod || "PUT",
                body: file
            });

            if (!s3Response.ok) {
                throw new Error(
                    `S3 upload failed: ${s3Response.status} ${s3Response.statusText}`
                );
            }


            // -----------------------------------------
            // STEP 3: VERIFY S3 UPLOAD
            // -----------------------------------------

            setStatus("3/5 Verifying upload to AWS S3 Storage...");

            await OAuth2APIClient.post(
                `/api/v1/transcription/complete/${newRecordingId}`,
                {},
                {
                    caller: "AudioIntelligence"
                }
            );


            // -----------------------------------------
            // STEP 4: TRANSCRIBE USING GROQ
            // -----------------------------------------

            setStatus("4/5 Transcribing audio using Groq...");

            const transcriptionResponse = await OAuth2APIClient.post(
                `/api/v1/transcription/transcribe/${newRecordingId}`,
                {},
                {
                    caller: "AudioIntelligence"
                }
            );

            const transcriptText =
                transcriptionResponse.data.transcriptText || "";

            if (!transcriptText.trim()) {
                throw new Error(
                    "Transcription completed but returned an empty transcript."
                );
            }

            setTranscript(formatTranscriptSentences(transcriptText));

            const wordCount =
                transcriptionResponse.data.wordCount ?? "Unknown";

            const language =
                transcriptionResponse.data.language || "Unknown";


            // -----------------------------------------
            // STEP 5: ANALYSE USING OPENAI
            // -----------------------------------------

            setStatus(
                `5/5 Analysing transcript using OpenAI... (${wordCount} words, ${language})`
            );

            const analysisResponse = await OAuth2APIClient.post(
                `/api/v1/transcription/analyse/${newRecordingId}`,
                {},
                {
                    caller: "AudioIntelligence"
                }
            );

            setAnalysis(analysisResponse.data);

            setStatus("Transcription completed successfully.");
            setStatusPhase("success");

        } catch (error) {

            console.error(
                "Audio Intelligence workflow error:",
                error
            );

            setStatus(
                `Processing failed: ${getErrorMessage(error)}`
            );
            setStatusPhase("error");

        } finally {

            setIsProcessing(false);
        }
    };


    // =================================================
    // USER INTERFACE
    // =================================================

    return (
        <div className="home-route audio-intelligence-route" data-theme="dark">
            <BannerWhite />
            <GradientLine />
            <BannerLight />
            <GradientLineThin />
            <BreakingNews />
            <GradientLineThin />
            <CyclopediaTicker />
            <GradientLineThin />
            <CombinedCreateFP className="home-quick-adds home-quick-adds-tight" />

            <main className="home-page audio-intelligence-page">
                <div className="home-dashboard">
                    <header className="home-intro audio-intelligence-intro">
                        <div>
                            <p className="home-eyebrow">TRANSCRIPTION</p>
                            <h1>Audio Intelligence</h1>
                            <p>Upload, transcribe, and analyse an audio recording.</p>
                        </div>
                    </header>

                    <div className="audio-intelligence-layout">
                        <div className="audio-intelligence-input-column">
                            <section className="home-panel audio-intelligence-panel" aria-labelledby="audio-recording-heading">
                                <div className="home-panel-heading">
                                    <h2 id="audio-recording-heading">Audio recording</h2>
                                    <p>Choose an audio file and confirm consent before processing.</p>
                                </div>

                                <div className="audio-intelligence-field">
                                    {/* <label htmlFor="audio-intelligence-file">Select audio file</label> */}
                                    <div className="audio-intelligence-file-picker-row">
                                        <input
                                            id="audio-intelligence-file"
                                            type="file"
                                            aria-label="Select audio file"
                                            onChange={handleFileChange}
                                            disabled={isProcessing}
                                            accept="audio/*"
                                        />
                                        {file && (
                                            <div className="audio-intelligence-file-metadata">
                                                <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                                <span>Format: {file.type || "Not specified"}</span>
                                            </div>
                                        )}
                                    </div>
                                    <small>Maximum file size: 25 MB</small>
                                </div>

                                <label className="audio-intelligence-consent">
                                    <input
                                        type="checkbox"
                                        checked={consentConfirmed}
                                        onChange={(e) =>
                                            setConsentConfirmed(e.target.checked)
                                        }
                                        disabled={isProcessing}
                                    />
                                    <span>
                                        I confirm that I have the necessary consent to
                                        upload and process this recording.
                                    </span>
                                </label>

                                <div className="audio-intelligence-actions">
                                    <button
                                        className="audio-intelligence-submit"
                                        onClick={handleGo}
                                        disabled={!file || !consentConfirmed || isProcessing}
                                    >
                                        {isProcessing ? "Processing..." : "Start processing"}
                                    </button>
                                    <section
                                        className={`audio-intelligence-status audio-intelligence-status--${statusPhase}`}
                                        role="status"
                                        aria-live="polite"
                                    >
                                        <p className="audio-intelligence-status-message">
                                            {status}
                                        </p>
                                    </section>
                                </div>
                            </section>

                            <section className="home-panel audio-intelligence-results audio-intelligence-transcript-panel">
                                <div className="home-panel-heading">
                                    <h2>Transcript</h2>
                                    <p>The recognized speech appears here when transcription completes.</p>
                                </div>
                                <div className="audio-intelligence-transcript">
                                    {transcript ? (
                                        transcript.split("\n").filter(line => line.trim()).map((line, index) => (
                                            <p key={index}>{line}</p>
                                        ))
                                    ) : (
                                        <p className="audio-intelligence-transcript-empty">
                                            Your transcript will appear here...
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <div className="audio-intelligence-output-column">
                            <section className="home-panel audio-intelligence-results">
                                <div className="home-panel-heading">
                                    <h2>Analysis results</h2>
                                    <p>Structured insights generated from the transcript.</p>
                                </div>
                                <div className="audio-intelligence-analysis">
                                    <AnalysisDisplay data={analysis} />
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
            <ToastComponent />
        </div>
    );
}

export default AudioIntelligence;
