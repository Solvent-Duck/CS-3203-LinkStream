"use client";

import { useState, useEffect, useCallback } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/lib/auth-context";
import {
  type Link,
  getLinks,
  getMyTags,
  createLink,
  updateLink,
  deleteLink,
  ApiError,
  API_BASE,
} from "@/app/lib/api";
import { loginUrlForCurrentPage } from "@/app/lib/next-path";
import { cleanUserText } from "@/app/lib/safe-text";
import LabelSuggestions from "@/app/components/LabelSuggestions";
import LabelErrors from "@/app/components/LabelErrors";
import { labelErrors, parseLabels } from "@/app/lib/custom-labels";

export default function LinkDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [links, setLinks] = useState<Link[]>([]);
  const [search, setSearch] = useState("");
  const [myLabels, setMyLabels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showBrowserTip, setShowBrowserTip] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  // Set when an unknown go/ shortcut redirected here (?search=...&notFound=true).
  const [missingSlug, setMissingSlug] = useState<string | null>(null);

  // Create form state
  const [newSlug, setNewSlug] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [customLabels, setCustomLabels] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editSlug, setEditSlug] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTags, setEditTags] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push(loginUrlForCurrentPage());
    }
  }, [authLoading, user, router]);

  // Read the redirect fallback query once on load. window.location is used
  // instead of useSearchParams so the page can stay statically rendered.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = cleanUserText(params.get("search") ?? "", 64);
    if (!slug) return;
    queueMicrotask(() => {
      setSearch(slug);
      if (params.get("notFound") === "true") setMissingSlug(slug);
    });
  }, []);

  function createMissingShortcut() {
    if (!missingSlug) return;
    setNewSlug(missingSlug);
    setShowCreate(true);
    setMissingSlug(null);
  }

  const resourceSearch = useCallback(async (query?: string) => {
    setLoading(true);
    try {
      const data = await getLinks(query ? { query } : undefined);
      setLinks(data);
    } catch {
      setError("Failed to load links");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    // resourceSearch sets loading immediately. Run it after this effect so the
    // update is not a synchronous setState in the effect body.
    queueMicrotask(() => {
      void resourceSearch();
    });
  }, [user, resourceSearch]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (user) resourceSearch(search || undefined);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, user, resourceSearch]);

  // Automatically refresh click counts when returning to the dashboard tab
  useEffect(() => {
    function onFocus() {
      if (user) resourceSearch(search || undefined);
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user, search, resourceSearch]);

  function getRedirectUrl(link: Link) {
    if (link.team?.slug) {
      return `${API_BASE}/go/${link.team.slug}/${link.slug}`;
    }
    return `${API_BASE}/go/${link.slug}`;
  }

  async function handleCopy(link: Link) {
    try {
      await navigator.clipboard.writeText(`go/${link.slug}`);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback if clipboard API restricted
      const textArea = document.createElement("textarea");
      textArea.value = `go/${link.slug}`;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  }

  // CustomLabels: check labels while typing
  const createLabelErrors = labelErrors(customLabels);
  const editLabelErrors = labelErrors(editTags);

  // CustomLabels: load the user's exisiting labels for suggestions
  async function loadMyLabels() {
    try {
      const tags = await getMyTags();
      setMyLabels(tags.map((tag) => tag.name));
    } catch {
      setMyLabels([]);
    }
  }

  async function handleLinkCreation(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      await createLink({
        slug: newSlug,
        destinationUrl: newUrl,
        title: newTitle,
        description: newDescription || undefined,
        tags: customLabels ? parseLabels(customLabels) : undefined,
      });
      setNewSlug("");
      setNewUrl("");
      setNewTitle("");
      setNewDescription("");
      setCustomLabels("");
      setShowCreate(false);
      resourceSearch();
    } catch (err) {
      if (err instanceof ApiError) {
        const data = err.data as {
          error?: string;
          errors?: { message: string }[];
        };
        setError(
          data?.error || data?.errors?.[0]?.message || "Failed to create link"
        );
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteLink(id);
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      const data = err instanceof ApiError ? (err.data as { error?: string }) : null;
      setError(data?.error || "Failed to delete link");
    }
  }

  function startEditing(link: Link) {
    void loadMyLabels();
    setEditingId(link.id);
    setEditSlug(link.slug);
    setEditUrl(link.destinationUrl);
    setEditTitle(link.title);
    setEditDescription(link.description || "");
    setEditTags(link.tags.map((tag) => tag.name).join(", "));
    setError("");
  }

  function stopEditing() {
    setEditingId(null);
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (editingId === null) return;

    setSaving(true);
    setError("");
    try {
      const updatedLink = await updateLink(editingId, {
        slug: editSlug,
        destinationUrl: editUrl,
        title: editTitle,
        // An empty string clears the description on the server.
        description: editDescription,
        // Same parsing as the create form: skips the empty entry a trailing
        // comma leaves (picking a suggestion adds one). Empty input clears labels.
        tags: parseLabels(editTags),
      });
      setLinks((previous) =>
        previous.map((link) => (link.id === updatedLink.id ? updatedLink : link))
      );
      stopEditing();
    } catch (err) {
      if (err instanceof ApiError) {
        const data = err.data as { error?: string; errors?: { message: string }[] };
        setError(data?.error || data?.errors?.[0]?.message || "Failed to update link");
      } else {
        setError("Failed to update link");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  if (authLoading || !user) {
    return (
      <div className="dashboard-loading">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="container dashboard-header-inner">
          <NextLink className="brand" href="/">
            <span className="brand-mark" aria-hidden="true">
              <span></span>
              <span></span>
            </span>
            <span>
              link<span className="brand-accent">stream</span>
              <sup>&reg;</sup>
            </span>
          </NextLink>
          <div className="dashboard-user">
            <span className="dashboard-avatar">
              {user.initials}
            </span>
            <span className="dashboard-name">{user.fullName || user.email}</span>
            <button onClick={handleLogout} className="dashboard-logout">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="container dashboard-main">
        <div className="dashboard-top">
          <div>
            <h1>Link Dashboard</h1>
            <p className="dashboard-subtitle">
              Manage your team&apos;s shortcuts
            </p>
          </div>
          <button
            className="button button-primary"
            onClick={() => {
              if (!showCreate) void loadMyLabels();
              setShowCreate(!showCreate);
            }}
          >
            {showCreate ? "Cancel" : "\uFF0B New link"}
          </button>
        </div>

        <div className="browser-tip-card">
          <div
            className="browser-tip-header"
            onClick={() => setShowBrowserTip(!showBrowserTip)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowBrowserTip(!showBrowserTip);
              }
            }}
          >
            <div className="browser-tip-title">
              <span className="browser-tip-badge">Pro-tip</span>
              <span>
                Enable <code>go/&lt;keyword&gt;</code> in your browser omnibox
              </span>
            </div>
            <button
              type="button"
              className="browser-tip-toggle"
              aria-expanded={showBrowserTip}
            >
              {showBrowserTip ? "Hide guide ▲" : "Browser setup guide ▼"}
            </button>
          </div>
          {showBrowserTip && (
            <div className="browser-tip-content">
              <p>
                Type shortcuts like <code>go/roadmap</code> straight into your
                browser search bar:
              </p>
              <ol>
                <li>
                  Open Chrome, Edge, or Brave{" "}
                  <strong>
                    Settings &rarr; Search engine &rarr; Manage search engines
                    and site search
                  </strong>
                  .
                </li>
                <li>
                  Under <strong>Site search</strong>, click{" "}
                  <strong>Add</strong>:
                  <ul>
                    <li>
                      <strong>Name:</strong> LinkStream
                    </li>
                    <li>
                      <strong>Shortcut:</strong> <code>go</code>
                    </li>
                    <li>
                      <strong>URL:</strong> <code>{API_BASE}/go/%s</code>
                    </li>
                  </ul>
                </li>
                <li>
                  Type <code>go roadmap</code> in your address bar and hit
                  Enter!
                </li>
              </ol>
            </div>
          )}
        </div>

        {error && (
          <div className="auth-error" style={{ marginBottom: 20 }}>
            {error}
            <button
              onClick={() => setError("")}
              style={{
                marginLeft: 12,
                background: "none",
                border: "none",
                color: "inherit",
                fontWeight: 800,
              }}
            >
              &times;
            </button>
          </div>
        )}

        {showCreate && (
          <div className="create-form-card">
            <h2>Link Creation Function</h2>
            <form onSubmit={handleLinkCreation}>
              <div className="create-form-grid">
                <div>
                  <label htmlFor="new-slug">Shortcut slug</label>
                  <div className="shortcut-field">
                    <span>go/</span>
                    <input
                      id="new-slug"
                      type="text"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      placeholder="your-shortcut"
                      pattern="[a-zA-Z0-9_\/\-]+"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="new-url">Destination URL</label>
                  <input
                    id="new-url"
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://..."
                    required
                  />
                </div>
                <div>
                  <label htmlFor="new-title">Title</label>
                  <input
                    id="new-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Product Roadmap"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="new-tags">Custom Labels (comma separated)</label>
                  <input
                    id="new-tags"
                    type="text"
                    value={customLabels}
                    onChange={(e) => setCustomLabels(e.target.value)}
                    placeholder="planning, product"
                  />
                  <LabelSuggestions value = {customLabels} labels={myLabels}
                    onChange={setCustomLabels} />
                    <LabelErrors errors = {createLabelErrors} />
                </div>
              </div>
              <div>
                <label htmlFor="new-desc">Description (optional)</label>
                <input
                  id="new-desc"
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="A short description"
                />
              </div>
              <button
                className="button button-primary"
                type="submit"
                disabled={creating || createLabelErrors.length > 0}
                style={{ marginTop: 16 }}
              >
                {creating ? "Creating..." : "Create link"}
              </button>
            </form>
          </div>
        )}

        {editingId !== null && (
          <div className="create-form-card">
            <h2>Link Dashboard: Edit link</h2>
            <form onSubmit={handleUpdate}>
              <div className="create-form-grid">
                <div>
                  <label htmlFor="edit-slug">Shortcut slug</label>
                  <div className="shortcut-field">
                    <span>go/</span>
                    <input id="edit-slug" type="text" value={editSlug} onChange={(e) => setEditSlug(e.target.value)} pattern="[a-zA-Z0-9_\/\-]+" required />
                  </div>
                </div>
                <div>
                  <label htmlFor="edit-url">Destination URL</label>
                  <input id="edit-url" type="url" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="edit-title">Title</label>
                  <input id="edit-title" type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="edit-tags">Custom Labels (comma separated)</label>
                  <input id="edit-tags" type="text" value={editTags} onChange={(e) => setEditTags(e.target.value)} />
                  <LabelSuggestions value={editTags} labels={myLabels}
                    onChange={setEditTags} />
                    <LabelErrors errors = {editLabelErrors} />
                </div>
              </div>
              <div>
                <label htmlFor="edit-desc">Description (optional)</label>
                <input id="edit-desc" type="text" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
              </div>
              <button className="button button-primary" type="submit" disabled={saving || editLabelErrors.length > 0} style={{ marginTop: 16 }}>
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button className="button" type="button" onClick={stopEditing} style={{ marginTop: 16, marginLeft: 8 }}>
                Cancel
              </button>
            </form>
          </div>
        )}

        {missingSlug && (
          <div className="browser-tip-card missing-shortcut" role="status">
            <span className="browser-tip-title">
              <code>go/{missingSlug}</code> doesn&apos;t exist yet.
            </span>
            <button
              type="button"
              className="browser-tip-toggle"
              onClick={createMissingShortcut}
            >
              Create it
            </button>
          </div>
        )}

        <div className="dashboard-search">
          <span className="search-symbol">&#x2315;</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(cleanUserText(e.target.value))}
            aria-label="Resource Search"
            placeholder="Search resources, labels, or URLs..."
          />
        </div>

        {loading ? (
          <p className="dashboard-empty">Loading links...</p>
        ) : links.length === 0 ? (
          <p className="dashboard-empty">
            {search
              ? "No links match your search."
              : "No links yet. Create your first shortcut!"}
          </p>
        ) : (
          <div className="links-list">
            {links.map((link) => {
              const redirectUrl = getRedirectUrl(link);
              const isCopied = copiedId === link.id;

              return (
                <div key={link.id} className="link-card">
                  <div className="link-card-main">
                    <div className="link-card-icon">&#x25C8;</div>
                    <div className="link-card-info">
                      <div className="link-card-title-row">
                        <a
                          href={redirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-title-link"
                          title="Open via LinkStream redirect"
                        >
                          <strong>{cleanUserText(link.title)}</strong>
                        </a>
                      </div>

                      <div className="link-card-slug-row">
                        <span className="link-card-slug">go/{cleanUserText(link.slug)}</span>
                        <button
                          type="button"
                          className={`link-copy-btn ${isCopied ? "copied" : ""}`}
                          onClick={() => handleCopy(link)}
                          title="Copy go/ shortcut to clipboard"
                        >
                          {isCopied ? "✓ Copied!" : "⧉ Copy go/"}
                        </button>
                        <a
                          href={redirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-visit-btn"
                          title="Open shortcut destination via LinkStream redirect"
                        >
                          Visit ↗
                        </a>
                      </div>

                      <a
                        href={link.destinationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-card-url"
                        title={link.destinationUrl}
                      >
                        {cleanUserText(link.destinationUrl)}
                      </a>

                      {link.description && (
                        <p className="link-card-desc">{cleanUserText(link.description)}</p>
                      )}
                    </div>
                    <div className="link-card-meta">
                      <span
                        className="link-card-clicks"
                        title="Total clicks recorded"
                      >
                        {link.clickCount}{" "}
                        {link.clickCount === 1 ? "click" : "clicks"}
                      </span>
                      {link.tags.length > 0 && (
                        <div className="link-card-tags">
                          {link.tags.map((tag) => (
                            <span key={tag.id} className="link-tag">
                              {cleanUserText(tag.name)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {link.userId === user.id && (
                      <>
                        <button
                          type="button"
                          className="link-edit"
                          onClick={() => startEditing(link)}
                        >
                          Edit
                        </button>
                        <button
                          className="link-delete"
                          onClick={() => handleDelete(link.id)}
                          title="Delete link"
                        >
                          &times;
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
