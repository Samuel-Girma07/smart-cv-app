import type jsPDF from "jspdf";
export { extractTypstCode } from "./typst-utils";

export interface CVData {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  experience: Array<{
    title: string;
    company: string;
    dateRange: string;
    bullets: string[];
  }>;
  education: Array<{
    degree: string;
    school: string;
    dateRange: string;
    details?: string;
  }>;
  skills: string[];
  certifications: Array<{
    name: string;
    issuer?: string;
    date?: string;
  }>;
}

export function parseTypstToCVData(typstCode: string): CVData {
  const cvData: CVData = {
    name: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
    summary: "",
    experience: [],
    education: [],
    skills: [],
    certifications: [],
  };

  // Extract name - look for contact-bar function call
  const nameMatch = typstCode.match(
    /contact-bar\(\s*\[([^\]]*)\]|contact-bar\(\s*"([^"]*)"/
  );
  if (nameMatch) {
    cvData.name = (nameMatch[1] || nameMatch[2] || "").trim();
  }

  if (!cvData.name) {
    const altNameMatch = typstCode.match(
      /text\(size:\s*\d+pt,\s*weight:\s*"bold"[^)]*,\s*"([^"]+)"\)/
    );
    if (altNameMatch) {
      cvData.name = altNameMatch[1];
    }
  }

  const emailMatch = typstCode.match(/[\w.-]+@[\w.-]+\.\w+/);
  if (emailMatch) cvData.email = emailMatch[0];

  const phoneMatch = typstCode.match(/[\+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{7,15}/);
  if (phoneMatch) cvData.phone = phoneMatch[0];

  const sections = typstCode.split(/section-heading\(/);

  for (let i = 1; i < sections.length; i++) {
    const section = sections[i];
    const titleMatch = section.match(/\[([^\]]*)\]|"([^"]*)"/);
    if (!titleMatch) continue;
    const sectionTitle = (titleMatch[1] || titleMatch[2] || "").toLowerCase().trim();

    if (sectionTitle.includes("summary") || sectionTitle.includes("objective") || sectionTitle.includes("profile")) {
      const summaryMatch = section.match(/\[([^\]]*(?:\][^\]]*)*)\]/s);
      if (summaryMatch) {
        cvData.summary = summaryMatch[1].replace(/#\w+(\([^)]*\))?/g, "").replace(/[\[\]]/g, "").trim();
      }
    } else if (sectionTitle.includes("experience") || sectionTitle.includes("work") || sectionTitle.includes("employment")) {
      const entries = section.split(/entry-heading\(/);
      for (let j = 1; j < entries.length; j++) {
        const entry = entries[j];
        const titleM = entry.match(/\[([^\]]*)\]/);
        let expTitle = "";
        let company = "";
        let dateRange = "";
        let bullets: string[] = [];

        if (titleM) expTitle = titleM[1].trim();

        const remaining = entry.substring(entry.indexOf("]") + 1);
        const compMatch = remaining.match(/\[([^\]]*)\]/);
        if (compMatch) company = compMatch[1].trim();

        const dateMatch = entry.match(/(\d{4}\s*[-–]\s*(?:\d{4}|Present|Current))/i);
        if (dateMatch) dateRange = dateMatch[1];

        const bulletItems = entry.split(/bullet-list\(/);
        if (bulletItems.length > 1) {
          const bulletContent = bulletItems[1];
          const bulletMatches = bulletContent.matchAll(/\[\s*([^\]]*)\s*\]/g);
          for (const bm of bulletMatches) {
            const bulletText = bm[1].trim();
            if (bulletText && bulletText.length > 3) {
              bullets.push(bulletText);
            }
          }
        }

        if (expTitle || company) {
          cvData.experience.push({ title: expTitle, company, dateRange, bullets });
        }
      }
    } else if (sectionTitle.includes("education")) {
      const entries = section.split(/entry-heading\(/);
      for (let j = 1; j < entries.length; j++) {
        const entry = entries[j];
        const titleM = entry.match(/\[([^\]]*)\]/);
        let degree = "";
        let school = "";
        let dateRange = "";

        if (titleM) degree = titleM[1].trim();

        const remaining = entry.substring(entry.indexOf("]") + 1);
        const schoolMatch = remaining.match(/\[([^\]]*)\]/);
        if (schoolMatch) school = schoolMatch[1].trim();

        const dateMatch = entry.match(/(\d{4}\s*[-–]\s*(?:\d{4}|Present|Current))/i);
        if (dateMatch) dateRange = dateMatch[1];

        if (degree || school) {
          cvData.education.push({ degree, school, dateRange });
        }
      }
    } else if (sectionTitle.includes("skill")) {
      const skillText = section.replace(/#\w+(\([^)]*\))?/g, " ");
      const skillItems = skillText.matchAll(/\[([^\]]+)\]/g);
      for (const sm of skillItems) {
        const skillContent = sm[1].trim();
        if (skillContent.length > 1) {
          skillContent.split(/[,;]/).forEach((s) => {
            const trimmed = s.trim();
            if (trimmed && trimmed.length > 1) {
              cvData.skills.push(trimmed);
            }
          });
        }
      }
    } else if (sectionTitle.includes("certif")) {
      const entries = section.split(/entry-heading\(/);
      for (let j = 1; j < entries.length; j++) {
        const entry = entries[j];
        const titleM = entry.match(/\[([^\]]*)\]/);
        if (titleM) {
          cvData.certifications.push({ name: titleM[1].trim() });
        }
      }
    }
  }

  return cvData;
}

