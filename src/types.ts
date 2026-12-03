export type Status = "active" | "away" | "offline";

export interface Socials {
  github?: string;
  linkedin?: string;
  website?: string;
}

export interface Profile {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  tags: string[];
  status: Status;
  avatar: string;
  favorite: boolean;
  socials: Socials;
  createdAt: string;
  updatedAt: string;
}

export type SortKey = "recent" | "name" | "role";

export type ViewMode = "grid" | "list";

export type FilterTab = "all" | "favorites" | "active";

export interface Filters {
  tab: FilterTab;
  query: string;
  department: string;
  status: Status | "any";
  sort: SortKey;
}

export type ToastKind = "success" | "error" | "info";

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
}
