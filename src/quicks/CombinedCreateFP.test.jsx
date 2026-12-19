import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { createHash } from "crypto";
import { TextEncoder } from "util";
import CombinedCreateFP from "./CombinedCreateFP";
import OAuth2APIClient from "../oauth2/OAuth2APIClient";
import { uploadCyclopediaImage } from "../cyclopedia/CyclopediaImageUpload";
import { toast } from "react-toastify";

jest.mock("../oauth2/OAuth2APIClient", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));
jest.mock("../cyclopedia/CyclopediaImageUpload", () => ({
  uploadCyclopediaImage: jest.fn(),
}));
jest.mock("../websites/WebSiteAPIProvider", () => ({
  useWebsiteApi: () => ({ websiterootdata: [], setRefreshWebsiterootdata: jest.fn() }),
}));
jest.mock("../dbsearch/DBSearchComponentBanner", () => ({ actions }) => <div>{actions}</div>);
jest.mock("../websockets/WebSocketComponent", () => () => null);
jest.mock("../oauth2/BearerToken", () => () => null);
jest.mock("react-toastify", () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

test("places the Task button first", () => {
  render(<CombinedCreateFP />);

  const buttons = screen.getAllByRole("button");
  expect(buttons[0]).toHaveAccessibleName("Task");
});

function fillCyclopediaForm() {
  render(<CombinedCreateFP />);
  fireEvent.click(screen.getByRole("button", { name: "Cyclopedia" }));
  fireEvent.change(screen.getByPlaceholderText("Cyclopedia Name"), { target: { value: "Example" } });
  fireEvent.change(screen.getByPlaceholderText("Description"), { target: { value: "Description" } });
}

describe("quick task save", () => {
  test("saves the task name with the quick-save defaults and clears the form", async () => {
    OAuth2APIClient.post.mockResolvedValue({});
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    const form = screen.getByPlaceholderText("Task name").closest("form");
    expect(form.querySelectorAll("input")).toHaveLength(1);
    expect(form.querySelector("select")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Task name"), { target: { value: "New task" } });

    const earliest = new Date();
    earliest.setDate(earliest.getDate() + 2);
    fireEvent.click(screen.getByRole("button", { name: "Quick Save" }));
    const latest = new Date();
    latest.setDate(latest.getDate() + 2);

    await waitFor(() => expect(OAuth2APIClient.post).toHaveBeenCalledTimes(1));
    const [url, payload] = OAuth2APIClient.post.mock.calls[0];
    expect(url).toMatch(/\/tasks\/create$/);
    expect(payload).toMatchObject({
      taskname: "New task",
      taskrequirement: "TBC",
      asms: "188118",
      projecthandle: "BesterDev User Stories",
      taskowner: "Bester",
      taskstatus: "START",
    });
    expect(new Date(payload.tasktargetdate).getTime()).toBeGreaterThanOrEqual(earliest.getTime());
    expect(new Date(payload.tasktargetdate).getTime()).toBeLessThanOrEqual(latest.getTime());
    await waitFor(() => expect(screen.getByPlaceholderText("Task name")).toHaveValue(""));
    expect(toast.success).toHaveBeenCalledWith("Task created");
  });

  test("requires a non-blank task name", () => {
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    fireEvent.change(screen.getByPlaceholderText("Task name"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Quick Save" }));

    expect(OAuth2APIClient.post).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Task name required");
  });

  test("retains the task name and reports a failed save", async () => {
    OAuth2APIClient.post.mockRejectedValue(new Error("Create failed"));
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    fireEvent.change(screen.getByPlaceholderText("Task name"), { target: { value: "New task" } });
    fireEvent.click(screen.getByRole("button", { name: "Quick Save" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to create task"));
    expect(screen.getByPlaceholderText("Task name")).toHaveValue("New task");
    consoleError.mockRestore();
  });

  test("submits the quick-save form", async () => {
    OAuth2APIClient.post.mockResolvedValue({});
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    const name = screen.getByPlaceholderText("Task name");
    fireEvent.change(name, { target: { value: "New task" } });
    fireEvent.submit(name.closest("form"));
    await waitFor(() => expect(name).toHaveValue(""));
    expect(OAuth2APIClient.post.mock.calls[0][1]).toMatchObject({
      taskname: "New task",
      taskrequirement: "TBC",
    });
  });
});

describe("SHA-256 salting", () => {
  let originalCrypto;
  let originalTextEncoder;
  let originalClipboard;
  let digest;
  let writeText;
  let randomByte;

  beforeEach(() => {
    originalCrypto = Object.getOwnPropertyDescriptor(global, "crypto");
    originalTextEncoder = Object.getOwnPropertyDescriptor(global, "TextEncoder");
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    randomByte = 1;
    digest = jest.fn(async (_algorithm, bytes) =>
      createHash("sha256").update(Buffer.from(bytes)).digest()
    );
    Object.defineProperty(global, "crypto", {
      configurable: true,
      value: {
        subtle: { digest },
        getRandomValues: (bytes) => bytes.fill(randomByte++),
      },
    });
    Object.defineProperty(global, "TextEncoder", { configurable: true, value: TextEncoder });
  });

  afterEach(() => {
    if (originalCrypto) Object.defineProperty(global, "crypto", originalCrypto);
    else delete global.crypto;
    if (originalTextEncoder) Object.defineProperty(global, "TextEncoder", originalTextEncoder);
    else delete global.TextEncoder;
    if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
    else delete navigator.clipboard;
  });

  test("displays a fresh salt and the hash of salt bytes followed by the input", async () => {
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "SHA-256" }));
    fireEvent.change(screen.getByPlaceholderText("Enter text to hash"), { target: { value: "abc" } });
    const saltButton = await screen.findByRole("button", { name: "Salt it" });
    const copyButton = screen.getByRole("button", { name: "Copy hash" });
    expect(copyButton.parentElement).toHaveTextContent(createHash("sha256").update("abc").digest("hex"));
    fireEvent.click(copyButton);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(createHash("sha256").update("abc").digest("hex")));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Hash copied to clipboard"));
    fireEvent.click(saltButton);

    const salt = "01".repeat(16);
    const hash = createHash("sha256").update(Buffer.concat([Buffer.alloc(16, 1), Buffer.from("abc")])).digest("hex");
    const saltText = await screen.findByText(salt);
    expect(saltText).toHaveStyle({ color: "#ffff00" });
    expect(saltText.parentElement).toHaveStyle({ whiteSpace: "nowrap", width: "max-content" });
    expect(screen.getByText(new RegExp(hash))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy salted hash" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${salt} : ${hash}`));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Salted hash copied to clipboard"));

    fireEvent.click(screen.getByRole("button", { name: "Salt it" }));
    expect(await screen.findByText("02".repeat(16))).toBeInTheDocument();
    expect(screen.queryByText(salt)).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Enter text to hash"), { target: { value: "new" } });
    expect(screen.queryByText("02".repeat(16))).not.toBeInTheDocument();
  });

  test("reports a clipboard failure when copying the salted hash", async () => {
    writeText.mockRejectedValue(new Error("Clipboard unavailable"));
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "SHA-256" }));
    fireEvent.change(screen.getByPlaceholderText("Enter text to hash"), { target: { value: "abc" } });
    fireEvent.click(await screen.findByRole("button", { name: "Salt it" }));
    fireEvent.click(await screen.findByRole("button", { name: "Copy salted hash" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to copy salted hash"));
    expect(toast.success).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  test("discards a salted result if the input changes while hashing", async () => {
    render(<CombinedCreateFP />);
    fireEvent.click(screen.getByRole("button", { name: "SHA-256" }));
    const input = screen.getByPlaceholderText("Enter text to hash");
    fireEvent.change(input, { target: { value: "abc" } });
    const button = await screen.findByRole("button", { name: "Salt it" });

    let finishSalt;
    digest.mockImplementationOnce(() => new Promise((resolve) => { finishSalt = resolve; }));
    fireEvent.click(button);
    fireEvent.change(input, { target: { value: "new" } });
    await act(async () => finishSalt(new Uint8Array(32).buffer));

    expect(screen.queryByText("Salted SHA-256 (salt : hash)")).not.toBeInTheDocument();
    expect(await screen.findByText(createHash("sha256").update("new").digest("hex"))).toBeInTheDocument();
  });
});

test("opens the image picker from the attach image button", () => {
  fillCyclopediaForm();
  const input = screen.getByLabelText("Image (optional)");
  const openPicker = jest.spyOn(input, "click").mockImplementation(() => {});
  const chooseButton = screen.getByRole("button", { name: "Attach image" });

  expect(chooseButton.nextElementSibling).toBe(screen.getByRole("button", { name: "Save" }));
  fireEvent.click(chooseButton);

  expect(openPicker).toHaveBeenCalledTimes(1);
  expect(OAuth2APIClient.post).not.toHaveBeenCalled();
});

test("uploads the selected image after creating an entry and clears the form", async () => {
  OAuth2APIClient.post.mockResolvedValue({ data: { cyclopediaId: 42 } });
  uploadCyclopediaImage.mockResolvedValue({ status: 200 });
  fillCyclopediaForm();
  const image = new File(["image"], "example.png", { type: "image/png" });
  const input = screen.getByLabelText(/Image \(optional\)/);
  fireEvent.change(input, { target: { files: [image] } });

  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(uploadCyclopediaImage).toHaveBeenCalledWith(image, 42, "Example"));
  await waitFor(() => expect(screen.getByPlaceholderText("Cyclopedia Name")).toHaveValue(""));
  expect(screen.queryByText("Selected: example.png")).not.toBeInTheDocument();
  expect(input.value).toBe("");
  expect(toast.success).toHaveBeenCalledWith("Cyclopedia entry saved with an image");
});

test("warns when an entry is created but its image cannot be uploaded", async () => {
  OAuth2APIClient.post.mockResolvedValue({ data: { id: 42 } });
  uploadCyclopediaImage.mockRejectedValue(new Error("Upload failed"));
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  fillCyclopediaForm();
  fireEvent.change(screen.getByLabelText(/Image \(optional\)/), {
    target: { files: [new File(["image"], "example.png", { type: "image/png" })] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(toast.warning).toHaveBeenCalledWith(
    "Cyclopedia entry saved, but its image could not be uploaded"
  ));
  expect(toast.error).not.toHaveBeenCalled();
  consoleError.mockRestore();
});

test("warns when the API does not provide an ID for the selected image", async () => {
  OAuth2APIClient.post.mockResolvedValue({ data: {} });
  fillCyclopediaForm();
  fireEvent.change(screen.getByLabelText(/Image \(optional\)/), {
    target: { files: [new File(["image"], "example.png", { type: "image/png" })] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(toast.warning).toHaveBeenCalledWith(
    "Cyclopedia entry saved, but the API did not return its ID for image upload"
  ));
  expect(uploadCyclopediaImage).not.toHaveBeenCalled();
});

test("keeps the form and image when creating the entry fails", async () => {
  OAuth2APIClient.post.mockRejectedValue(new Error("Create failed"));
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  fillCyclopediaForm();
  fireEvent.change(screen.getByLabelText(/Image \(optional\)/), {
    target: { files: [new File(["image"], "example.png", { type: "image/png" })] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to save cyclopedia entry"));
  expect(screen.getByPlaceholderText("Cyclopedia Name")).toHaveValue("Example");
  expect(screen.getByText("Selected: example.png")).toBeInTheDocument();
  expect(uploadCyclopediaImage).not.toHaveBeenCalled();
  consoleError.mockRestore();
});

test("creates an entry without uploading when no image is selected", async () => {
  OAuth2APIClient.post.mockResolvedValue({ data: { cyclopediaId: 42 } });
  fillCyclopediaForm();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cyclopedia entry saved"));
  expect(uploadCyclopediaImage).not.toHaveBeenCalled();
});

test("keeps the selection when reopening the form and allows removing it", async () => {
  OAuth2APIClient.post.mockResolvedValue({ data: { cyclopediaId: 42 } });
  fillCyclopediaForm();
  fireEvent.change(screen.getByLabelText(/Image \(optional\)/), {
    target: { files: [new File(["image"], "example.png", { type: "image/png" })] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Cyclopedia" }));
  fireEvent.click(screen.getByRole("button", { name: "Cyclopedia" }));
  expect(screen.getByText("Selected: example.png")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Remove image" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cyclopedia entry saved"));
  expect(uploadCyclopediaImage).not.toHaveBeenCalled();
});
