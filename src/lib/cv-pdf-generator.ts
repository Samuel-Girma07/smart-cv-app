import type jsPDF from "jspdf";

export type { CVData } from "./cv-store";

// Professional color palette
const COLORS = {
  sidebar: [30, 41, 59] as [number, number, number],        // slate-800
  sidebarText: [255, 255, 255] as [number, number, number],  // white
  sidebarMuted: [148, 163, 184] as [number, number, number], // slate-400
  accent: [16, 185, 129] as [number, number, number],        // emerald-500
  accentDark: [5, 150, 105] as [number, number, number],     // emerald-600
  mainText: [15, 23, 42] as [number, number, number],        // slate-900
  mutedText: [100, 116, 139] as [number, number, number],    // slate-500
  sectionLine: [16, 185, 129] as [number, number, number],   // emerald-500
  lightBg: [241, 245, 249] as [number, number, number],      // slate-100
};

function setFont(doc: jsPDF, style: "normal" | "bold" | "italic" = "normal") {
  doc.setFont("helvetica", style);
}

export async function generatePDFFromCVData(cvData: import("./cv-store").CVData): Promise<jsPDF> {
  const { default: jsPDF } = await import("jspdf");
  return generatePDFInner(cvData, jsPDF);
}

function generatePDFInner(cvData: import("./cv-store").CVData, jsPDFClass: typeof jsPDF): jsPDF {
  const doc = new jsPDFClass({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const sidebarWidth = 72;
  const mainLeft = sidebarWidth + 6;
  const mainWidth = pageWidth - mainLeft - 12;
  const sidebarLeft = 4;
  const sidebarContentWidth = sidebarWidth - 8;

  let y = 0;

  function checkPageBreak(needed: number): boolean {
    if (y + needed > pageHeight - 12) {
      doc.addPage();
      // Redraw sidebar bg on new page
      doc.setFillColor(...COLORS.sidebar);
      doc.rect(0, 0, sidebarWidth, pageHeight, "F");
      y = 12;
      return true;
    }
    return false;
  }

  // ============================
  // SIDEBAR BACKGROUND
  // ============================
  doc.setFillColor(...COLORS.sidebar);
  doc.rect(0, 0, sidebarWidth, pageHeight, "F");

  // ============================
  // SIDEBAR - Name & Contact
  // ============================
  y = 18;

  // Accent bar at top of sidebar
  doc.setFillColor(...COLORS.accent);
  doc.rect(0, 0, sidebarWidth, 4, "F");

  // Name
  if (cvData.name) {
    setFont(doc, "bold");
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.sidebarText);
    const nameLines = doc.splitTextToSize(cvData.name, sidebarContentWidth);
    for (const line of nameLines) {
      doc.text(line, sidebarWidth / 2, y, { align: "center" });
      y += 6;
    }
    y += 2;
  }

  // Accent divider under name
  doc.setFillColor(...COLORS.accent);
  doc.rect(sidebarLeft + 8, y, sidebarContentWidth - 16, 0.8, "F");
  y += 6;

  // Contact details
  setFont(doc, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.sidebarMuted);

  const contactItems = [
    cvData.email,
    cvData.phone,
    cvData.location,
    cvData.linkedin,
    cvData.website,
  ].filter(Boolean);

  for (const item of contactItems) {
    const lines = doc.splitTextToSize(item, sidebarContentWidth);
    for (const line of lines) {
      doc.text(line, sidebarWidth / 2, y, { align: "center" });
      y += 4;
    }
    y += 1;
  }

  y += 4;

  // ============================
  // SIDEBAR - Skills
  // ============================
  if (cvData.skills.length > 0) {
    drawSidebarSection(doc, "SKILLS", y);
    y += 8;

    setFont(doc, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.sidebarText);

    // Render skills as pill-like items
    const uniqueSkills = [...new Set(cvData.skills)];
    let skillY = y;
    let skillX = sidebarLeft + 2;
    const skillLineHeight = 6;
    const skillGap = 2;

    for (const skill of uniqueSkills) {
      const textWidth = doc.getTextWidth(skill);
      const pillWidth = textWidth + 4;

      if (skillX + pillWidth > sidebarWidth - 4) {
        skillX = sidebarLeft + 2;
        skillY += skillLineHeight + skillGap;
      }

      // Pill background
      doc.setFillColor(51, 65, 85); // slate-700
      doc.roundedRect(skillX, skillY - 3.2, pillWidth, 5.5, 1.5, 1.5, "F");

      // Pill text
      doc.setTextColor(...COLORS.sidebarText);
      doc.text(skill, skillX + 2, skillY);
      skillX += pillWidth + skillGap;
    }

    y = skillY + skillLineHeight + 6;
  }

  // ============================
  // SIDEBAR - Certifications
  // ============================
  if (cvData.certifications.length > 0) {
    drawSidebarSection(doc, "CERTIFICATIONS", y);
    y += 8;

    setFont(doc, "normal");
    doc.setFontSize(8.5);

    for (const cert of cvData.certifications) {
      checkPageBreak(10);

      doc.setTextColor(...COLORS.sidebarText);
      const certLines = doc.splitTextToSize(cert.name, sidebarContentWidth);
      for (const line of certLines) {
        doc.text(line, sidebarLeft + 2, y);
        y += 4;
      }

      if (cert.issuer || cert.date) {
        doc.setTextColor(...COLORS.sidebarMuted);
        doc.setFontSize(7.5);
        const subText = [cert.issuer, cert.date].filter(Boolean).join(" · ");
        doc.text(subText, sidebarLeft + 2, y);
        y += 4;
      }

      setFont(doc, "normal");
      doc.setFontSize(8.5);
      y += 2;
    }
  }

  // ============================
  // SIDEBAR - Education (if space permits, otherwise goes to main)
  // ============================
  if (cvData.education.length > 0) {
    drawSidebarSection(doc, "EDUCATION", y);
    y += 8;

    for (const edu of cvData.education) {
      checkPageBreak(16);

      setFont(doc, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.sidebarText);
      const degreeLines = doc.splitTextToSize(edu.degree, sidebarContentWidth);
      for (const line of degreeLines) {
        doc.text(line, sidebarLeft + 2, y);
        y += 4;
      }

      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.sidebarMuted);
        const schoolLines = doc.splitTextToSize(edu.school, sidebarContentWidth);
        for (const line of schoolLines) {
          doc.text(line, sidebarLeft + 2, y);
          y += 3.5;
        }
      }

      if (edu.dateRange) {
        setFont(doc, "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.accent);
        doc.text(edu.dateRange, sidebarLeft + 2, y);
        y += 4;
      }

      y += 3;
    }
  }

  // ============================
  // MAIN CONTENT AREA
  // ============================
  y = 18;

  // Professional Summary
  if (cvData.summary) {
    drawMainSection(doc, "PROFESSIONAL SUMMARY", y, mainLeft, mainWidth);
    y += 10;

    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.mainText);
    const summaryLines = doc.splitTextToSize(cvData.summary, mainWidth);
    for (const line of summaryLines) {
      doc.text(line, mainLeft, y);
      y += 4.5;
    }
    y += 6;
  }

  // Experience
  if (cvData.experience.length > 0) {
    drawMainSection(doc, "PROFESSIONAL EXPERIENCE", y, mainLeft, mainWidth);
    y += 10;

    for (let i = 0; i < cvData.experience.length; i++) {
      const exp = cvData.experience[i];
      checkPageBreak(24);

      // Title row with date on right
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...COLORS.mainText);
      const titleLines = doc.splitTextToSize(exp.title, mainWidth - 40);
      doc.text(titleLines[0], mainLeft, y);

      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.mutedText);
        doc.text(exp.dateRange, mainLeft + mainWidth, y, { align: "right" });
      }
      y += 5;

      // Company
      if (exp.company) {
        setFont(doc, "italic");
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.accentDark);
        doc.text(exp.company, mainLeft, y);
        y += 5;
      }

      // Bullets with accent markers
      for (const bullet of exp.bullets) {
        checkPageBreak(8);

        // Accent bullet marker
        doc.setFillColor(...COLORS.accent);
        doc.circle(mainLeft + 1.5, y - 1, 1, "F");

        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.mainText);
        const bulletLines = doc.splitTextToSize(bullet, mainWidth - 8);
        for (const line of bulletLines) {
          doc.text(line, mainLeft + 5, y);
          y += 4.2;
        }
        y += 1;
      }

      // Separator between entries (not after last)
      if (i < cvData.experience.length - 1) {
        y += 2;
        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.2);
        doc.line(mainLeft, y, mainLeft + mainWidth * 0.3, y);
        y += 5;
      }
    }
    y += 4;
  }

  // Education (also in main if summary/experience is short)
  if (cvData.education.length > 0 && cvData.experience.length > 2) {
    // Education already in sidebar, skip in main
  } else if (cvData.education.length > 0) {
    drawMainSection(doc, "EDUCATION", y, mainLeft, mainWidth);
    y += 10;

    for (const edu of cvData.education) {
      checkPageBreak(14);

      setFont(doc, "bold");
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.mainText);
      doc.text(edu.degree, mainLeft, y);

      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.mutedText);
        doc.text(edu.dateRange, mainLeft + mainWidth, y, { align: "right" });
      }
      y += 5;

      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.mutedText);
        doc.text(edu.school, mainLeft, y);
        y += 4;
      }

      if (edu.details) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.mutedText);
        const detailLines = doc.splitTextToSize(edu.details, mainWidth);
        for (const line of detailLines) {
          doc.text(line, mainLeft, y);
          y += 3.8;
        }
      }
      y += 3;
    }
  }

  // Skills in main area (if no sidebar, but we always have sidebar so this is fallback)
  if (cvData.skills.length > 0 && cvData.experience.length === 0 && cvData.education.length === 0) {
    drawMainSection(doc, "SKILLS", y, mainLeft, mainWidth);
    y += 10;

    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.mainText);
    const uniqueSkills = [...new Set(cvData.skills)];
    doc.text(uniqueSkills.join("  •  "), mainLeft, y);
  }

  return doc;
}

function drawSidebarSection(doc: jsPDF, title: string, y: number) {
  // Section title
  setFont(doc, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.accent);
  doc.text(title, sidebarLeft + 2, y);

  // Underline
  y += 2;
  doc.setFillColor(...COLORS.accent);
  doc.rect(sidebarLeft + 2, y, 30, 0.6, "F");
}

const sidebarLeft = 4;

function drawMainSection(doc: jsPDF, title: string, y: number, left: number, width: number) {
  // Section title
  setFont(doc, "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...COLORS.mainText);
  doc.text(title, left, y);

  // Accent underline
  y += 3;
  doc.setFillColor(...COLORS.accent);
  doc.rect(left, y, width, 0.8, "F");
}

export async function compileCVToPDFUrl(cvData: import("./cv-store").CVData): Promise<string | null> {
  try {
    const doc = await generatePDFFromCVData(cvData);
    const blob = doc.output("blob");
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("PDF generation error:", error);
    return null;
  }
}
