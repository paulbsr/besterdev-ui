import { useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  GiGiftOfKnowledge,
  GiSpiderWeb,
} from "react-icons/gi";
import {
  TbBrandSocketIo,
  TbBrandOauth,
} from "react-icons/tb";
import { MdContentCopy, MdTask } from "react-icons/md";
import { TbHash } from "react-icons/tb";

import { useCyclopediaApi } from "../cyclopedia/CyclopediaAPIProvider";
import { uploadCyclopediaImage } from "../cyclopedia/CyclopediaImageUpload";
import { useWebsiteApi } from "../websites/WebSiteAPIProvider";
import OAuth2APIClient from "../oauth2/OAuth2APIClient";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import DBSearchComponentBanner from "../dbsearch/DBSearchComponentBanner";
import WebSocketComponent from "../websockets/WebSocketComponent";
import BearerToken from "../oauth2/BearerToken";

import "../Fonts.css";
import ConsoleFrame from "../consolelogs/ConsoleFrame";

const API_BASE = "https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1";

/* -------------------------------------------------------
   Small reusable UI pieces
------------------------------------------------------- */

const SectionButton = ({ icon: Icon, label, active, onClick }) => (
  <button
    className="home-quick-add-button"
    type="button"
    aria-pressed={active}
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "8px 14px",
      borderRadius: 8,
      border: active ? "1.75px solid #336791" : "1px solid #ccc",
      background: active ? "#F7F7F7" : "#fff",
      cursor: "pointer",
      fontSize: 14,
      width: 150,
      justifyContent: "center",
      // boxShadow: '10px 10px 10px rgba(0,0,0,0.2)',
    }}
  >
    <Icon size={18} />
    {label}
  </button>
);

const Card = ({ children }) => (
  <div
    className="home-quick-add-form-card"
    style={{
      marginTop: 16,
      padding: 16,
      borderRadius: 10,
      background: "#fff",
      border: "1px solid #ddd",
    }}
  >
    {children}
  </div>
);

const Field = ({ label, children }) => (
  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
    <span style={{ fontSize: 14, color: "#555" }}>{label}</span>
    {children}
  </label>
);

// styles.js or at top of the component file
export const inputStyle = {
  height: '27.5px',
  border: '1px solid #336791',
  borderRadius: '6px',
  backgroundColor: '#ffffff',
  cursor: 'pointer',
};

const cyclopediaButtonStyle = {
  height: '27.5px',
  border: '1px solid #336791',
  borderRadius: '6px',
  backgroundColor: '#ffffff',
  color: '#336791',
  cursor: 'pointer',
};

/* -------------------------------------------------------
   Main Component
------------------------------------------------------- */

