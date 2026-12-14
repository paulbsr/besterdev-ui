import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { toast } from "react-toastify";
import { FaPlusCircle, FaPlay } from "react-icons/fa";
import BrowserAudioRecorder from "./BrowserAudioRecorder";
import "../HomePage.css";
import "./AudioIntelligence.css";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const TRANSCRIPTIONS_URL = "/api/v1/transcription";

const formatDuration = (seconds) => {
    if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
        return "Not available";
    }

    const totalSeconds = Math.floor(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const remainder = totalSeconds % 60;
    return hours > 0
        ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
        : `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
};

const formatFileSize = (bytes) => {
    if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
        return "Not available";
    }
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const getTranscriptionName = (item, index) => (
    item.title || item.originalFilename || item.filename || item.name || `Transcription ${index + 1}`
);

const escapeSearchPhrase = (phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const highlightSearchPhrase = (text, phrase) => {
    if (!phrase) return text;

    const pattern = new RegExp(escapeSearchPhrase(phrase), "gi");
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        parts.push(text.slice(lastIndex, match.index));
        parts.push(<mark key={match.index}>{match[0]}</mark>);
        lastIndex = pattern.lastIndex;
    }

    parts.push(text.slice(lastIndex));
    return parts;
};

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

const normalizeTranscriptSegments = (segments) => {
    if (!Array.isArray(segments)) return [];

    return segments.flatMap((segment) => {
        if (!segment || typeof segment !== "object") return [];

        const text = segment.text ?? segment.Text;
        if (typeof text !== "string" || !text.trim()) return [];

        const startValue = segment.start ?? segment.Start;
        const start = startValue !== null
            && startValue !== undefined
            && startValue !== ""
            && Number.isFinite(Number(startValue))
            && Number(startValue) >= 0
            ? Number(startValue)
            : null;
        const endValue = segment.end ?? segment.End;
        const end = endValue !== null
            && endValue !== undefined
            && endValue !== ""
            && Number.isFinite(Number(endValue))
            && Number(endValue) >= 0
            ? Number(endValue)
            : null;

        return [{ start, end, text: text.trim() }];
    });
};

const formatTranscriptTime = (seconds) => {
    const totalSeconds = (13 * 60 * 60 + Math.floor(seconds)) % (24 * 60 * 60);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const remainder = totalSeconds % 60;

    return [hours, minutes, remainder]
        .map(value => String(value).padStart(2, "0"))
        .join(":");
};

const getDurationSeconds = (value) => {
    if (value === null || value === undefined || value === "") return null;

    const seconds = Number(value);
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
};

const getTranscriptionDurationSeconds = (transcription) => (
    getDurationSeconds(transcription?.durationSeconds)
    ?? getDurationSeconds(transcription?.duration)
);

const getSegmentsDurationSeconds = (segments) => {
    const endTimes = segments
        .map(segment => segment.end)
        .filter(end => end !== null && end !== undefined);

    return endTimes.length ? Math.max(...endTimes) : null;
};

const getExtension = (name) => {
    const dot = name.lastIndexOf(".");
    return dot > 0 ? name.slice(dot) : "";
};

const stripExtension = (name) => name.slice(0, name.length - getExtension(name).length);

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "An unexpected error occurred."
    );
};

// =====================================================
// ANALYSIS DISPLAY
// =====================================================

const createTaskFromActionItem = async (description) => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 7);
    try {
        const response = await OAuth2APIClient.post(
            "https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/tasks/create",
            {
                taskname: description,
                taskrequirement: "TBC",
                taskowner: "Bester",
                tasktargetdate: targetDate,
                taskcreatedate: new Date(),
                taskstatus: "START",
                asms: "113092",
                projecthandle: "Random Tasks",
                tasknextstep: "",
            }
        );
        if (response.status === 200) {
            toast.success("Task created.");
        } else {
            toast.error("Task not created.");
        }
    } catch (error) {
        console.error("Failed to create task:", error);
        toast.error("Task could not be created.");
    }
};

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

    const renderNamedItems = (items, showCategory) => {
        if (!Array.isArray(items)) {
            return renderValue(items);
        }

        if (items.length === 0) {
            return <span>None</span>;
        }

        return (
            <ul className="audio-intelligence-analysis-items">
                {items.map((item, index) => {
                    if (item === null || typeof item !== "object" || Array.isArray(item)) {
                        return <li key={index}>{renderValue(item)}</li>;
                    }

                    const { name, category, type, ...details } = item;
                    const itemCategory = showCategory ? category ?? type : null;

                    return (
                        <li key={index}>
                            <div className="audio-intelligence-analysis-item-row">
                                {name != null && (
                                    <span><strong>Name:</strong> {renderValue(name)}</span>
                                )}
                                {itemCategory != null && (
                                    <span><strong>Category:</strong> {renderValue(itemCategory)}</span>
                                )}
                                {Object.entries(details).map(([key, value]) => (
                                    <span key={key}>
                                        <strong>{formatLabel(key)}:</strong> {renderValue(value)}
                                    </span>
                                ))}
                            </div>
                        </li>
                    );
                })}
            </ul>
        );
    };

    const renderActionItems = (items) => (
        <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            {items.map((item, index) => {
                const description = typeof item === "string" ? item : item?.description;
                if (!description) {
                    return <li key={index}>{renderValue(item)}</li>;
                }
                const { description: _description, ...rest } = typeof item === "object" ? item : {};
                return (
                    <li key={index}>
                        <button
                            type="button"
                            title="Create task"
                            aria-label="Create task from this action item"
                            onClick={() => createTaskFromActionItem(description)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--home-accent, #d5441c)", marginRight: "8px", padding: 0, verticalAlign: "middle" }}
                        >
                            <FaPlusCircle size="calc(1em + 2px)" />
                        </button>
                        <span>{description}</span>
                        {Object.keys(rest).length > 0 && renderValue(rest)}
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div>
            {Object.entries(data).map(([key, value]) => (
                <div key={key} style={{ marginBottom: "15px" }}>
                    <h4>{formatLabel(key)}</h4>
                    {key === "actionItems" && Array.isArray(value) && value.length > 0
                        ? renderActionItems(value)
                        : key === "topics" || key === "entities"
                            ? renderNamedItems(value, key === "topics")
                        : renderValue(value)}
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
    const [recordingName, setRecordingName] = useState("");
    const [recordedFile, setRecordedFile] = useState(null);
    const [recordedDuration, setRecordedDuration] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [recorderActive, setRecorderActive] = useState(false);
    const fileInputRef = useRef(null);
    const [consentConfirmed, setConsentConfirmed] = useState(false);

    const [status, setStatus] = useState("Not started");
    const [statusPhase, setStatusPhase] = useState("idle");
    const [transcript, setTranscript] = useState("");
    const [transcriptSegments, setTranscriptSegments] = useState([]);
    const [transcriptDurationSeconds, setTranscriptDurationSeconds] = useState(null);
    const [transcriptSearchQuery, setTranscriptSearchQuery] = useState("");
    const [analysis, setAnalysis] = useState(null);

    const [isProcessing, setIsProcessing] = useState(false);
    const [availableTranscriptions, setAvailableTranscriptions] = useState([]);
    const [transcriptionsLoading, setTranscriptionsLoading] = useState(true);
    const [transcriptionsError, setTranscriptionsError] = useState("");
    const [selectedTranscriptionId, setSelectedTranscriptionId] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");
    const detailRequestRef = useRef(0);

    // =================================================
    // CONVERSATION SEARCH
    // =================================================

    const [searchQuery, setSearchQuery] = useState("");
    const [submittedSearchQuery, setSubmittedSearchQuery] = useState("");
    const [searchRecordingId, setSearchRecordingId] = useState("");
    const [searchMode, setSearchMode] = useState("TEXT");
    const [searchResults, setSearchResults] = useState([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState("");
    const [searchPerformed, setSearchPerformed] = useState(false);

    const searchRequestRef = useRef(0);
    const visibleSearchResults = searchRecordingId
        ? searchResults.filter(result => String(result.recordingId) === searchRecordingId)
        : searchResults;

    const [audioUrl, setAudioUrl] = useState("");
    const [audioFilename, setAudioFilename] = useState("");
    const [audioLoading, setAudioLoading] = useState(false);
    const [audioError, setAudioError] = useState("");
    const audioRequestRef = useRef(0);

    const selectedTranscriptionIndex = availableTranscriptions.findIndex(item => {
        const id = item.id ?? item.recordingId ?? item.uuid;
        return id != null && String(id) === selectedTranscriptionId;
    });
    const selectedTranscription = availableTranscriptions[selectedTranscriptionIndex];
    const selectedTranscriptionName = selectedTranscription
        ? getTranscriptionName(selectedTranscription, selectedTranscriptionIndex)
        : "";
    const selectedTranscriptionDurationSeconds =
        getTranscriptionDurationSeconds(selectedTranscription)
        ?? transcriptDurationSeconds
        ?? getSegmentsDurationSeconds(transcriptSegments);
    const transcriptLines = transcriptSegments.length
        ? transcriptSegments
        : transcript.split("\n")
            .filter(line => line.trim())
            .map(text => ({ start: null, text }));
    const transcriptSearchPhrase = transcriptSearchQuery.trim();
    const transcriptSearchPattern = transcriptSearchPhrase
        ? new RegExp(escapeSearchPhrase(transcriptSearchPhrase), "i")
        : null;
    const transcriptSearchMatchedLines = transcriptSearchPattern
        ? transcriptLines.filter(line => transcriptSearchPattern.test(line.text))
        : [];
    const transcriptSearchMatchTimes = transcriptSearchMatchedLines
        .filter(line => line.start !== null)
        .map(line => formatTranscriptTime(line.start));
    const transcriptSearchMatchCount = transcriptSearchPhrase
        ? transcriptLines.reduce((count, line) => {
            const matches = line.text.match(new RegExp(escapeSearchPhrase(transcriptSearchPhrase), "gi"));
            return count + (matches ? matches.length : 0);
        }, 0)
        : 0;
    const transcriptSearchSummary = `${transcriptSearchMatchCount} ${transcriptSearchMatchCount === 1 ? "match" : "matches"} found${transcriptSearchMatchTimes.length ? ` at ${transcriptSearchMatchTimes.join(", ")}` : ""}`;

    const fetchAvailableTranscriptions = useCallback(async () => {
        setTranscriptionsLoading(true);
        setTranscriptionsError("");

        try {
            const response = await OAuth2APIClient.get(TRANSCRIPTIONS_URL, {
                caller: "AudioIntelligence"
            });
            const data = response.data;
            const transcriptions = Array.isArray(data)
                ? data
                : data?.transcriptions || data?.content || data?.data;

            if (!Array.isArray(transcriptions)) {
                throw new Error("The API returned an unexpected transcriptions response.");
            }

            setAvailableTranscriptions(transcriptions);
        } catch (error) {
            setTranscriptionsError(getErrorMessage(error));
        } finally {
            setTranscriptionsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAvailableTranscriptions();
        return () => { detailRequestRef.current += 1; };
    }, [fetchAvailableTranscriptions]);

    const selectTranscription = async (id) => {
        const requestId = ++detailRequestRef.current;
        setSelectedTranscriptionId(String(id));
        setDetailLoading(true);
        setDetailError("");
        setTranscript("");
        setTranscriptSegments([]);
        setTranscriptDurationSeconds(null);
        setAnalysis(null);

        try {
            const response = await OAuth2APIClient.get(
                `${TRANSCRIPTIONS_URL}/${encodeURIComponent(id)}`,
                { caller: "AudioIntelligence" }
            );
            const detail = response.data;
            if (!detail || typeof detail !== "object" || Array.isArray(detail)) {
                throw new Error("The API returned an unexpected transcription response.");
            }
            if (detailRequestRef.current !== requestId) return;

            if (detail.transcriptText != null && typeof detail.transcriptText !== "string") {
                throw new Error("The API returned an invalid transcript.");
            }
            const segments = normalizeTranscriptSegments(detail.segments);
            const transcriptText = detail.transcriptText || segments.map(segment => segment.text).join(" ");
            setTranscript(formatTranscriptSentences(transcriptText));
            setTranscriptSegments(segments);
            setTranscriptDurationSeconds(getTranscriptionDurationSeconds(detail));
            const analysisFields = ["summary", "keyPoints", "decisions", "actionItems", "topics", "entities"];
            const savedAnalysis = Object.fromEntries(
                analysisFields.filter(key => detail[key] != null).map(key => [key, detail[key]])
            );
            setAnalysis(Object.keys(savedAnalysis).length ? savedAnalysis : null);
        } catch (error) {
            if (detailRequestRef.current === requestId) {
                setDetailError(getErrorMessage(error));
            }
        } finally {
            if (detailRequestRef.current === requestId) {
                setDetailLoading(false);
            }
        }
    };

    // =================================================
    // SEARCH CONVERSATIONS
    // =================================================

    const handleSearch = async (event) => {
        event.preventDefault();

        const query = searchQuery.trim();

        if (!query) {
            setSearchError("Please enter a search term.");
            setSearchResults([]);
            setSearchPerformed(false);
            return;
        }

        const requestId = ++searchRequestRef.current;

        setSearchLoading(true);
        setSearchError("");
        setSearchResults([]);
        setSubmittedSearchQuery(query);
        setSearchPerformed(true);

        try {
            const response = await OAuth2APIClient.get(
                `${TRANSCRIPTIONS_URL}/search`,
                {
                    params: {
                        q: query,
                        mode: searchMode,
                        limit: 20
                    },
                    caller: "AudioIntelligence"
                }
            );

            if (searchRequestRef.current !== requestId) {
                return;
            }

            const data = response.data;

            const results = Array.isArray(data)
                ? data
                : data?.results || data?.content || data?.data;

            if (!Array.isArray(results)) {
                throw new Error("The search API returned an unexpected response.");
            }

            setSearchResults(results);

        } catch (error) {
            if (searchRequestRef.current === requestId) {
                setSearchError(getErrorMessage(error));
            }
        } finally {
            if (searchRequestRef.current === requestId) {
                setSearchLoading(false);
            }
        }
    };

    const handleClearSearch = () => {
        searchRequestRef.current += 1;
        setSearchQuery("");
        setSubmittedSearchQuery("");
        setSearchRecordingId("");
        setSearchResults([]);
        setSearchError("");
        setSearchLoading(false);
        setSearchPerformed(false);
    };


    const listenToRecording = async (id, filename) => {
        if (id == null) return;

        const requestId = ++audioRequestRef.current;
        setAudioUrl("");
        setAudioFilename(filename || `Recording ${id}`);
        setAudioLoading(true);
        setAudioError("");

        try {
            const response = await OAuth2APIClient.get(
                `${TRANSCRIPTIONS_URL}/audio-url/${encodeURIComponent(id)}`,
                { caller: "AudioIntelligence" }
            );

            if (audioRequestRef.current !== requestId) return;

            const url = response.data?.audioUrl;
            if (!url) {
                throw new Error("The API did not return an audio playback URL.");
            }

            setAudioUrl(url);
        } catch (error) {
            if (audioRequestRef.current === requestId) {
                setAudioError(getErrorMessage(error));
            }
        } finally {
            if (audioRequestRef.current === requestId) {
                setAudioLoading(false);
            }
        }
    };


    // =================================================
    // FILE SELECTION
    // =================================================

    const selectFile = (selectedFile, recorded = false, durationSeconds = null) => {
        detailRequestRef.current += 1;
        setSelectedTranscriptionId(null);
        setDetailLoading(false);
        setDetailError("");
        setFile(selectedFile);
        setRecordingName(selectedFile ? stripExtension(selectedFile.name) : "");
        setRecordedFile(recorded ? selectedFile : null);
        setRecordedDuration(recorded ? durationSeconds : null);

        // Reset previous processing results.
        setTranscript("");
        setTranscriptSegments([]);
        setTranscriptDurationSeconds(null);
        setAnalysis(null);
        setConsentConfirmed(false);
        setStatus("Not started");
        setStatusPhase("idle");
    };

    const handleFileChange = (event) => {
        selectFile(event.target.files[0] || null);
    };

    useEffect(() => {
        if (!recordedFile) {
            setPreviewUrl("");
            return undefined;
        }
        const url = URL.createObjectURL(recordedFile);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [recordedFile]);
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

        if (isProcessing || recorderActive || !validateFile()) {
            return;
        }

        detailRequestRef.current += 1;
        setSelectedTranscriptionId(null);
        setDetailLoading(false);
        setDetailError("");
        setIsProcessing(true);
        setStatusPhase("processing");

        setTranscript("");
        setTranscriptSegments([]);
        setTranscriptDurationSeconds(null);
        setAnalysis(null);

        let currentStep = "creating recording";
        try {

            // -----------------------------------------
            // STEP 1: CREATE RECORDING
            // -----------------------------------------

            setStatus("1/5 Creating recording...");

            const extension = getExtension(file.name);
            const baseName = recordingName.trim() || stripExtension(file.name);
            const finalName = `${baseName}${extension}`;
            const uploadFilename = recordedFile === file
                ? `recording-${Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("")}.${file.name.split(".").pop()}`
                : finalName;
            const createResponse = await OAuth2APIClient.post(
                "/api/v1/transcription",
                {
                    title: finalName.substring(0, 255),
                    originalFilename: uploadFilename,
                    contentType: file.type || "application/octet-stream",
                    fileSize: file.size,
                    ...(recordedFile === file && recordedDuration !== null
                        ? { durationSeconds: recordedDuration }
                        : {}),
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

            currentStep = "uploading the file";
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

            currentStep = "verifying the upload";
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

            currentStep = "transcribing audio";
            setStatus("4/5 Transcribing audio using Groq...");

            const transcriptionResponse = await OAuth2APIClient.post(
                `/api/v1/transcription/transcribe/${newRecordingId}`,
                {},
                {
                    caller: "AudioIntelligence"
                }
            );

            const segments = normalizeTranscriptSegments(transcriptionResponse.data.segments);
            const transcriptText = transcriptionResponse.data.transcriptText
                || segments.map(segment => segment.text).join(" ");

            if (!transcriptText.trim()) {
                throw new Error(
                    "Transcription completed but returned an empty transcript."
                );
            }

            setTranscript(formatTranscriptSentences(transcriptText));
            setTranscriptSegments(segments);
            setTranscriptDurationSeconds(
                getTranscriptionDurationSeconds(transcriptionResponse.data)
                ?? getSegmentsDurationSeconds(segments)
                ?? getDurationSeconds(recordedDuration)
            );

            const wordCount =
                transcriptionResponse.data.wordCount ?? "Unknown";

            const language =
                transcriptionResponse.data.language || "Unknown";


            // -----------------------------------------
            // STEP 5: ANALYSE USING OPENAI
            // -----------------------------------------

            currentStep = "analysing the transcript";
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
            await fetchAvailableTranscriptions();

        } catch (error) {

            console.error(
                "Audio Intelligence workflow error:",
                error
            );

            setStatus(
                `Processing failed while ${currentStep}: ${getErrorMessage(error)}`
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
                            <p>Upload or record, transcribe, and analyse audio.</p>
                        </div>
                    </header>

                    <div className="audio-intelligence-layout">
                        <div className="audio-intelligence-input-column">
                            <section className="home-panel audio-intelligence-panel" aria-labelledby="audio-recording-heading">
                                <div className="home-panel-heading">
                                    <h2 id="audio-recording-heading">Make or Select an Audio Recording</h2>
                                    {/* <p>Choose an audio file or record a conversation, then confirm consent before processing.</p> */}
                                </div>

                                <BrowserAudioRecorder
                                    disabled={isProcessing}
                                    maxFileSize={MAX_FILE_SIZE}
                                    onActiveChange={setRecorderActive}
                                    onStart={() => {
                                        fileInputRef.current.value = "";
                                        selectFile(null);
                                    }}
                                    onRecording={(recording, durationSeconds) => selectFile(recording, true, durationSeconds)}
                                >
                                    <input
                                        id="audio-intelligence-file"
                                        ref={fileInputRef}
                                        type="file"
                                        aria-label="Select audio file"
                                        onChange={handleFileChange}
                                        disabled={isProcessing || recorderActive}
                                        accept="audio/*"
                                    />
                                </BrowserAudioRecorder>
                                <div className="audio-intelligence-field">
                                    {file && (
                                        <div className="audio-intelligence-file-metadata">
                                            <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                            <span>Format: {file.type || "Not specified"}</span>
                                        </div>
                                    )}
                                    <small>Maximum file size: 25 MB</small>
                                </div>
                                {previewUrl && (
                                    <div className="audio-intelligence-preview">
                                        <span>Recording playback</span>
                                        <audio aria-label="Recording playback" controls src={previewUrl} />
                                    </div>
                                )}

                                <label className="audio-intelligence-consent">
                                    <input
                                        type="checkbox"
                                        checked={consentConfirmed}
                                        onChange={(e) =>
                                            setConsentConfirmed(e.target.checked)
                                        }
                                        disabled={isProcessing || recorderActive}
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
                                        disabled={!file || !consentConfirmed || isProcessing || recorderActive}
                                    >
                                        {isProcessing ? "Processing..." : "Start processing"}
                                    </button>
                                    <section
                                        className={`audio-intelligence-status audio-intelligence-status--${statusPhase}`}
                                        role="status"
                                        aria-live="polite"
                                    >
                                        {file && statusPhase === "idle" ? (
                                            <input
                                                type="text"
                                                className="audio-intelligence-filename-input"
                                                aria-label="Recording name"
                                                value={recordingName}
                                                maxLength={255}
                                                onChange={(e) => setRecordingName(e.target.value)}
                                                style={{ width: "100%" }}
                                            />
                                        ) : (
                                            <p className="audio-intelligence-status-message">
                                                {status}
                                            </p>
                                        )}
                                    </section>
                                </div>
                            </section>

                            <section className="home-panel audio-intelligence-results audio-intelligence-transcript-panel">
                                <div className="home-panel-heading">
                                    <h2>Transcript</h2>
                                    {selectedTranscriptionName && (
                                        <p className="audio-intelligence-selected-filename">
                                            <span>{selectedTranscriptionName}</span>
                                            {selectedTranscriptionDurationSeconds !== null && (
                                                    <span className="audio-intelligence-transcript-duration">
                                                        {" · "}{formatDuration(selectedTranscriptionDurationSeconds)}
                                                    </span>
                                                )}
                                        </p>
                                    )}
                                    {/* <p>The recognized speech appears here when transcription completes.</p> */}
                                </div>
                                <div className="audio-intelligence-transcript-search">
                                    <input
                                        type="search"
                                        className="audio-intelligence-search-input"
                                        value={transcriptSearchQuery}
                                        onChange={(e) => setTranscriptSearchQuery(e.target.value)}
                                        placeholder="Search this transcript..."
                                        aria-label="Search this transcript"
                                        disabled={!transcript}
                                    />
                                    {transcriptSearchPhrase && (
                                        <p className="audio-intelligence-transcript-search-summary" role="status">
                                            {transcriptSearchSummary}
                                        </p>
                                    )}
                                </div>
                                <div className="audio-intelligence-transcript">
                                    {transcript ? (
                                        transcriptLines.map((line, index) => (
                                            <p key={index} className="audio-intelligence-transcript-line">
                                                {line.start !== null && (
                                                    <time
                                                        className="audio-intelligence-transcript-time"
                                                        dateTime={formatTranscriptTime(line.start)}
                                                    >
                                                        {formatTranscriptTime(line.start)}
                                                    </time>
                                                )}
                                                {highlightSearchPhrase(line.text, transcriptSearchPhrase || submittedSearchQuery)}
                                            </p>
                                        ))
                                    ) : (
                                        <p className="audio-intelligence-transcript-empty">
                                            {selectedTranscriptionId && !detailLoading && !detailError
                                                ? "No transcript is available for this recording."
                                                : "Your transcript will appear here..."}
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <div className="audio-intelligence-output-column">

                            <section className="home-panel audio-intelligence-results" aria-labelledby="available-transcriptions-heading">
                                <div className="home-panel-heading">
                                    <h2 id="available-transcriptions-heading">Available Transcriptions</h2>
                                    {/* <p>Transcripts already available in your account.</p> */}
                                </div>
                                {detailLoading && <p aria-live="polite">Loading selected transcription...</p>}
                                {detailError && <p role="alert">Could not load transcription: {detailError}</p>}
                                {transcriptionsLoading ? (
                                    <p aria-live="polite">Loading transcriptions...</p>
                                ) : transcriptionsError ? (
                                    <p role="alert">Could not load transcriptions: {transcriptionsError}</p>
                                ) : availableTranscriptions.length === 0 ? (
                                    <p>No transcriptions are available yet.</p>
                                ) : (
                                    <div className="audio-intelligence-transcriptions-table-wrap">
                                        <table className="audio-intelligence-transcriptions-table">
                                            <thead>
                                                <tr>
                                                    <th scope="col">ID</th>
                                                    <th scope="col">Name</th>
                                                    <th scope="col">Date</th>
                                                    <th scope="col">Duration</th>
                                                    <th scope="col">Size</th>
                                                    <th scope="col">Listen</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {availableTranscriptions.map((item, index) => {
                                                    const id = item.id ?? item.recordingId ?? item.uuid;
                                                    const name = getTranscriptionName(item, index);
                                                    const date = item.createdAt || item.createdDate || item.uploadedAt || item.date || "—";
                                                    const displayDate = String(date).replace(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}).*$/, "$1");
                                                    const rowKey = id == null ? `missing-${index}` : String(id);

                                                    return (
                                                        <tr key={rowKey} className={selectedTranscriptionId === rowKey ? "is-selected" : undefined}>
                                                            <td>{id ?? "—"}</td>
                                                            <td>
                                                                <button
                                                                    type="button"
                                                                    className="audio-intelligence-transcription-name"
                                                                    aria-pressed={selectedTranscriptionId === rowKey}
                                                                    disabled={id == null || isProcessing}
                                                                    onClick={() => selectTranscription(id)}
                                                                >
                                                                    {name}
                                                                </button>
                                                            </td>
                                                            <td>{displayDate}</td>
                                                            <td>{formatDuration(getTranscriptionDurationSeconds(item))}</td>
                                                            <td>{formatFileSize(item.fileSize)}</td>
                                                            <td>
                                                                <button
                                                                    type="button"
                                                                    title={`Listen to ${name}`}
                                                                    aria-label={`Listen to ${name}`}
                                                                    disabled={id == null || audioLoading}
                                                                    onClick={() => listenToRecording(id, name)}
                                                                    style={{
                                                                        background: "none",
                                                                        border: "none",
                                                                        cursor: id == null || audioLoading ? "not-allowed" : "pointer",
                                                                        color: "var(--home-accent, #d5441c)",
                                                                        padding: "5px",
                                                                        opacity: id == null || audioLoading ? 0.5 : 1
                                                                    }}
                                                                >
                                                                    <FaPlay />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>

                            <section
                                className="home-panel audio-intelligence-results audio-intelligence-search"
                                aria-labelledby="conversation-search-heading"
                            >
                                <div className="home-panel-heading">
                                    <h2 id="conversation-search-heading">Search Conversations</h2>
                                    <p>Search across all indexed conversation transcripts.</p>
                                </div>

                                <div className="audio-intelligence-search-help">
                                    <div><strong>Text</strong><span>: Finds exact words and phrases.</span></div>
                                    <div><strong>Semantic</strong><span>: Finds on meaning and context, even when different words are used.</span></div>
                                    <div><strong>Hybrid</strong><span>: Combines Text and Semantic.</span></div>
                                </div>

                                <form onSubmit={handleSearch}>
                                    <div className="audio-intelligence-search-controls">
                                        <input
                                            type="search"
                                            className="audio-intelligence-search-input"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search conversations..."
                                            aria-label="Search conversations"
                                        />
                                        <select
                                            className="audio-intelligence-search-recording"
                                            value={searchRecordingId}
                                            onChange={(e) => setSearchRecordingId(e.target.value)}
                                            aria-label="Recording to search"
                                        >
                                            <option value="">All recordings</option>
                                            {availableTranscriptions.map((item, index) => {
                                                const id = item.id ?? item.recordingId ?? item.uuid;
                                                if (id == null) return null;
                                                const name = getTranscriptionName(item, index);

                                                return (
                                                    <option key={String(id)} value={String(id)}>
                                                        {name}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        <select
                                            className="audio-intelligence-search-mode"
                                            value={searchMode}
                                            onChange={(e) => setSearchMode(e.target.value)}
                                            aria-label="Search mode"
                                        >
                                            <option value="TEXT">Text</option>
                                            <option value="HYBRID">Hybrid</option>
                                            <option value="SEMANTIC">Semantic</option>
                                        </select>
                                        <button
                                            type="submit"
                                            className="audio-intelligence-submit"
                                            disabled={searchLoading || !searchQuery.trim()}
                                        >
                                            {searchLoading ? "Searching..." : "Search"}
                                        </button>
                                        <button
                                            type="button"
                                            className="audio-intelligence-clear-search"
                                            onClick={handleClearSearch}
                                            disabled={!searchQuery && !searchRecordingId && !searchResults.length && !searchError && !searchPerformed && !searchLoading}
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </form>

                                {searchError && (
                                    <p className="audio-intelligence-search-error" role="alert">
                                        Search failed: {searchError}
                                    </p>
                                )}

                                {searchLoading && (
                                    <p aria-live="polite">Searching conversations...</p>
                                )}

                                {!searchLoading && searchPerformed && !searchError &&
                                    visibleSearchResults.length === 0 && (
                                        <p>No matching conversations found.</p>
                                    )}

                                {!searchLoading && visibleSearchResults.length > 0 && (
                                    <div className="audio-intelligence-search-results">
                                        <p className="audio-intelligence-search-count">
                                            <strong>{visibleSearchResults.length}</strong> matching results
                                        </p>

                                        {visibleSearchResults.map((result, index) => {

                                            const recordingId = result.recordingId;
                                            const recording = recordingId == null ? null : availableTranscriptions.find(item => {
                                                const id = item.id ?? item.recordingId ?? item.uuid;
                                                return id != null && String(id) === String(recordingId);
                                            });
                                            const filename =
                                                result.title ||
                                                recording?.title ||
                                                result.originalFilename ||
                                                `Recording ${recordingId}`;

                                            const excerpt = result.content || "No transcript excerpt available.";

                                            const matchType = result.matchType || "UNKNOWN";

                                            return (
                                                <div
                                                    key={result.chunkId ?? `${recordingId}-${index}`}
                                                    className="audio-intelligence-search-result"
                                                >
                                                    <div className="audio-intelligence-search-result-heading">
                                                        <strong>{filename}</strong>
                                                        <span className="audio-intelligence-search-match">
                                                            {matchType}
                                                        </span>
                                                    </div>

                                                    <p className="audio-intelligence-search-excerpt">
                                                        {highlightSearchPhrase(excerpt, submittedSearchQuery)}
                                                    </p>

                                                    <button
                                                        type="button"
                                                        className="audio-intelligence-transcription-name"
                                                        disabled={recordingId == null || isProcessing}
                                                        onClick={() => selectTranscription(recordingId)}
                                                    >
                                                        Open conversation
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            {(audioLoading || audioError || audioUrl) && (
                                <section className="home-panel audio-intelligence-results" aria-labelledby="audio-playback-heading">
                                    <div className="home-panel-heading">
                                        <h2 id="audio-playback-heading">Conversation playback</h2>
                                        {audioFilename && <p>{audioFilename}</p>}
                                    </div>

                                    {audioLoading && <p aria-live="polite">Loading audio...</p>}
                                    {audioError && <p role="alert">Could not load audio: {audioError}</p>}
                                    {audioUrl && (
                                        <audio
                                            key={audioUrl}
                                            controls
                                            autoPlay
                                            preload="auto"
                                            src={audioUrl}
                                            aria-label={`Playback of ${audioFilename}`}
                                            style={{ width: "100%" }}
                                            onError={() => setAudioError("The audio could not be played.")}
                                        >
                                            Your browser does not support audio playback.
                                        </audio>
                                    )}
                                </section>
                            )}

                            <section className="home-panel audio-intelligence-results">
                                <div className="home-panel-heading">
                                    <h2>Analysis results</h2>
                                    {selectedTranscriptionName && (
                                        <p className="audio-intelligence-selected-filename">{selectedTranscriptionName}</p>
                                    )}
                                    {/* <p>Structured insights generated from the transcript.</p> */}
                                </div>
                                <div className="audio-intelligence-analysis">
                                    {selectedTranscriptionId && !detailLoading && !detailError && !analysis
                                        ? <p>No analysis is available for this recording.</p>
                                        : <AnalysisDisplay data={analysis} />}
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
