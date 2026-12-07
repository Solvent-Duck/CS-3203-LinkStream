import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LinkDashboard from "../app/dashboard/page";
import type { Link } from "@/app/lib/api";

const api = vi.hoisted(() => ({
  getLinks: vi.fn(),
  getMyTags: vi.fn(),
  createLink: vi.fn(),
  updateLink: vi.fn(),
  deleteLink: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/lib/auth-context", () => ({
  useAuth: () => ({
    user: { id: 1, fullName: "Ada Lovelace", email: "ada@example.com", initials: "AL" },
    loading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/app/lib/api", () => ({
  ...api,
  API_BASE: "http://localhost:3333",
  ApiError: class ApiError extends Error {},
}));

const createdLink: Link = {
  id: 7,
  slug: "product-roadmap",
  destinationUrl: "https://example.com/roadmap",
  title: "Product roadmap",
  description: "Quarterly priorities",
  teamId: null,
  userId: 1,
  clickCount: 4,
  healthStatus: "healthy",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
  team: null,
  tags: [{ id: 2, name: "planning" }],
};

describe("LinkDashboard", () => {
  beforeEach(() => {
    api.getLinks.mockReset();
    api.createLink.mockReset();
    api.updateLink.mockReset();
    api.deleteLink.mockReset();
    api.getMyTags.mockReset();
    api.getMyTags.mockResolvedValue([]);
  });

  afterEach(cleanup);
  
  it("suggests my existing labels while typing and fills one in", async () => {
    api.getLinks.mockResolvedValue([]);
    api.getMyTags.mockResolvedValue([
      { id: 1, name: "kubernetes", linkCount: 3 },
      { id: 2, name: "planning", linkCount: 1 },
    ]);

    render(<LinkDashboard />);
    fireEvent.click(await screen.findByRole("button", { name: /new link/i }));
    await waitFor(() => expect(api.getMyTags).toHaveBeenCalled());

    const input = screen.getByLabelText("Custom Labels (comma separated)") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "planning, ku" } });
    fireEvent.click(await screen.findByRole("button", { name: "kubernetes" }));

    expect(input.value).toBe("planning, kubernetes, ");
  });

  it("saves an edit after picking a suggested label", async () => {
    api.getLinks.mockResolvedValue([createdLink]);
    api.getMyTags.mockResolvedValue([{ id: 3, name: "kubernetes", linkCount: 1 }]);
    api.updateLink.mockResolvedValue(createdLink);

    render(<LinkDashboard />);
    await screen.findByText("Product roadmap");

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Custom Labels (comma separated)"), {
      target: { value: "planning, ku" },
    });
    fireEvent.click(await screen.findByRole("button", { name: "kubernetes" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    // The suggestion leaves a trailing comma; it must not become an empty label.
    await waitFor(() =>
      expect(api.updateLink).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ tags: ["planning", "kubernetes"] })
      )
    );
  });

  it("shows label errors while typing and blocks Create link", async () => {
    api.getLinks.mockResolvedValue([]);

    render(<LinkDashboard />);
    fireEvent.click(await screen.findByRole("button", { name: /new link/i }));
    fireEvent.change(screen.getByLabelText("Custom Labels (comma separated)"), {
      target: { value: "a, planning" },
    });

    expect(screen.getByRole("alert").textContent).toContain('"a" is too short');
    expect((screen.getByRole("button", { name: "Create link" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Custom Labels (comma separated)"), {
      target: { value: "ab, planning" },
    });

    expect(screen.queryByRole("alert")).toBeNull();
    expect((screen.getByRole("button", { name: "Create link" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("creates, displays, and edits a dashboard link", async () => {
    let links: Link[] = [];
    api.getLinks.mockImplementation(async () => links);
    api.createLink.mockImplementation(async () => {
      links = [createdLink];
      return createdLink;
    });

    const updatedLink = {
      ...createdLink,
      title: "FY26 roadmap",
      destinationUrl: "https://example.com/fy26-roadmap",
    };
    api.updateLink.mockImplementation(async () => {
      links = [updatedLink];
      return updatedLink;
    });

    render(<LinkDashboard />);
    await screen.findByText("No links yet. Create your first shortcut!");

    fireEvent.click(screen.getByRole("button", { name: /new link/i }));
    fireEvent.change(screen.getByLabelText("Shortcut slug"), { target: { value: createdLink.slug } });
    fireEvent.change(screen.getByLabelText("Destination URL"), { target: { value: createdLink.destinationUrl } });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: createdLink.title } });
    fireEvent.change(screen.getByLabelText("Description (optional)"), { target: { value: createdLink.description } });
    fireEvent.change(screen.getByLabelText("Custom Labels (comma separated)"), { target: { value: "planning" } });
    fireEvent.click(screen.getByRole("button", { name: "Create link" }));

    await screen.findByText("Product roadmap");
    expect(api.createLink).toHaveBeenCalledWith({
      slug: "product-roadmap",
      destinationUrl: "https://example.com/roadmap",
      title: "Product roadmap",
      description: "Quarterly priorities",
      tags: ["planning"],
    });
    expect(screen.getByText("go/product-roadmap")).toBeTruthy();
    expect(screen.getByText("Quarterly priorities")).toBeTruthy();
    expect(screen.getByText("planning")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByRole("heading", { name: "Link Dashboard: Edit link" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: updatedLink.title } });
    fireEvent.change(screen.getByLabelText("Destination URL"), { target: { value: updatedLink.destinationUrl } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await screen.findByText("FY26 roadmap");
    expect(api.updateLink).toHaveBeenCalledWith(7, expect.objectContaining({
      title: "FY26 roadmap",
      destinationUrl: "https://example.com/fy26-roadmap",
    }));
    await waitFor(() => expect(screen.queryByText("Product roadmap")).toBeNull());
  });

  it("shows Edit and Delete only on the signed-in user's own links", async () => {
    const otherLink: Link = { ...createdLink, id: 8, slug: "someone-else", title: "Not mine", userId: 2 };
    api.getLinks.mockResolvedValue([createdLink, otherLink]);

    render(<LinkDashboard />);
    await screen.findByText("Not mine");

    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByTitle("Delete link")).toHaveLength(1);
  });

  it("sends an empty description so the server clears it", async () => {
    let links: Link[] = [createdLink];
    api.getLinks.mockImplementation(async () => links);
    api.updateLink.mockImplementation(async () => {
      links = [{ ...createdLink, description: null }];
      return links[0];
    });

    render(<LinkDashboard />);
    await screen.findByText("Quarterly priorities");

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Description (optional)"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(screen.queryByText("Quarterly priorities")).toBeNull());
    expect(api.updateLink).toHaveBeenCalledWith(7, expect.objectContaining({ description: "" }));
  });

  it("offers to create an unknown shortcut after a not-found redirect", async () => {
    window.history.replaceState(null, "", "/dashboard?search=new-docs&notFound=true");
    api.getLinks.mockResolvedValue([]);

    render(<LinkDashboard />);
    await screen.findByText(/doesn.t exist yet/);
    expect((screen.getByLabelText("Resource Search") as HTMLInputElement).value).toBe("new-docs");

    fireEvent.click(screen.getByRole("button", { name: "Create it" }));
    expect((screen.getByLabelText("Shortcut slug") as HTMLInputElement).value).toBe("new-docs");
    window.history.replaceState(null, "", "/");
  });

  it("labels the new link button with a plus sign, not an HTML entity", async () => {
    api.getLinks.mockResolvedValue([]);
    render(<LinkDashboard />);

    const button = await screen.findByRole("button", { name: /new link/i });
    expect(button.textContent).toBe("\uFF0B New link");
  });

  it("renders script-shaped link content as safe text instead of HTML", async () => {
    const hostileTitle = '<img src=x onerror="window.__xss = true">';
    api.getLinks.mockResolvedValue([{ ...createdLink, title: hostileTitle }]);

    render(<LinkDashboard />);

    await screen.findByText(hostileTitle);
    expect(document.querySelector("img")).toBeNull();
    expect((window as typeof window & { __xss?: boolean }).__xss).toBeUndefined();
  });
});