export default function CombinedCreateFP({ className = '' }) {
  const [open, setOpen] = useState(null);

  const toggle = (key) =>
    setOpen((prev) => (prev === key ? null : key));

  /* ---------------- Cyclopedia ---------------- */

  // const { setRefreshCyclopediarootdata } = useCyclopediaApi();

  const [cyclopedia, setCyclopedia] = useState({
    name: "",
    desc: "",
    url: "",
  });
  const [cyclopediaImage, setCyclopediaImage] = useState(null);
  const [savingCyclopedia, setSavingCyclopedia] = useState(false);
  const cyclopediaImageRef = useRef(null);

  const submitCyclopedia = async (e) => {
    e.preventDefault();
    if (savingCyclopedia) return;

    setSavingCyclopedia(true);
    try {
      const response = await OAuth2APIClient.post(
        `${API_BASE}/cyclopedia/create`,
        {
          cyclopediaName: cyclopedia.name,
          cyclopediaDesc: cyclopedia.desc,
          cyclopediaUrl: cyclopedia.url,
        }
      );

      const createdId = response.data?.cyclopediaId ?? response.data?.id;
      if (cyclopediaImage && createdId) {
        try {
          await uploadCyclopediaImage(cyclopediaImage, createdId, cyclopedia.name);
          toast.success("Cyclopedia entry saved with an image");
        } catch (imageError) {
          console.error("Cyclopedia entry created, but image upload failed:", imageError);
          toast.warning("Cyclopedia entry saved, but its image could not be uploaded");
        }
      } else if (cyclopediaImage) {
        toast.warning("Cyclopedia entry saved, but the API did not return its ID for image upload");
      } else {
        toast.success("Cyclopedia entry saved");
      }
      setCyclopedia({ name: "", desc: "", url: "" });
      setCyclopediaImage(null);
      if (cyclopediaImageRef.current) cyclopediaImageRef.current.value = "";
      // setRefreshCyclopediarootdata((v) => !v);
    } catch (err) {
      console.error('In <CombinedCreateFP> is jou Cyclopedia onSubmit error:', err);
      toast.error("Failed to save cyclopedia entry");
    } finally {
      setSavingCyclopedia(false);
    }
  };

  /* ---------------- Website ---------------- */

  const { websiterootdata, setRefreshWebsiterootdata } =
    useWebsiteApi();

  const [website, setWebsite] = useState({
    name: "",
    url: "",
    cat: "",
  });

  const submitWebsite = async (e) => {
    e.preventDefault();

    try {
      await OAuth2APIClient.post(
        `${API_BASE}/websites/create`,
        {
          websiteName: website.name,
          websiteUrl: website.url,
          websiteCat: website.cat,
        }
      );

      toast.success("Website added");
      setWebsite({ name: "", url: "", cat: "" });
      setRefreshWebsiterootdata((v) => !v);
    } catch (err) {
      console.error(err);
      toast.error("Failed to add website");
    }
  };

  const websiteCategories = websiterootdata
    ? [...new Set(websiterootdata.map((w) => w.websiteCat))]
      .filter((c) => !c.startsWith("HOWTO"))
      .sort()
    : [];

  /* ---------------- Task ---------------- */

  const [task, setTask] = useState({
    moduleId: "",
    projectHandle: "",
    name: "",
    requirement: "",
    targetDate: null,
  });

  const TASK_MODULES = [
    { id: "188118", handle: "BesterDev User Stories", label: "BesterDev User Story" },
    { id: "113092", handle: "Random Tasks", label: "Random Tasks" },
    // { id: "168272", handle: "Dissertation", label: "Dissertation" },
  ];

  const submitTask = async (e) => {
    e.preventDefault();

    if (!task.targetDate) {
      toast.error("Target date required");
      return;
    }

    try {
      await OAuth2APIClient.post(
        `${API_BASE}/tasks/create`,
        {
          taskname: task.name,
          taskrequirement: task.requirement,
          taskowner: "Bester",
          taskstatus: "START",
          tasktargetdate: task.targetDate.toISOString(),
          taskcreatedate: new Date().toISOString(),
          asms: task.moduleId,
          projecthandle: task.projectHandle,
        }
      );

      toast.success("Task created");
      setTask({
        moduleId: "",
        projectHandle: "",
        name: "",
        requirement: "",
        targetDate: null,
      });
    } catch (err) {
      console.error(err);
      toast.error("Failed to create task");
    }
  };

  /* ---------------- SHA-256 Hashing ---------------- */

  const [sha256, setSha256] = useState({
    input: "",
    output: "",
    salted: null,
  });
  const hashRequestRef = useRef(0);
  const saltRequestRef = useRef(0);

  const digestSHA256 = async (data) => {
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  };

  const hashSHA256 = async (value, requestId) => {
    try {
      const hashHex = await digestSHA256(new TextEncoder().encode(value));
      if (hashRequestRef.current !== requestId) return;
      setSha256((p) => ({
        ...p,
        output: hashHex,
      }));
    } catch (err) {
      if (hashRequestRef.current === requestId) {
        console.error("SHA-256 hashing error:", err);
        toast.error("Failed to hash value");
      }
    }
  };

  const saltSHA256 = async () => {
    const requestId = ++saltRequestRef.current;
    setSha256((p) => ({ ...p, salted: null }));
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const input = new TextEncoder().encode(sha256.input);
      const data = new Uint8Array(salt.length + input.length);
      data.set(salt);
      data.set(input, salt.length);
      const hash = await digestSHA256(data);
      if (saltRequestRef.current !== requestId) return;
      const saltHex = Array.from(salt)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setSha256((p) => ({ ...p, salted: { salt: saltHex, hash } }));
    } catch (err) {
      if (saltRequestRef.current === requestId) {
        console.error("Salted SHA-256 hashing error:", err);
        toast.error("Failed to salt hash");
      }
    }
  };

  const copyHash = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard`);
    } catch (err) {
      console.error(`${label} copy error:`, err);
      toast.error(`Failed to copy ${label.toLowerCase()}`);
    }
  };

  const handleSha256Change = (e) => {
    const value = e.target.value;
    const requestId = ++hashRequestRef.current;
    saltRequestRef.current += 1;
    setSha256((p) => ({
      ...p,
      input: value,
      output: "",
      salted: null,
    }));
    if (value) {
      hashSHA256(value, requestId);
    }
  };

  /* -------------------------------------------------------
     Render
  ------------------------------------------------------- */

  return (
    <div
      className={`Font-Segoe-Small combined-quick-adds home-quick-adds ${className}`.trim()}
    >
      <div className="home-quick-add-panel">
        <div className="combined-quick-add-searches" aria-label="Search tools">
          <article className="home-search-card combined-quick-add-search-card">
            <DBSearchComponentBanner includeAI showButtonIcons actions={
      <div
        className="home-quick-add-actions combined-search-actions"
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <div className="tickerfp">
          <SectionButton
            icon={GiGiftOfKnowledge}
            label="Cyclopedia"
            active={open === "cyclopedia"}
            onClick={() => toggle("cyclopedia")}
          />
        </div>

        <div className="tickerfp">
          <SectionButton
            icon={GiSpiderWeb}
            label="Web Resource"
            active={open === "website"}
            onClick={() => toggle("website")}
          />
        </div>

        <div className="tickerfp">
          <SectionButton
            icon={MdTask}
            label="Task"
            active={open === "task"}
            onClick={() => toggle("task")}
          />
        </div>

        <div className="tickerfp">
          <SectionButton
            icon={TbBrandOauth}
            label="OAuth2.0"
            active={open === "oauth"}
            onClick={() => toggle("oauth")}
          />
        </div>

        <div className="tickerfp">
          <SectionButton
            icon={TbBrandSocketIo}
            label="WebSocket"
            active={open === "ws"}
            onClick={() => toggle("ws")}
          />
        </div>

        <div className="tickerfp">
          <SectionButton
            icon={TbHash}
            label="SHA-256"
            active={open === "sha256"}
            onClick={() => toggle("sha256")}
          />
        </div>

      </div>
            } />
          </article>
        </div>

      {open === "cyclopedia" && (
        <Card>
          <form onSubmit={submitCyclopedia} className="grid-2 cyclopedia-quick-add-form">
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <input
                placeholder="Cyclopedia Name"
                style={{ ...inputStyle, flex: '1 1 260px', width: '100%', maxWidth: '570px', boxSizing: 'border-box' }}
                value={cyclopedia.name}
                disabled={savingCyclopedia}
                onChange={(e) =>
                  setCyclopedia((p) => ({
                    ...p,
                    name: e.target.value,
                  }))
                }
                required
              />

              <input
                placeholder="Supporting URL"
                style={{ ...inputStyle, flex: '1.2075 1 313.95px', width: '100%', maxWidth: '778.8375px', boxSizing: 'border-box', background: '#FFFFFF' }}
                value={cyclopedia.url}
                disabled={savingCyclopedia}
                onChange={(e) =>
                  setCyclopedia((p) => ({
                    ...p,
                    url: e.target.value,
                  }))
                }
              />
              <div className="cyclopedia-quick-add-actions" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
                <input
                  ref={cyclopediaImageRef}
                  type="file"
                  accept="image/*"
                  aria-label="Image (optional)"
                  hidden
                  disabled={savingCyclopedia}
                  onChange={(e) => setCyclopediaImage(e.target.files[0] || null)}
                />
                <button
                  type="button"
                  disabled={savingCyclopedia}
                  onClick={() => cyclopediaImageRef.current.click()}
                  style={{ ...cyclopediaButtonStyle, width: '110px' }}
                >
                  Attach image
                </button>
                <button type="submit" disabled={savingCyclopedia}
                  style={{ ...cyclopediaButtonStyle, width: '60px' }}
                >Save</button>
              </div>
            </div>
            <Field>
              <textarea
                placeholder="Description"
                style={{ ...inputStyle, width: '100%', boxSizing: 'border-box', marginTop: '10px', borderRadius: '6px', border: '1px solid #336791' }}
                rows={3}
                value={cyclopedia.desc}
                disabled={savingCyclopedia}
                onChange={(e) =>
                  setCyclopedia((p) => ({
                    ...p,
                    desc: e.target.value,
                  }))
                }
              />
            </Field>
            {cyclopediaImage && (
              <div>
                <span>Selected: {cyclopediaImage.name}</span>{" "}
                <button
                  type="button"
                  disabled={savingCyclopedia}
                  onClick={() => {
                    setCyclopediaImage(null);
                    if (cyclopediaImageRef.current) cyclopediaImageRef.current.value = "";
                  }}
                >
                  Remove image
                </button>
              </div>
            )}
          </form>
        </Card>
      )}

      {open === "website" && (
        <Card>
          <form onSubmit={submitWebsite} className="grid-2">
            {/* <Field> */}
            <input
              placeholder="Web-based resource"
              style={{ ...inputStyle, width: '300px', marginRight: '10px' }}
              value={website.name}
              onChange={(e) =>
                setWebsite((p) => ({
                  ...p,
                  name: e.target.value,
                }))
              }
              required
            />

            <input
              placeholder="URL"
              style={{ ...inputStyle, width: '450px', marginRight: '10px' }}
              value={website.url}
              onChange={(e) =>
                setWebsite((p) => ({
                  ...p,
                  url: e.target.value,
                }))
              }
            />

            <select
              style={{ ...inputStyle, width: '120px', marginRight: '10px', height: '30.5px' }}
              value={website.cat}
              onChange={(e) =>
                setWebsite((p) => ({
                  ...p,
                  cat: e.target.value,
                }))
              }
              required
            >
              <option value="" disabled>
                Category
              </option>
              {websiteCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {/* </Field> */}

            <button type="submit"
              style={{
                marginTop: '10px',
                height: '27.5px',
                border: '1px solid #336791',
                borderRadius: '6px',
                backgroundColor: '#ffffff',
                color: '#336791',
                cursor: 'pointer',
                width: '60px'
              }}>Save</button>
          </form>
        </Card>
      )}

      {open === "task" && (
        <Card>
          <form onSubmit={submitTask} className="grid-2">


            <input
              placeholder="Task name"
              style={{ ...inputStyle, width: '410px', marginRight: '10px', marginTop: '10px', }}
              value={task.name}
              onChange={(e) =>
                setTask((p) => ({
                  ...p,
                  name: e.target.value,
                }))
              }
              required
            />


            <input
              placeholder="Task Description"
              style={{ ...inputStyle, width: '770px', marginRight: '10px' }}
              value={task.requirement}
              onChange={(e) =>
                setTask((p) => ({
                  ...p,
                  requirement: e.target.value,
                }))
              }
            />


            <select
              style={{ ...inputStyle, width: '139px', marginRight: '10px', height: '29.5px', padding: "6px 14px" }}
              value={task.moduleId}
              onChange={(e) => {
                const mod = TASK_MODULES.find(
                  (m) => m.id === e.target.value
                );
                setTask((p) => ({
                  ...p,
                  moduleId: mod.id,
                  projectHandle: mod.handle,
                }));
              }}
              required
            >
              <option value="" disabled>
                Module
              </option>
              {TASK_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <DatePicker
              selected={task.targetDate}
              onChange={(date) =>
                setTask((p) => ({ ...p, targetDate: date }))
              }
              minDate={new Date()}
              dateFormat="yyyy-MM-dd"
              className="custom-datepicker-input"
            />

            <button type="submit"
              style={{
                width: '60px',
                height: '27.5px',
                border: '1px solid #336791',
                borderRadius: '6px',
                backgroundColor: '#ffffff',
                color: '#336791',
                cursor: 'pointer',
              }}>Save
            </button>

          </form>
        </Card>
      )}

      {open === "oauth" && <Card><BearerToken /></Card>}
      {open === "ws" && <Card><WebSocketComponent /></Card>}
      {open === "sha256" && (
        <Card>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 228fr) minmax(0, 472fr) auto", gap: 12, width: "100%", maxWidth: 848 }}>
            <Field label="Input Value">
              <input
                type="text"
                placeholder="Enter text to hash"
                style={{ ...inputStyle, width: "100%", padding: "8px", boxSizing: "border-box" }}
                value={sha256.input}
                onChange={handleSha256Change}
              />
            </Field>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 14, color: "var(--home-muted, #555)" }}>SHA-256 Hash</span>
              <div
                style={{
                  ...inputStyle,
                  height: "27.5px",
                  width: "100%",
                  padding: "8px",
                  boxSizing: "border-box",
                  backgroundColor: "#f9f9f9",
                  fontFamily: "monospace",
                  fontSize: 11,
                  whiteSpace: "nowrap",
                  //overflowX: "auto",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  color: sha256.output ? "#333" : "#999",
                }}
              >
                <span>{sha256.output || "Hash digest will appear here..."}</span>
                {sha256.output && (
                  <button
                    type="button"
                    className="sha256-copy"
                    aria-label="Copy hash"
                    title="Copy hash"
                    onClick={() => copyHash(sha256.output, "Hash")}
                  >
                    <MdContentCopy aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            {sha256.output && (
              <div style={{ display: "flex", gap: 8, alignSelf: "start", marginTop: 21 }}>
                <button type="button" className="home-quick-add-button sha256-action-button" onClick={saltSHA256}>
                  Salt it
                </button>
              </div>
            )}
          </div>
          {sha256.salted && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, width: "max-content" }}>
                <span>Salted SHA-256 (salt : hash)</span>
                <div style={{
                  ...inputStyle,
                  width: "max-content",
                  padding: "8px",
                  boxSizing: "border-box",
                  backgroundColor: "#f9f9f9",
                  fontFamily: "monospace",
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  display: "flex",
                  alignItems: "center",
                }}>
                  <span style={{ color: "#ffff00", backgroundColor: "#333" }}>{sha256.salted.salt}</span>
                  <span>{" : "}{sha256.salted.hash}</span>
                  <button
                    type="button"
                    className="sha256-copy"
                    aria-label="Copy salted hash"
                    title="Copy salted hash"
                    onClick={() => copyHash(`${sha256.salted.salt} : ${sha256.salted.hash}`, "Salted hash")}
                  >
                    <MdContentCopy aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
      <ConsoleFrame />
      </div>
    </div>
  );
}