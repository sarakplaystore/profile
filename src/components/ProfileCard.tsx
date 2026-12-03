import type { Profile } from "../types";
import { Avatar } from "./Avatar";
import { MailIcon, PencilIcon, StarIcon, TrashIcon } from "./Icons";
import { cx, formatDate } from "../lib/utils";

interface ProfileCardProps {
  profile: Profile;
  onOpen: (profile: Profile) => void;
  onEdit: (profile: Profile) => void;
  onDelete: (profile: Profile) => void;
  onToggleFavorite: (profile: Profile) => void;
}

export function ProfileCard({ profile, onOpen, onEdit, onDelete, onToggleFavorite }: ProfileCardProps) {
  return (
    <article className="card">
      <div className="card-top">
        <button
          type="button"
          className="card-open"
          onClick={() => onOpen(profile)}
          aria-label={`View ${profile.name}`}
        >
          <Avatar profile={profile} size="lg" showStatus />
          <span className="card-identity">
            <span className="card-name">{profile.name}</span>
            <span className="card-role">{profile.role}</span>
          </span>
        </button>
        <button
          type="button"
          className={cx("star-btn", profile.favorite && "is-on")}
          onClick={() => onToggleFavorite(profile)}
          aria-pressed={profile.favorite}
          aria-label={profile.favorite ? `Unpin ${profile.name}` : `Pin ${profile.name}`}
          title={profile.favorite ? "Pinned" : "Pin profile"}
        >
          <StarIcon size={16} filled={profile.favorite} />
        </button>
      </div>

      <p className="card-bio">{profile.bio || "No bio yet — add a line or two about this person."}</p>

      <div className="card-meta">
        <span className="chip chip-dept">{profile.department}</span>
        {profile.tags.slice(0, 2).map((tag) => (
          <span key={tag} className="chip">
            {tag}
          </span>
        ))}
        {profile.tags.length > 2 && <span className="chip chip-more">+{profile.tags.length - 2}</span>}
      </div>

      <a
        className="card-email"
        href={`mailto:${profile.email}`}
        onClick={(e) => e.stopPropagation()}
      >
        <MailIcon size={14} />
        {profile.email}
      </a>

      <footer className="card-foot">
        <span className="card-updated">Updated {formatDate(profile.updatedAt)}</span>
        <span className="card-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(profile)}
            aria-label={`Edit ${profile.name}`}
            title="Edit"
          >
            <PencilIcon size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(profile)}
            aria-label={`Delete ${profile.name}`}
            title="Delete"
          >
            <TrashIcon size={15} />
          </button>
        </span>
      </footer>
    </article>
  );
}
