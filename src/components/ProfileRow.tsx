import type { Profile } from "../types";
import { Avatar } from "./Avatar";
import { PencilIcon, StarIcon, TrashIcon } from "./Icons";
import { cx, formatDate } from "../lib/utils";

interface ProfileRowProps {
  profile: Profile;
  onOpen: (profile: Profile) => void;
  onEdit: (profile: Profile) => void;
  onDelete: (profile: Profile) => void;
  onToggleFavorite: (profile: Profile) => void;
}

export function ProfileRow({ profile, onOpen, onEdit, onDelete, onToggleFavorite }: ProfileRowProps) {
  return (
    <div className="row">
      <button type="button" className="row-main" onClick={() => onOpen(profile)}>
        <span className="row-person">
          <Avatar profile={profile} size="md" showStatus />
          <span className="row-identity">
            <span className="row-name">{profile.name}</span>
            <span className="row-role">{profile.role}</span>
          </span>
        </span>
        <span className="row-cell row-dept">{profile.department}</span>
        <span className="row-cell row-email">{profile.email}</span>
        <span className="row-cell row-location">{profile.location || "—"}</span>
        <span className="row-cell row-updated">{formatDate(profile.updatedAt)}</span>
      </button>
      <span className="row-actions">
        <button
          type="button"
          className={cx("icon-btn", profile.favorite && "star-on")}
          onClick={() => onToggleFavorite(profile)}
          aria-pressed={profile.favorite}
          aria-label={profile.favorite ? `Unpin ${profile.name}` : `Pin ${profile.name}`}
        >
          <StarIcon size={15} filled={profile.favorite} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(profile)}
          aria-label={`Edit ${profile.name}`}
        >
          <PencilIcon size={15} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => onDelete(profile)}
          aria-label={`Delete ${profile.name}`}
        >
          <TrashIcon size={15} />
        </button>
      </span>
    </div>
  );
}
