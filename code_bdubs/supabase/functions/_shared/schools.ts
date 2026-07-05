// The .edu gate + domain→school map. Authoritative check lives here (FR-001).

const SCHOOL_MAP: Record<string, string> = {
  "clemson.edu": "Clemson",
  "g.clemson.edu": "Clemson",
  "uga.edu": "Georgia",
  "sc.edu": "South Carolina",
  "gatech.edu": "Georgia Tech",
  "auburn.edu": "Auburn",
};

/** True only for real .edu domains (subdomains OK; lookalikes like fake.edu.co rejected). */
export function isEduDomain(domain: string): boolean {
  const d = domain.toLowerCase().trim();
  return d === "edu" ? false : /^[a-z0-9.-]+\.edu$/.test(d);
}

export function domainFromEmail(email: string): string | null {
  const m = email.toLowerCase().trim().match(/^[^@\s]+@([^@\s]+)$/);
  return m ? m[1] : null;
}

/** School display name for a verified .edu domain (walks subdomains; falls back to the domain). */
export function schoolForDomain(domain: string): string {
  const d = domain.toLowerCase();
  const parts = d.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const candidate = parts.slice(i).join(".");
    if (SCHOOL_MAP[candidate]) return SCHOOL_MAP[candidate];
  }
  return d;
}
