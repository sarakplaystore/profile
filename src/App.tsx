import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Filters, Profile, Status, Toast, ViewMode } from "./types";
import { seedProfiles } from "./data/seed";
import { usePersistentState } from "./lib/usePersistentState";
import { cx, downloadJson, sortProfiles, uid } from "./lib/utils";
import { ProfileCard } from "./components/ProfileCard";
import { ProfileRow } from "./components/ProfileRow";
import { ProfileDrawer } from "./components/ProfileDrawer";
import { ProfileForm, type FormValues } from "./components/ProfileForm";
import { Modal } from "./components/Modal";
import { Toasts } from "./components/Toasts";
import {
  CheckIcon,
  DownloadIcon,
  GridIcon,
  LayersIcon,
  ListIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  SlidersIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
} from "./components/Icons";

const DEFAULT_FILTERS: Filters = {
  tab: "all",
  query: "",
  department: "all",
  status: "any",
  sort: "recent",
};

const TAB_META = [
  { id: "all", label: "All profiles", icon: UsersIcon },
  { id: "favorites", label: "Pinned", icon: StarIcon },
  { id: "active", label: "Online", icon: CheckIcon },
] as const;

export default function App() {
  const [profiles, setProfiles] = usePersistentState<Profile[]>("profiles", seedProfiles);
  const [filters, setFilters] = usePersistentState<Filters>("filters", DEFAULT_FILTERS);
  const [view, setView] = usePersistentState<ViewMode>("view", "grid");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Profile | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const notify = useCallback(
    (message: string, kind: Toast["kind"] = "success", action?: Toast["action"]) => {
      setToasts((prev) => [...prev.slice(-3), { id: uid(), kind, message, action }]);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* ---------- derived data ---------- */

  const stats = useMemo(
    () => ({
      total: profiles.length,
      active: profiles.filter((p) => p.status === "active").length,
      pinned: profiles.filter((p) => p.favorite).length,
      departments: new Set(profiles.map((p) => p.department)).size,
    }),
    [profiles],
  );

  const departmentCounts = useMemo(() => {
    const map = new Map<string, number>();
    profiles.forEach((p) => map.set(p.department, (map.get(p.department) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [profiles]);

  const visible = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const filtered = profiles.filter((p) => {
      if (filters.tab === "favorites" && !p.favorite) return false;
      if (filters.tab === "active" && p.status !== "active") return false;
      if (filters.department !== "all" && p.department !== filters.department) return false;
      if (filters.status !== "any" && p.status !== filters.status) return false;
      if (!q) return true;
      const haystack = [
        p.name,
        p.role,
        p.email,
        p.department,
        p.location,
        p.bio,
        p.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
    const sorted = sortProfiles(filtered, filters.sort);
    if (filters.sort === "recent") {
      sorted.sort((a, b) => Number(b.favorite) - Number(a.favorite));
    }
    return sorted;
  }, [profiles, filters]);

  const detail = useMemo(
    () => profiles.find((p) => p.id === detailId) ?? null,
    [profiles, detailId],
  );

  const hasFilters =
    filters.query.trim() !== "" ||
    filters.department !== "all" ||
    filters.status !== "any" ||
    filters.tab !== "all";

  /* ---------- actions ---------- */

  const patchFilters = (patch: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...patch }));

  const toggleFavorite = (profile: Profile) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === profile.id ? { ...p, favorite: !p.favorite, updatedAt: new Date().toISOString() } : p,
      ),
    );
    notify(profile.favorite ? `${profile.name} unpinned` : `${profile.name} pinned`, "info");
  };

  const handleCreate = (values: FormValues) => {
    const now = new Date().toISOString();
    const profile: Profile = {
      id: uid(),
      name: values.name.trim(),
      role: values.role.trim(),
      department: values.department,
      email: values.email.trim(),
      phone: values.phone.trim(),
      location: values.location.trim(),
      bio: values.bio.trim(),
      tags: parseTags(values.tagsText),
      status: values.status,
      avatar: values.avatar,
      favorite: false,
      socials: {
        github: values.socials.github.trim() || undefined,
        linkedin: values.socials.linkedin.trim() || undefined,
        website: values.socials.website.trim() || undefined,
      },
      createdAt: now,
      updatedAt: now,
    };
    setProfiles((prev) => [profile, ...prev]);
    setCreating(false);
    notify(`${profile.name} added to the directory`);
  };

  const handleUpdate = (values: FormValues) => {
    if (!editing) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === editing.id
          ? {
              ...p,
              name: values.name.trim(),
              role: values.role.trim(),
              department: values.department,
              email: values.email.trim(),
              phone: values.phone.trim(),
              location: values.location.trim(),
              bio: values.bio.trim(),
              tags: parseTags(values.tagsText),
              status: values.status,
              avatar: values.avatar,
              socials: {
                github: values.socials.github.trim() || undefined,
                linkedin: values.socials.linkedin.trim() || undefined,
                website: values.socials.website.trim() || undefined,
              },
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
    notify(`${values.name.trim()} updated`);
    setEditing(null);
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    const removed = confirmDelete;
    const index = profiles.findIndex((p) => p.id === removed.id);
    setProfiles((prev) => prev.filter((p) => p.id !== removed.id));
    setConfirmDelete(null);
    if (detailId === removed.id) setDetailId(null);
    notify(`${removed.name} deleted`, "error", {
      label: "Undo",
      run: () => {
        setProfiles((prev) =>
          prev.some((p) => p.id === removed.id)
            ? prev
            : [...prev.slice(0, index), removed, ...prev.slice(index)],
        );
        notify(`${removed.name} restored`, "success");
      },
    });
  };

  const copyEmail = async (profile: Profile) => {
    try {
      await navigator.clipboard.writeText(profile.email);
      notify("Email copied to clipboard");
    } catch {
      notify("Clipboard unavailable — copy the address manually", "error");
    }
  };

  const exportData = () => {
    downloadJson(`profiles-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      profiles,
    });
    notify(`Exported ${profiles.length} profiles`);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : (parsed as { profiles?: unknown })?.profiles;
      if (!Array.isArray(list)) throw new Error("Shape");
      const valid = list.filter(isProfileLike).map((raw, index) => normalizeProfile(raw, index));
      if (valid.length === 0) throw new Error("Empty");
      const existingEmails = new Set(profiles.map((p) => p.email.toLowerCase()));
      const fresh = valid.filter((p) => {
        const key = p.email.toLowerCase();
        if (existingEmails.has(key)) return false;
        existingEmails.add(key);
        return true;
      });
      if (fresh.length === 0) {
        notify("Every profile in that file is already in the directory", "info");
        setImportOpen(false);
        return;
      }
      setProfiles((prev) => [...fresh, ...prev]);
      setImportOpen(false);
      const skipped = valid.length - fresh.length;
      notify(
        `Imported ${fresh.length} profile${fresh.length === 1 ? "" : "s"}` +
          (skipped > 0 ? ` · skipped ${skipped} duplicate${skipped === 1 ? "" : "s"}` : ""),
      );
    } catch {
      notify("That file isn't a valid profile export", "error");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const resetDemo = () => {
    setProfiles(seedProfiles);
    notify("Directory restored to sample data", "info");
  };

  /* ---------- keyboard shortcuts ---------- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (creating || editing || detailId || confirmDelete || importOpen) return;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key.toLowerCase() === "n" && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setCreating(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [creating, editing, detailId, confirmDelete, importOpen]);

  /* ---------- render ---------- */

  return (
    <div className="app">
      <Sidebar
        filters={filters}
        stats={stats}
        departmentCounts={departmentCounts}
        open={mobileSidebar}
        onPatch={patchFilters}
        onClose={() => setMobileSidebar(false)}
      />

      <main className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn sidebar-toggle"
            onClick={() => setMobileSidebar(true)}
            aria-label="Open navigation"
          >
            <LayersIcon size={18} />
          </button>

          <div className="topbar-title">
            <h1>Profile Manager</h1>
            <p>Every person, role and skill in one searchable place.</p>
          </div>

          <div className="topbar-actions">
            <button type="button" className="btn btn-ghost hide-sm" onClick={() => setImportOpen(true)}>
              <UploadIcon size={15} /> Import
            </button>
            <button type="button" className="btn btn-ghost hide-sm" onClick={exportData}>
              <DownloadIcon size={15} /> Export
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
              <PlusIcon size={16} /> New profile
            </button>
          </div>
        </header>

        <div className="stats-strip">
          <StatTile label="Profiles" value={stats.total} />
          <StatTile label="Online now" value={stats.active} accent="green" />
          <StatTile label="Pinned" value={stats.pinned} accent="amber" />
          <StatTile label="Departments" value={stats.departments} accent="violet" />
        </div>

        <section className="toolbar">
          <div className="search-wrap">
            <SearchIcon size={16} className="search-icon" />
            <input
              ref={searchRef}
              className="search-input"
              type="search"
              value={filters.query}
              onChange={(e) => patchFilters({ query: e.target.value })}
              placeholder="Search name, role, skill, email…"
              aria-label="Search profiles"
            />
            <kbd className="search-kbd">/</kbd>
          </div>

          <div className="toolbar-controls">
            <label className="select-wrap">
              <SlidersIcon size={14} className="select-icon" />
              <select
                value={filters.department}
                onChange={(e) => patchFilters({ department: e.target.value })}
                aria-label="Filter by department"
              >
                <option value="all">All departments</option>
                {departmentCounts.map(([dept]) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>

            <label className="select-wrap">
              <select
                value={filters.status}
                onChange={(e) => patchFilters({ status: e.target.value as Status | "any" })}
                aria-label="Filter by status"
              >
                <option value="any">Any status</option>
                <option value="active">Active</option>
                <option value="away">Away</option>
                <option value="offline">Offline</option>
              </select>
            </label>

            <label className="select-wrap">
              <select
                value={filters.sort}
                onChange={(e) => patchFilters({ sort: e.target.value as Filters["sort"] })}
                aria-label="Sort profiles"
              >
                <option value="recent">Recently updated</option>
                <option value="name">Name A–Z</option>
                <option value="role">Job title</option>
              </select>
            </label>

            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={cx(view === "grid" && "is-active")}
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label="Grid view"
              >
                <GridIcon size={15} />
              </button>
              <button
                type="button"
                className={cx(view === "list" && "is-active")}
                onClick={() => setView("list")}
                aria-pressed={view === "list"}
                aria-label="List view"
              >
                <ListIcon size={15} />
              </button>
            </div>
          </div>
        </section>

        <div className="results-bar">
          <p>
            <strong>{visible.length}</strong>{" "}
            {visible.length === 1 ? "profile" : "profiles"}
            {filters.tab === "favorites" && " pinned"}
            {filters.tab === "active" && " online"}
            {filters.department !== "all" && ` in ${filters.department}`}
            {filters.query.trim() && ` matching “${filters.query.trim()}”`}
          </p>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-link"
              onClick={() => setFilters(DEFAULT_FILTERS)}
            >
              Clear filters
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            hasProfiles={profiles.length > 0}
            hasFilters={hasFilters}
            onClear={() => setFilters(DEFAULT_FILTERS)}
            onCreate={() => setCreating(true)}
          />
        ) : (
          <section className={cx("collection", view === "grid" ? "is-grid" : "is-list")}>
            {view === "grid" ? (
              visible.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  onOpen={(p) => setDetailId(p.id)}
                  onEdit={setEditing}
                  onDelete={setConfirmDelete}
                  onToggleFavorite={toggleFavorite}
                />
              ))
            ) : (
              <div className="list">
                <div className="list-head" aria-hidden="true">
                  <span>Person</span>
                  <span>Department</span>
                  <span>Email</span>
                  <span>Location</span>
                  <span>Updated</span>
                  <span />
                </div>
                {visible.map((profile) => (
                  <ProfileRow
                    key={profile.id}
                    profile={profile}
                    onOpen={(p) => setDetailId(p.id)}
                    onEdit={setEditing}
                    onDelete={setConfirmDelete}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="app-foot">
          <span>
            Saved locally in your browser · <kbd>N</kbd> new profile · <kbd>/</kbd> search
          </span>
          <button type="button" className="btn btn-link" onClick={resetDemo}>
            <RefreshIcon size={13} /> Restore sample data
          </button>
        </footer>
      </main>

      {detail && (
        <ProfileDrawer
          profile={detail}
          onClose={() => setDetailId(null)}
          onEdit={(p) => {
            setDetailId(null);
            setEditing(p);
          }}
          onDelete={(p) => setConfirmDelete(p)}
          onToggleFavorite={toggleFavorite}
          onCopyEmail={(p) => void copyEmail(p)}
        />
      )}

      {creating && (
        <Modal
          size="lg"
          title="New profile"
          subtitle="Add a person to the directory."
          onClose={() => setCreating(false)}
        >
          <ProfileForm
            mode="create"
            existing={profiles}
            onCancel={() => setCreating(false)}
            onSubmit={handleCreate}
          />
        </Modal>
      )}

      {editing && (
        <Modal
          size="lg"
          title={`Edit ${editing.name}`}
          subtitle="Changes are saved locally in this browser."
          onClose={() => setEditing(null)}
        >
          <ProfileForm
            mode="edit"
            initial={editing}
            existing={profiles}
            onCancel={() => setEditing(null)}
            onSubmit={handleUpdate}
          />
        </Modal>
      )}

      {confirmDelete && (
        <Modal
          size="sm"
          title="Delete profile?"
          subtitle="This can't be undone."
          onClose={() => setConfirmDelete(null)}
        >
          <div className="confirm-body">
            <div className="confirm-icon">
              <TrashIcon size={20} />
            </div>
            <p>
              <strong>{confirmDelete.name}</strong> will be removed from the directory along with
              their contact details, bio and links.
            </p>
          </div>
          <div className="confirm-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>
              Keep profile
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete}>
              Delete permanently
            </button>
          </div>
        </Modal>
      )}

      {importOpen && (
        <Modal
          size="sm"
          title="Import profiles"
          subtitle="Load a JSON export from this app."
          onClose={() => setImportOpen(false)}
        >
          <div className="import-body">
            <p>
              Drop in a file previously created with <strong>Export</strong>. Matching email
              addresses are skipped so nothing gets overwritten.
            </p>
            <button
              type="button"
              className="dropzone"
              onClick={() => importRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleImportFile(e.dataTransfer.files?.[0]);
              }}
            >
              <UploadIcon size={22} />
              <span>Choose a .json file or drop it here</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => void handleImportFile(e.target.files?.[0])}
            />
          </div>
        </Modal>
      )}

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

/* ---------- helpers ---------- */

function parseTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ].slice(0, 8);
}

function isProfileLike(value: unknown): value is Partial<Profile> {
  return Boolean(value && typeof value === "object" && "name" in value && "email" in value);
}

function normalizeProfile(raw: Partial<Profile>, index: number): Profile {
  const now = new Date().toISOString();
  const status: Status = raw.status === "away" || raw.status === "offline" ? raw.status : "active";
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : `imported_${index}_${uid().slice(0, 8)}`,
    name: String(raw.name ?? "Unnamed profile").slice(0, 80),
    role: String(raw.role ?? "Team member").slice(0, 80),
    department: String(raw.department ?? "Engineering"),
    email: String(raw.email ?? "").slice(0, 120),
    phone: String(raw.phone ?? ""),
    location: String(raw.location ?? ""),
    bio: String(raw.bio ?? "").slice(0, 400),
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 8) : [],
    status,
    avatar: typeof raw.avatar === "string" ? raw.avatar : "",
    favorite: Boolean(raw.favorite),
    socials: {
      github: raw.socials?.github ? String(raw.socials.github) : undefined,
      linkedin: raw.socials?.linkedin ? String(raw.socials.linkedin) : undefined,
      website: raw.socials?.website ? String(raw.socials.website) : undefined,
    },
    createdAt: raw.createdAt ?? now,
    updatedAt: raw.updatedAt ?? now,
  };
}

/* ---------- small components ---------- */

interface SidebarProps {
  filters: Filters;
  stats: { total: number; active: number; pinned: number; departments: number };
  departmentCounts: [string, number][];
  open: boolean;
  onPatch: (patch: Partial<Filters>) => void;
  onClose: () => void;
}

function Sidebar({ filters, stats, departmentCounts, open, onPatch, onClose }: SidebarProps) {
  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} />}
      <aside className={cx("sidebar", open && "is-open")}>
        <div className="brand">
          <span className="brand-mark">
            <UsersIcon size={18} />
          </span>
          <span className="brand-text">
            <strong>Northwind</strong>
            <small>People directory</small>
          </span>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
            ✕
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-label">Views</p>
          {TAB_META.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={cx("nav-item", filters.tab === id && "is-active")}
              onClick={() => {
                onPatch({ tab: id });
                onClose();
              }}
            >
              <Icon size={16} />
              <span>{label}</span>
              <em>
                {id === "all" ? stats.total : id === "favorites" ? stats.pinned : stats.active}
              </em>
            </button>
          ))}
        </nav>

        <nav className="sidebar-nav">
          <p className="sidebar-label">Departments</p>
          <button
            type="button"
            className={cx("nav-item", filters.department === "all" && "is-active")}
            onClick={() => {
              onPatch({ department: "all" });
              onClose();
            }}
          >
            <LayersIcon size={16} />
            <span>All departments</span>
            <em>{stats.total}</em>
          </button>
          {departmentCounts.map(([dept, count]) => (
            <button
              key={dept}
              type="button"
              className={cx("nav-item", filters.department === dept && "is-active")}
              onClick={() => {
                onPatch({ department: dept });
                onClose();
              }}
            >
              <span className={`dept-dot dept-${dept.toLowerCase()}`} />
              <span>{dept}</span>
              <em>{count}</em>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-tip">
            <strong>Local-first</strong>
            <p>Everything you change lives in this browser's storage. Export any time.</p>
          </div>
        </div>
      </aside>
    </>
  );
}

function StatTile({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className={cx("stat-tile", accent && `stat-${accent}`)}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  hasProfiles: boolean;
  hasFilters: boolean;
  onClear: () => void;
  onCreate: () => void;
}

function EmptyState({ hasProfiles, hasFilters, onClear, onCreate }: EmptyStateProps) {
  const filtered = hasProfiles && hasFilters;
  return (
    <div className="empty">
      <div className="empty-icon">{filtered ? <SearchIcon size={22} /> : <UsersIcon size={22} />}</div>
      <h3>{filtered ? "No profiles match those filters" : "Your directory is empty"}</h3>
      <p>
        {filtered
          ? "Try a different search term, department or status."
          : "Create your first profile to start building the directory."}
      </p>
      {filtered ? (
        <button type="button" className="btn btn-ghost" onClick={onClear}>
          Clear filters
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={onCreate}>
          <PlusIcon size={15} /> New profile
        </button>
      )}
    </div>
  );
}
