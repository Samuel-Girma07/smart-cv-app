import jsPDF from "jspdf";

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

export function extractTypstCode(text: string): string | null {
  const regex = /```typst\s*\n([\s\S]*?)```/;
  const match = text.match(regex);
  return match ? match[1].trim() : null;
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

  // Alternative: look for large bold text at top
  if (!cvData.name) {
    const altNameMatch = typstCode.match(
      /text\(size:\s*\d+pt,\s*weight:\s*"bold"[^)]*,\s*"([^"]+)"\)/
    );
    if (altNameMatch) {
      cvData.name = altNameMatch[1];
    }
  }

  // Extract contact info
  const emailMatch = typstCode.match(
    /[\w.-]+@[\w.-]+\.\w+/
  );
  if (emailMatch) cvData.email = emailMatch[0];

  const phoneMatch = typstCode.match(
    /[\+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{7,15}/
  );
  if (phoneMatch) cvData.phone = phoneMatch[0];

  // Extract sections
  const sections = typstCode.split(/section-heading\(/);

  for (let i = 1; i < sections.length; i++) {
    const section = sections[i];
    const titleMatch = section.match(/\[([^\]]*)\]|"([^"]*)"/);

    if (!titleMatch) continue;
    const sectionTitle = (titleMatch[1] || titleMatch[2] || "")
      .toLowerCase()
      .trim();

    if (sectionTitle.includes("summary") || sectionTitle.includes("objective") || sectionTitle.includes("profile")) {
      // Extract summary text
      const summaryMatch = section.match(/\[([^\]]*(?:\][^\]]*)*)\]/s);
      if (summaryMatch) {
        cvData.summary = summaryMatch[1]
          .replace(/#\w+(\([^)]*\))?/g, "")
          .replace(/[\[\]]/g, "")
          .trim();
      }
    } else if (sectionTitle.includes("experience") || sectionTitle.includes("work") || sectionTitle.includes("employment")) {
      // Extract experience entries
      const entries = section.split(/entry-heading\(/);
      for (let j = 1; j < entries.length; j++) {
        const entry = entries[j];
        const titleM = entry.match(/\[([^\]]*)\]/);
        const parts = entry.split(/,\s*/);

        let expTitle = "";
        let company = "";
        let dateRange = "";
        let bullets: string[] = [];

        if (titleM) expTitle = titleM[1].trim();

        // Try to extract company and date
        const remaining = entry.substring(entry.indexOf("]") + 1);
        const compMatch = remaining.match(/\[([^\]]*)\]/);
        if (compMatch) company = compMatch[1].trim();

        // Date range - look for date-like patterns
        const dateMatch = entry.match(
          /(\d{4}\s*[-–]\s*(?:\d{4}|Present|Current))/i
        );
        if (dateMatch) dateRange = dateMatch[1];

        // Extract bullets
        const bulletItems = entry.split(/bullet-list\(/);
        if (bulletItems.length > 1) {
          const bulletContent = bulletItems[1];
          const bulletMatches = bulletContent.matchAll(
            /\[\s*([^\]]*)\s*\]/g
          );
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
        const parts = entry.split(/,\s*/);

        let degree = "";
        let school = "";
        let dateRange = "";
        let details = "";

        if (titleM) degree = titleM[1].trim();

        const remaining = entry.substring(entry.indexOf("]") + 1);
        const schoolMatch = remaining.match(/\[([^\]]*)\]/);
        if (schoolMatch) school = schoolMatch[1].trim();

        const dateMatch = entry.match(
          /(\d{4}\s*[-–]\s*(?:\d{4}|Present|Current))/i
        );
        if (dateMatch) dateRange = dateMatch[1];

        if (degree || school) {
          cvData.education.push({ degree, school, dateRange, details });
        }
      }
    } else if (sectionTitle.includes("skill")) {
      // Extract skills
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

export function generatePDFFromTypst(typstCode: string): jsPDF {
  const cvData = parseTypstToCVData(typstCode);
  return generatePDFFromCVData(cvData);
}

export function generatePDFFromCVData(cvData: CVData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "in",
    format: "letter",
  });

  const pageWidth = 8.5;
  const contentWidth = pageWidth - 1.5; // 0.75in margins on each side
  const leftMargin = 0.75;
  let y = 0.6;

  // Colors
  const accentColor: [number, number, number] = [22, 33, 62]; // #16213e
  const secondaryColor: [number, number, number] = [15, 52, 96]; // #0f3460
  const mutedColor: [number, number, number] = [85, 85, 85]; // #555555
  const dividerColor: [number, number, number] = [204, 204, 204]; // #cccccc
  const textColor: [number, number, number] = [26, 26, 46]; // #1a1a2e

  function checkPageBreak(needed: number): boolean {
    if (y + needed > 10.4) {
      doc.addPage();
      y = 0.6;
      return true;
    }
    return false;
  }

  // === NAME ===
  setFont(doc, "bold");
  doc.setFontSize(22);
  doc.setTextColor(...accentColor);
  doc.text(cvData.name || "Your Name", pageWidth / 2, y, { align: "center" });
  y += 0.35;

  // === CONTACT INFO ===
  setFont(doc, "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedColor);
  const contactParts = [
    cvData.email,
    cvData.phone,
    cvData.location,
    cvData.linkedin,
    cvData.website,
  ].filter(Boolean);
  if (contactParts.length > 0) {
    const contactLine = contactParts.join("  |  ");
    doc.text(contactLine, pageWidth / 2, y, { align: "center" });
    y += 0.25;
  }

  // === DIVIDER ===
  doc.setDrawColor(...accentColor);
  doc.setLineWidth(0.02);
  doc.line(leftMargin, y, pageWidth - leftMargin, y);
  y += 0.25;

  // === HELPER: Section Heading ===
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

  // === HELPER: Wrapped text ===
  function drawWrappedText(
    text: string,
    x: number,
    maxWidth: number,
    fontSize: number,
    color: [number, number, number],
    style: "normal" | "bold" = "normal"
  ): number {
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

  // === PROFESSIONAL SUMMARY ===
  if (cvData.summary) {
    drawSectionHeading("Professional Summary");
    drawWrappedText(cvData.summary, leftMargin, contentWidth, 10.5, textColor);
    y += 0.1;
  }

  // === EXPERIENCE ===
  if (cvData.experience.length > 0) {
    drawSectionHeading("Experience");

    for (const exp of cvData.experience) {
      checkPageBreak(0.5);

      // Title and date on same line
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...textColor);
      const titleText = exp.title || "Position";
      const titleWidth = doc.getTextWidth(titleText);

      setFont(doc, "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(...mutedColor);
      if (exp.dateRange) {
        doc.text(exp.dateRange, pageWidth - leftMargin, y, { align: "right" });
      }

      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...textColor);
      doc.text(titleText, leftMargin, y);
      y += 0.17;

      // Company
      if (exp.company) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...secondaryColor);
        doc.text(exp.company, leftMargin, y);
        y += 0.17;
      }

      // Bullets
      for (const bullet of exp.bullets) {
        checkPageBreak(0.25);
        setFont(doc, "normal");
        doc.setFontSize(10);
        doc.setTextColor(...secondaryColor);
        doc.text("•", leftMargin + 0.15, y);

        setFont(doc, "normal");
        doc.setFontSize(10);
        doc.setTextColor(...textColor);
        const bulletLines = doc.splitTextToSize(
          bullet,
          contentWidth - 0.35
        );
        for (const line of bulletLines) {
          checkPageBreak(0.17);
          doc.text(line, leftMargin + 0.35, y);
          y += 0.15;
        }
      }

      y += 0.1;
    }
  }

  // === EDUCATION ===
  if (cvData.education.length > 0) {
    drawSectionHeading("Education");

    for (const edu of cvData.education) {
      checkPageBreak(0.4);

      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...textColor);
      const degreeText = edu.degree || "Degree";
      doc.text(degreeText, leftMargin, y);

      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...mutedColor);
        doc.text(edu.dateRange, pageWidth - leftMargin, y, {
          align: "right",
        });
      }

      y += 0.17;

      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...secondaryColor);
        doc.text(edu.school, leftMargin, y);
        y += 0.17;
      }

      if (edu.details) {
        drawWrappedText(edu.details, leftMargin, contentWidth, 9.5, textColor);
      }

      y += 0.08;
    }
  }

  // === SKILLS ===
  if (cvData.skills.length > 0) {
    drawSectionHeading("Skills");

    // Render skills as a flowing list
    setFont(doc, "normal");
    doc.setFontSize(10);
    doc.setTextColor(...textColor);

    const uniqueSkills = [...new Set(cvData.skills)];
    const skillsText = uniqueSkills.join("  •  ");
    drawWrappedText(skillsText, leftMargin, contentWidth, 10, textColor);
    y += 0.1;
  }

  // === CERTIFICATIONS ===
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

export async function compileTypstToPDF(
  typstCode: string
): Promise<Blob | null> {
  try {
    // Primary: Parse Typst and generate PDF via jsPDF
    const doc = generatePDFFromTypst(typstCode);
    const pdfBlob = doc.output("blob");
    return pdfBlob;
  } catch (error) {
    console.error("PDF generation error:", error);
    return null;
  }
}

export async function compileTypstToPDFUrl(
  typstCode: string
): Promise<string | null> {
  const blob = await compileTypstToPDF(typstCode);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}
