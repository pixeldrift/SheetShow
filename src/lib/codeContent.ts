/**
 * What a code says. This module only builds the text string; it knows nothing about how a code is drawn (see qr.ts).
 * Any {{field}} tags in the entries are merged per record by the caller before the string is encoded.
 */
export type CodeKind = "url" | "text" | "email" | "phone" | "wifi" | "contact";

export type CodeContent = {
  kind: CodeKind;
  /** Main entry: the web address, text, email address or phone number. */
  value?: string;
  /** Email: subject and message. */
  subject?: string; body?: string;
  /** Wi-Fi: network name, password and security. */
  ssid?: string; password?: string; security?: "WPA" | "WEP" | "none";
  /** Contact card. */
  name?: string; org?: string; title?: string; phone?: string; email?: string; url?: string;
};

export const CODE_KINDS: { id: CodeKind; label: string; hint: string }[] = [
  { id: "url", label: "Web address", hint: "Opens a web page when scanned" },
  { id: "text", label: "Plain text", hint: "Shows the text" },
  { id: "email", label: "Email", hint: "Starts an email" },
  { id: "phone", label: "Phone number", hint: "Starts a call" },
  { id: "wifi", label: "Wi-Fi", hint: "Joins a network" },
  { id: "contact", label: "Contact", hint: "Adds a person to contacts" },
];

const escWifi = (s: string) => s.replace(/([\;,:"])/g, "\\$1");
const escCard = (s: string) => s.replace(/([\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** A web address without a scheme gets https://; anything with a scheme is left alone. */
export const normalizeUrl = (raw: string) => {
  const s = raw.trim();
  if (!s) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
};

/** The text to encode for what the person chose. Returns "" while nothing is filled in. */
export function codeString(c: CodeContent): string {
  const v = (c.value ?? "").trim();
  switch (c.kind) {
    case "url": return normalizeUrl(v);
    case "text": return c.value ?? "";
    case "phone": return v ? `tel:${v.replace(/[^\d+*#]/g, "")}` : "";
    case "email": {
      if (!v) return "";
      const q = [c.subject ? `subject=${encodeURIComponent(c.subject)}` : "", c.body ? `body=${encodeURIComponent(c.body)}` : ""].filter(Boolean).join("&");
      return `mailto:${v}${q ? `?${q}` : ""}`;
    }
    case "wifi": {
      if (!c.ssid) return "";
      const sec = c.security ?? "WPA";
      return `WIFI:T:${sec === "none" ? "nopass" : sec};S:${escWifi(c.ssid)};${sec === "none" ? "" : `P:${escWifi(c.password ?? "")};`};`;
    }
    case "contact": {
      if (!c.name) return "";
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${escCard(c.name)}`];
      if (c.org) lines.push(`ORG:${escCard(c.org)}`);
      if (c.title) lines.push(`TITLE:${escCard(c.title)}`);
      if (c.phone) lines.push(`TEL:${escCard(c.phone)}`);
      if (c.email) lines.push(`EMAIL:${escCard(c.email)}`);
      if (c.url) lines.push(`URL:${c.url.trim()}`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
  }
}

/** The entries each kind asks for, in order: one list drives the inspector and the setup steps. */
export type CodeEntryDef = { key: keyof CodeContent; label: string; placeholder?: string; multiline?: boolean };
export const CODE_ENTRIES: Record<CodeKind, CodeEntryDef[]> = {
  url: [{ key: "value", label: "Web address", placeholder: "example.com" }],
  text: [{ key: "value", label: "Text", placeholder: "Anything", multiline: true }],
  phone: [{ key: "value", label: "Phone number", placeholder: "555 123 4567" }],
  email: [{ key: "value", label: "Email address", placeholder: "name@example.com" }, { key: "subject", label: "Subject" }, { key: "body", label: "Message", multiline: true }],
  wifi: [{ key: "ssid", label: "Network name" }, { key: "password", label: "Password" }],
  contact: [{ key: "name", label: "Name" }, { key: "org", label: "Company" }, { key: "title", label: "Title" }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" }, { key: "url", label: "Web address" }],
};
