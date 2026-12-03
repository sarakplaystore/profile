import { useEffect, useMemo, useRef, useState } from "react";
import type { Profile, Status } from "../types";
import { DEPARTMENTS } from "../data/seed";
import { avatarGradient, cx, initials, isValidEmail, prepareAvatar } from "../lib/utils";

export interface FormValues {
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  tagsText: string;
  status: Status;
  avatar: string;
  socials: { github: string; linkedin: string; website: string };
}

type Errors = Partial<Record<keyof FormValues, string>>;

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "away", label: "Away" },
  { value: "offline", label: "Offline" },
];

function blankValues(): FormValues {
  return {
    name: "",
    role: "",
    department: DEPARTMENTS[0],
    email: "",
    phone: "",
    location: "",
    bio: "",
    tagsText: "",
    status: "active",
    avatar: "",
    socials: { github: "", linkedin: "", website: "" },
  };
}

export function toFormValues(profile: Profile): FormValues {
  return {
    name: profile.name,
    role: profile.role,
    department: profile.department,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    bio: profile.bio,
    tagsText: profile.tags.join(", "),
    status: profile.status,
    avatar: profile.avatar,
    socials: {
      github: profile.socials.github ?? "",
      linkedin: profile.socials.linkedin ?? "",
      website: profile.socials.website ?? "",
    },
  };
}

function validate(values: FormValues, existing: Profile[], editingId: string | null): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = "A name is required.";
  else if (values.name.trim().length > 60) errors.name = "Keep the name under 60 characters.";

  if (!values.role.trim()) errors.role = "A job title is required.";

  if (!values.email.trim()) errors.email = "An email is required.";
  else if (!isValidEmail(values.email)) errors.email = "That doesn't look like a valid email.";
  else if (
    existing.some(
      (p) => p.id !== editingId && p.email.toLowerCase() === values.email.trim().toLowerCase(),
    )
  ) {
    errors.email = "Another profile already uses this email.";
  }

  if (values.phone.trim() && !/^[+()\d\s.-]{6,24}$/.test(values.phone.trim())) {
    errors.phone = "Use digits, spaces and + ( ) . - only.";
  }
  if (values.bio.length > 320) errors.bio = "Keep the bio under 320 characters.";
  return errors;
}

interface ProfileFormProps {
  mode: "create" | "edit";
  initial?: Profile;
  existing: Profile[];
  onCancel: () => void;
  onSubmit: (values: FormValues) => void;
}