function setFont(doc: jsPDF, style: "normal" | "bold" = "normal") {
  doc.setFont("helvetica", style);
}

export async function generatePDFFromTypst(typstCode: string): Promise<jsPDF> {
  const { default: jsPDF } = await import("jspdf");
  const cvData = parseTypstToCVData(typstCode);
  return generatePDFFromCVDataInner(cvData, jsPDF);
}

export async function generatePDFFromCVData(cvData: CVData): Promise<jsPDF> {
  const { default: jsPDF } = await import("jspdf");
  return generatePDFFromCVDataInner(cvData, jsPDF);
}

function generatePDFFromCVDataInner(cvData: CVData, jsPDFClass: typeof jsPDF): jsPDF {
  const doc = new jsPDFClass({
    orientation: "portrait",
    unit: "in",
    format: "letter",
  });

  const pageWidth = 8.5;
  const contentWidth = pageWidth - 1.5;
  const leftMargin = 0.75;
  let y = 0.6;

  const accentColor: [number, number, number] = [22, 33, 62];
  const secondaryColor: [number, number, number] = [15, 52, 96];
  const mutedColor: [number, number, number] = [85, 85, 85];
  const textColor: [number, number, number] = [26, 26, 46];

  function checkPageBreak(needed: number): boolean {
    if (y + needed > 10.4) {
      doc.addPage();
      y = 0.6;
      return true;
    }
    return false;
  }

  // Name
  setFont(doc, "bold");
  doc.setFontSize(22);
  doc.setTextColor(...accentColor);
  doc.text(cvData.name || "Your Name", pageWidth / 2, y, { align: "center" });
  y += 0.35;

  // Contact Info
  setFont(doc, "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedColor);
  const contactParts = [cvData.email, cvData.phone, cvData.location, cvData.linkedin, cvData.website].filter(Boolean);
  if (contactParts.length > 0) {
    doc.text(contactParts.join("  |  "), pageWidth / 2, y, { align: "center" });
    y += 0.25;
  }

  // Divider
  doc.setDrawColor(...accentColor);
  doc.setLineWidth(0.02);
  doc.line(leftMargin, y, pageWidth - leftMargin, y);
  y += 0.25;

  function drawSectionHeading(title: string) {
    checkPageBreak(0.5);
    y += 0.15;
    setFont(doc, "bold");
    doc.setFontSize(12);
    doc.setTextColor(...accentColor);
    doc.text(title.toUpperCase(), leftMargin, y);
    y += 0.08;
    doc.setDrawColor(...accentColor);
    doc.setLineWidth(0.012);
    doc.line(leftMargin, y, pageWidth - leftMargin, y);
    y += 0.18;
  }

  function drawWrappedText(text: string, x: number, maxWidth: number, fontSize: number, color: [number, number, number], style: "normal" | "bold" = "normal"): number {
    setFont(doc, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      checkPageBreak(0.2);
      doc.text(line, x, y);
      y += fontSize * 0.014;
    }
    return y;
  }

  // Summary
  if (cvData.summary) {
    drawSectionHeading("Professional Summary");
    drawWrappedText(cvData.summary, leftMargin, contentWidth, 10.5, textColor);
    y += 0.1;
  }

  // Experience
  if (cvData.experience.length > 0) {
    drawSectionHeading("Experience");
    for (const exp of cvData.experience) {
      checkPageBreak(0.5);
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...textColor);
      doc.text(exp.title || "Position", leftMargin, y);

      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...mutedColor);
        doc.text(exp.dateRange, pageWidth - leftMargin, y, { align: "right" });
      }
      y += 0.17;

      if (exp.company) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...secondaryColor);
        doc.text(exp.company, leftMargin, y);
        y += 0.17;
      }

      for (const bullet of exp.bullets) {
        checkPageBreak(0.25);
        setFont(doc, "normal");
        doc.setFontSize(10);
        doc.setTextColor(...secondaryColor);
        doc.text("•", leftMargin + 0.15, y);

        setFont(doc, "normal");
        doc.setFontSize(10);
        doc.setTextColor(...textColor);
        const bulletLines = doc.splitTextToSize(bullet, contentWidth - 0.35);
        for (const line of bulletLines) {
          checkPageBreak(0.17);
          doc.text(line, leftMargin + 0.35, y);
          y += 0.15;
        }
      }
      y += 0.1;
    }
  }

  // Education
  if (cvData.education.length > 0) {
    drawSectionHeading("Education");
    for (const edu of cvData.education) {
      checkPageBreak(0.4);
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...textColor);
      doc.text(edu.degree || "Degree", leftMargin, y);

      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...mutedColor);
        doc.text(edu.dateRange, pageWidth - leftMargin, y, { align: "right" });
      }
      y += 0.17;

      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...secondaryColor);
        doc.text(edu.school, leftMargin, y);
        y += 0.17;
      }
      y += 0.08;
    }
  }

  // Skills
  if (cvData.skills.length > 0) {
    drawSectionHeading("Skills");
    const uniqueSkills = [...new Set(cvData.skills)];
    drawWrappedText(uniqueSkills.join("  •  "), leftMargin, contentWidth, 10, textColor);
    y += 0.1;
  }

  // Certifications
  if (cvData.certifications.length > 0) {
    drawSectionHeading("Certifications");
    for (const cert of cvData.certifications) {
      checkPageBreak(0.25);
      setFont(doc, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...secondaryColor);
      doc.text("•", leftMargin + 0.15, y);

      setFont(doc, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...textColor);

      let certText = cert.name;
      if (cert.issuer) certText += ` — ${cert.issuer}`;
      if (cert.date) certText += ` (${cert.date})`;

      const certLines = doc.splitTextToSize(certText, contentWidth - 0.35);
      for (const line of certLines) {
        checkPageBreak(0.17);
        doc.text(line, leftMargin + 0.35, y);
        y += 0.15;
      }
    }
  }

  return doc;
}

export async function compileTypstToPDF(typstCode: string): Promise<Blob | null> {
  try {
    const doc = await generatePDFFromTypst(typstCode);
    return doc.output("blob");
  } catch (error) {
    console.error("PDF generation error:", error);
    return null;
  }
}

export async function compileTypstToPDFUrl(typstCode: string): Promise<string | null> {
  const blob = await compileTypstToPDF(typstCode);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}
