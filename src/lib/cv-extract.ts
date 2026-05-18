import type { CVData } from "./cv-store";

/**
 * Parses a JSON object from AI response text.
 * Handles: direct JSON, markdown code blocks, and embedded JSON objects.
 */
export function parseJSONFromText(text: string): unknown {
  const trimmed = text.trim();

  // Try direct parse first
  try {
    return JSON.parse(trimmed);
  } catch {
    // continue to other methods
  }

  // Try to extract from markdown code block
  const jsonBlockMatch = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (jsonBlockMatch) {
    try {
      return JSON.parse(jsonBlockMatch[1].trim());
    } catch {
      // continue
    }
  }

  // Try to find JSON object in the text
  const objectMatch = trimmed.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try {
      return JSON.parse(objectMatch[0]);
    } catch {
      // continue
    }
  }

  return null;
}

/**
 * Normalizes the raw AI extraction response into a valid CVData object.
 * This handles various formats the AI might return and ensures type safety.
 */
export function normalizeExtractedCVData(raw: unknown): CVData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;

  // Handle nested personalInformation object
  const personal = (obj.personalInformation && typeof obj.personalInformation === "object" && !Array.isArray(obj.personalInformation))
    ? obj.personalInformation as Record<string, unknown>
    : obj;

  const name = getString(personal, ["name", "fullName", "full_name"]);
  const email = getString(personal, ["email", "emailAddress", "email_address"]);
  const phone = getString(personal, ["phone", "phoneNumber", "phone_number", "telephone"]);
  const location = getString(personal, ["location", "address", "city"]);
  const linkedin = getString(personal, ["linkedin", "linkedIn", "linkedinUrl"]);
  const website = getString(personal, ["website", "portfolio", "personalWebsite"]);

  const summary = getString(obj, ["summary", "professionalSummary", "professional_summary", "objective", "profile"],
    getString(personal, ["summary", "professionalSummary", "objective"]));

  const rawExperience = getArray<Record<string, unknown>>(obj, ["experience", "workExperience", "work_experience", "professionalExperience", "employment"]);

  const experience = rawExperience.map((exp) => {
    const expObj = exp as Record<string, unknown>;
    const title = getString(expObj, ["title", "position", "jobTitle", "job_title", "role"]);
    const company = getString(expObj, ["company", "organization", "employer", "companyName"]);
    const dateRange = getString(expObj, ["dateRange", "date_range", "duration", "period", "dates"]);

    let bullets: string[] = [];
    const rawBullets = getArray<unknown>(expObj, ["bullets", "responsibilities", "achievements", "highlights", "accomplishments"]);
    for (const b of rawBullets) {
      if (typeof b === "string" && b.trim()) {
        bullets.push(b.trim());
      }
    }
    if (bullets.length === 0) {
      const desc = getString(expObj, ["description", "responsibilitiesText"]);
      if (desc) {
        bullets = desc.split(/\n/).map(s => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
      }
    }

    return { title, company, dateRange, bullets };
  });

  const rawEducation = getArray<Record<string, unknown>>(obj, ["education", "academicBackground", "academic_background"]);

  const education = rawEducation.map((edu) => {
    const eduObj = edu as Record<string, unknown>;
    const degree = getString(eduObj, ["degree", "qualification", "program"]);
    const school = getString(eduObj, ["school", "university", "institution", "college"]);
    const dateRange = getString(eduObj, ["dateRange", "date_range", "duration", "period", "dates", "year"]);
    const details = getString(eduObj, ["details", "description", "honors", "gpa"], "");
    return {
      degree,
      school,
      dateRange,
      ...(details ? { details } : {}),
    };
  });

  const rawSkills = getArray<unknown>(obj, ["skills", "technicalSkills", "technical_skills", "competencies", "coreCompetencies"]);
  const skills: string[] = [];
  for (const s of rawSkills) {
    if (typeof s === "string" && s.trim()) {
      s.split(/[,;]/).forEach(part => {
        const trimmed = part.trim();
        if (trimmed) skills.push(trimmed);
      });
    } else if (typeof s === "object" && s !== null) {
      const skillObj = s as Record<string, unknown>;
      const skillName = getString(skillObj, ["name", "skill", "category"]);
      if (skillName) skills.push(skillName);
      const items = getArray<string>(skillObj, ["items", "list"]);
      skills.push(...items.filter(Boolean));
    }
  }

  const rawCerts = getArray<Record<string, unknown>>(obj, ["certifications", "licenses", "credentials"]);
  const certifications = rawCerts.map((cert) => {
    const certObj = cert as Record<string, unknown>;
    const certName = getString(certObj, ["name", "certification", "title", "license"]);
    const issuer = getString(certObj, ["issuer", "organization"], "");
    const date = getString(certObj, ["date", "year", "issueDate"], "");
    return {
      name: certName,
      ...(issuer ? { issuer } : {}),
      ...(date ? { date } : {}),
    };
  }).filter(c => c.name);

  // Return null if there's essentially no data
  if (!name && experience.length === 0 && education.length === 0 && skills.length === 0 && certifications.length === 0 && !summary) {
    return null;
  }

  return {
    name,
    email,
    phone,
    location,
    linkedin,
    website,
    summary,
    experience,
    education,
    skills: [...new Set(skills)],
    certifications,
  };
}

function getString(obj: Record<string, unknown>, keys: string[], fallback = ""): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return fallback;
}

function getArray<T>(obj: Record<string, unknown>, keys: string[]): T[] {
  for (const key of keys) {
    const val = obj[key];
    if (Array.isArray(val)) return val as T[];
  }
  return [];
}

/**
 * Analyzes a CVData object and returns which fields are missing/empty.
 * Used to highlight fields that need user input after extraction from uploaded CV.
 */
export function getMissingFields(data: CVData | null): Record<string, boolean> {
  if (!data) return {};

  return {
    name: !data.name.trim(),
    email: !data.email.trim(),
    phone: !data.phone.trim(),
    location: !data.location.trim(),
    linkedin: !data.linkedin.trim(),
    website: !data.website.trim(),
    summary: !data.summary.trim(),
    experience: data.experience.length === 0,
    education: data.education.length === 0,
    skills: data.skills.length === 0,
    certifications: data.certifications.length === 0,
  };
}