export function ProfileForm({ mode, initial, existing, onCancel, onSubmit }: ProfileFormProps) {
  const [values, setValues] = useState<FormValues>(() =>
    initial ? toFormValues(initial) : blankValues(),
  );
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [avatarError, setAvatarError] = useState("");
  const [showAllErrors, setShowAllErrors] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const liveErrors = useMemo(
    () => validate(values, existing, initial?.id ?? null),
    [values, existing, initial?.id],
  );

  const visibleError = (field: keyof FormValues): string | undefined =>
    showAllErrors || touched[field] ? liveErrors[field] : undefined;

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const setSocial = (key: keyof FormValues["socials"], value: string) => {
    setValues((prev) => ({ ...prev, socials: { ...prev.socials, [key]: value } }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (Object.keys(liveErrors).length > 0) {
      setShowAllErrors(true);
      return;
    }
    onSubmit(values);
  };

  const handleAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("Pick an image file (PNG, JPG, SVG or WebP).");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setAvatarError("That file is too large — pick something under 12 MB.");
      return;
    }
    try {
      const dataUrl = await prepareAvatar(file);
      setAvatarError("");
      setValues((prev) => ({ ...prev, avatar: dataUrl }));
    } catch {
      setAvatarError("That image could not be read. Try a different file.");
    }
  };

  const previewSeed = values.name.trim() || "new-profile";

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-section">
        <div className="form-section-head">
          <h3>Identity</h3>
          <p>How this person shows up across the workspace.</p>
        </div>

        <div className="avatar-row">
          <div className="avatar-preview" style={{ background: avatarGradient(previewSeed) }}>
            {values.avatar ? (
              <img src={values.avatar} alt="" />
            ) : (
              <span>{initials(values.name || "New Profile")}</span>
            )}
          </div>
          <div className="avatar-actions">
            <div className="avatar-buttons">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                Upload photo
              </button>
              {values.avatar && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-danger-text"
                  onClick={() => {
                    setValues((prev) => ({ ...prev, avatar: "" }));
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            <p className="hint">
              {avatarError || "PNG, JPG, SVG or WebP. Photos are cropped and resized automatically."}
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              hidden
              onChange={(e) => void handleAvatarFile(e.target.files?.[0])}
            />
          </div>
        </div>

        <div className="field-grid">
          <Field
            label="Full name"
            required
            error={visibleError("name")}
            className="span-2"
          >
            <input
              ref={nameRef}
              value={values.name}
              onChange={(e) => setField("name", e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, name: true }))}
              placeholder="Amina Okafor"
              aria-invalid={Boolean(visibleError("name"))}
              autoComplete="off"
            />
          </Field>

          <Field label="Job title" required error={visibleError("role")}>
            <input
              value={values.role}
              onChange={(e) => setField("role", e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, role: true }))}
              placeholder="Staff Frontend Engineer"
              aria-invalid={Boolean(visibleError("role"))}
            />
          </Field>

          <Field label="Department" error={visibleError("department")}>
            <select
              value={values.department}
              onChange={(e) => setField("department", e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Email" required error={visibleError("email")}>
            <input
              type="email"
              value={values.email}
              onChange={(e) => setField("email", e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, email: true }))}
              placeholder="name@company.com"
              aria-invalid={Boolean(visibleError("email"))}
            />
          </Field>

          <Field label="Phone" error={visibleError("phone")}>
            <input
              value={values.phone}
              onChange={(e) => setField("phone", e.target.value)}
              placeholder="+1 415 555 0132"
              inputMode="tel"
            />
          </Field>

          <Field label="Location" error={visibleError("location")}>
            <input
              value={values.location}
              onChange={(e) => setField("location", e.target.value)}
              placeholder="City, Country"
            />
          </Field>

          <Field label="Status" error={visibleError("status")}>
            <div className="segmented" role="group" aria-label="Status">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cx("segmented-item", values.status === option.value && "is-active")}
                  onClick={() => setField("status", option.value)}
                  aria-pressed={values.status === option.value}
                >
                  <span className={`dot dot-${option.value}`} />
                  {option.label}
                </button>
              ))}
            </div>
          </Field>
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-head">
          <h3>About</h3>
          <p>A short summary and the skills this person is known for.</p>
        </div>

        <Field
          label="Bio"
          error={visibleError("bio")}
          hint={`${values.bio.length}/320 characters`}
        >
          <textarea
            rows={4}
            value={values.bio}
            onChange={(e) => setField("bio", e.target.value)}
            placeholder="What does this person work on? What are they great at?"
          />
        </Field>

        <Field label="Skills & tags" hint="Separate with commas">
          <input
            value={values.tagsText}
            onChange={(e) => setField("tagsText", e.target.value)}
            placeholder="React, Accessibility, Design systems"
          />
        </Field>
      </div>

      <div className="form-section">
        <div className="form-section-head">
          <h3>Links</h3>
          <p>Optional. Handles or full URLs both work.</p>
        </div>

        <div className="field-grid">
          <Field label="GitHub">
            <input
              value={values.socials.github}
              onChange={(e) => setSocial("github", e.target.value)}
              placeholder="username"
            />
          </Field>
          <Field label="LinkedIn">
            <input
              value={values.socials.linkedin}
              onChange={(e) => setSocial("linkedin", e.target.value)}
              placeholder="username"
            />
          </Field>
          <Field label="Website" className="span-2">
            <input
              value={values.socials.website}
              onChange={(e) => setSocial("website", e.target.value)}
              placeholder="https://example.com"
            />
          </Field>
        </div>
      </div>

      <div className="form-footer">
        {showAllErrors && Object.keys(liveErrors).length > 0 && (
          <p className="form-footer-error">
            Please fix {Object.keys(liveErrors).length} field
            {Object.keys(liveErrors).length === 1 ? "" : "s"} before saving.
          </p>
        )}
        <div className="form-footer-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {mode === "create" ? "Create profile" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

function Field({ label, required, error, hint, className, children }: FieldProps) {
  return (
    <label className={cx("field", className, error && "has-error")}>
      <span className="field-label">
        {label}
        {required && <em aria-hidden="true">*</em>}
        {hint && !error && <span className="field-hint">{hint}</span>}
      </span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
