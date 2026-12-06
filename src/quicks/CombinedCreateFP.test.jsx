import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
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
jest.mock("../consolelogs/ConsoleFrame", () => () => null);
jest.mock("../websockets/WebSocketComponent", () => () => null);
jest.mock("../oauth2/BearerToken", () => () => null);
jest.mock("react-toastify", () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

function fillCyclopediaForm() {
  render(<CombinedCreateFP />);
  fireEvent.click(screen.getByRole("button", { name: "Cyclopedia" }));
  fireEvent.change(screen.getByPlaceholderText("Cyclopedia Name"), { target: { value: "Example" } });
  fireEvent.change(screen.getByPlaceholderText("Description"), { target: { value: "Description" } });
}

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
