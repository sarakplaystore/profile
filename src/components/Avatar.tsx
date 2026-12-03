import type { Profile } from "../types";
import { avatarGradient, cx, initials } from "../lib/utils";

interface AvatarProps {
  profile: Pick<Profile, "name" | "avatar" | "status">;
  size?: "sm" | "md" | "lg" | "xl";
  showStatus?: boolean;
}

export function Avatar({ profile, size = "md", showStatus = false }: AvatarProps) {
  return (
    <span className={cx("avatar", `avatar-${size}`)} title={profile.name}>
      {profile.avatar ? (
        <img src={profile.avatar} alt={profile.name} />
      ) : (
        <span style={{ background: avatarGradient(profile.name || "?") }}>
          {initials(profile.name)}
        </span>
      )}
      {showStatus && (
        <span
          className={cx("avatar-status", `dot-${profile.status}`)}
          aria-label={`Status: ${profile.status}`}
        />
      )}
    </span>
  );
}
