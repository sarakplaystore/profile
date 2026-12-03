import { useEffect, useRef } from "react";
import type { Profile } from "../types";
import { Avatar } from "./Avatar";
import {
  CloseIcon,
  CopyIcon,
  LinkIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PinIcon,
  StarIcon,
  TrashIcon,
} from "./Icons";
import { cx, formatDate } from "../lib/utils";

interface ProfileDrawerProps {
  profile: Profile;
  onClose: () => void;
  onEdit: (profile: Profile) => void;
  onDelete: (profile: Profile) => void;
  onToggleFavorite: (profile: Profile) => void;
  onCopyEmail: (profile: Profile) => void;
}

export function ProfileDrawer({
  profile,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onCopyEmail,
}: ProfileDrawerProps) {
  const restoreFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreFocus.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocus.current?.focus?.();
    };
  }, [onClose]);

  const links = [
    profile.socials.github && {
      key: "github",
      label: `github.com/${profile.socials.github}`,
      href: profile.socials.github.startsWith("http")
        ? profile.socials.github
        : `https://github.com/${profile.socials.github}`,
    },
    profile.socials.linkedin && {
      key: "linkedin",
      label: `linkedin.com/in/${profile.socials.linkedin}`,
      href: profile.socials.linkedin.startsWith("http")
        ? profile.socials.linkedin
        : `https://linkedin.com/in/${profile.socials.linkedin}`,
    },
    profile.socials.website && {
      key: "website",
      label: profile.socials.website.replace(/^https?:\/\//, ""),
      href: profile.socials.website.startsWith("http")
        ? profile.socials.website
        : `https://${profile.socials.website}`,
    },
  ].filter(Boolean) as { key: string; label: string; href: string }[];

  return (
    <div className="drawer-layer">
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`${profile.name} details`}>
        <header className="drawer-head">
          <h2 className="sr-only">{profile.name}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close profile">
            <CloseIcon size={18} />
          </button>
        </header>

        <div className="drawer-hero">
          <Avatar profile={profile} size="xl" showStatus />
          <h3 className="drawer-name">{profile.name}</h3>
          <p className="drawer-role">{profile.role}</p>
          <p className="drawer-dept">
            {profile.department}
            {profile.location ? ` · ${profile.location}` : ""}
          </p>
          <div className="drawer-hero-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onEdit(profile)}>
              <PencilIcon size={14} /> Edit profile
            </button>
            <button
              type="button"
              className={cx("btn btn-ghost btn-sm", profile.favorite && "btn-starred")}
              onClick={() => onToggleFavorite(profile)}
            >
              <StarIcon size={14} filled={profile.favorite} /> {profile.favorite ? "Pinned" : "Pin"}
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <section className="drawer-section">
            <h4>About</h4>
            <p className="drawer-bio">
              {profile.bio || "No bio has been added for this profile yet."}
            </p>
          </section>

          {profile.tags.length > 0 && (
            <section className="drawer-section">
              <h4>Skills</h4>
              <div className="chip-row">
                {profile.tags.map((tag) => (
                  <span key={tag} className="chip">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="drawer-section">
            <h4>Contact</h4>
            <ul className="detail-list">
              <li>
                <MailIcon size={15} />
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
                <button
                  type="button"
                  className="icon-btn icon-btn-xs"
                  onClick={() => onCopyEmail(profile)}
                  aria-label="Copy email address"
                  title="Copy email"
                >
                  <CopyIcon size={13} />
                </button>
              </li>
              <li>
                <PhoneIcon size={15} />
                {profile.phone ? (
                  <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}>{profile.phone}</a>
                ) : (
                  <span className="muted">Not provided</span>
                )}
              </li>
              <li>
                <PinIcon size={15} />
                {profile.location || <span className="muted">Not provided</span>}
              </li>
            </ul>
          </section>

          {links.length > 0 && (
            <section className="drawer-section">
              <h4>Links</h4>
              <ul className="detail-list">
                {links.map((link) => (
                  <li key={link.key}>
                    <LinkIcon size={15} />
                    <a href={link.href} target="_blank" rel="noreferrer noopener">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="drawer-section">
            <h4>Record</h4>
            <dl className="record-list">
              <div>
                <dt>Created</dt>
                <dd>{formatDate(profile.createdAt)}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{formatDate(profile.updatedAt)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd className="status-text">
                  <span className={`dot dot-${profile.status}`} />
                  {profile.status}
                </dd>
              </div>
              <div>
                <dt>Profile ID</dt>
                <dd className="mono">{profile.id.slice(0, 12)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <footer className="drawer-foot">
          <button type="button" className="btn btn-danger" onClick={() => onDelete(profile)}>
            <TrashIcon size={14} /> Delete profile
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
}
