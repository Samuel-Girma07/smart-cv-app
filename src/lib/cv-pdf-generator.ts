import type jsPDF from "jspdf";
import type { CVData, CVTemplate, CVTheme } from "./cv-store";
import { THEME_COLORS } from "./cv-store";

// ============ Theme color helper ============
function getThemeColors(theme: CVTheme) {
  return THEME_COLORS[theme] || THEME_COLORS.emerald;
}

// ============ Font helper ============
function setFont(doc: jsPDF, style: "normal" | "bold" | "italic" = "normal") {
  doc.setFont("helvetica", style);
}

// ============ Public API ============
export async function generatePDFFromCVData(
  cvData: CVData,
  template: CVTemplate = "classic",
  theme: CVTheme = "emerald"
): Promise<jsPDF> {
  const { default: jsPDF } = await import("jspdf");
  return generatePDFInner(cvData, jsPDF, template, theme);
}

function generatePDFInner(
  cvData: CVData,
  jsPDFClass: typeof jsPDF,
  template: CVTemplate,
  theme: CVTheme
): jsPDF {
  switch (template) {
    case "modern":
      return generateModernTemplate(cvData, jsPDFClass, theme);
    case "executive":
      return generateExecutiveTemplate(cvData, jsPDFClass, theme);
    case "creative":
      return generateCreativeTemplate(cvData, jsPDFClass, theme);
    case "classic":
    default:
      return generateClassicTemplate(cvData, jsPDFClass, theme);
  }
}

export async function compileCVToPDFUrl(
  cvData: CVData,
  template: CVTemplate = "classic",
  theme: CVTheme = "emerald"
): Promise<string | null> {
  try {
    const doc = await generatePDFFromCVData(cvData, template, theme);
    const blob = doc.output("blob");
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("PDF generation error:", error);
    return null;
  }
}

// ============================================================================
// TEMPLATE 1: CLASSIC PROFESSIONAL (sidebar + main)
// ============================================================================
function generateClassicTemplate(cvData: CVData, jsPDFClass: typeof jsPDF, theme: CVTheme): jsPDF {
  const doc = new jsPDFClass({ orientation: "portrait", unit: "mm", format: "a4" });
  const colors = getThemeColors(theme);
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
      doc.setFillColor(...colors.sidebar);
      doc.rect(0, 0, sidebarWidth, pageHeight, "F");
      y = 12;
      return true;
    }
    return false;
  }

  // Sidebar background
  doc.setFillColor(...colors.sidebar);
  doc.rect(0, 0, sidebarWidth, pageHeight, "F");

  // Accent bar at top
  doc.setFillColor(...colors.accent);
  doc.rect(0, 0, sidebarWidth, 4, "F");

  // === SIDEBAR ===
  y = 18;

  if (cvData.name) {
    setFont(doc, "bold");
    doc.setFontSize(16);
    doc.setTextColor(...colors.sidebarMuted.map(() => 255) as [number, number, number]);
    const nameLines = doc.splitTextToSize(cvData.name, sidebarContentWidth);
    for (const line of nameLines) {
      doc.text(line, sidebarWidth / 2, y, { align: "center" });
      y += 6;
    }
    y += 2;
  }

  // Divider under name
  doc.setFillColor(...colors.accent);
  doc.rect(sidebarLeft + 8, y, sidebarContentWidth - 16, 0.8, "F");
  y += 6;

  // Contact
  setFont(doc, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.sidebarMuted);
  const contactItems = [cvData.email, cvData.phone, cvData.location, cvData.linkedin, cvData.website].filter(Boolean);
  for (const item of contactItems) {
    const lines = doc.splitTextToSize(item, sidebarContentWidth);
    for (const line of lines) {
      doc.text(line, sidebarWidth / 2, y, { align: "center" });
      y += 4;
    }
    y += 1;
  }
  y += 4;

  // Skills
  if (cvData.skills.length > 0) {
    drawSidebarSection(doc, "SKILLS", y, colors);
    y += 8;
    setFont(doc, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    const uniqueSkills = [...new Set(cvData.skills)];
    let skillY = y;
    let skillX = sidebarLeft + 2;
    for (const skill of uniqueSkills) {
      const textWidth = doc.getTextWidth(skill);
      const pillWidth = textWidth + 4;
      if (skillX + pillWidth > sidebarWidth - 4) {
        skillX = sidebarLeft + 2;
        skillY += 8;
      }
      if (skillY > pageHeight - 12) {
        doc.addPage();
        doc.setFillColor(...colors.sidebar);
        doc.rect(0, 0, sidebarWidth, pageHeight, "F");
        skillY = 12;
        skillX = sidebarLeft + 2;
      }
      doc.setFillColor(51, 65, 85);
      doc.roundedRect(skillX, skillY - 3.2, pillWidth, 5.5, 1.5, 1.5, "F");
      doc.setTextColor(255, 255, 255);
      doc.text(skill, skillX + 2, skillY);
      skillX += pillWidth + 2;
    }
    y = skillY + 8;
  }

  // Certifications
  if (cvData.certifications.length > 0) {
    drawSidebarSection(doc, "CERTIFICATIONS", y, colors);
    y += 8;
    setFont(doc, "normal");
    doc.setFontSize(8.5);
    for (const cert of cvData.certifications) {
      checkPageBreak(10);
      doc.setTextColor(255, 255, 255);
      const certLines = doc.splitTextToSize(cert.name, sidebarContentWidth);
      for (const line of certLines) { doc.text(line, sidebarLeft + 2, y); y += 4; }
      if (cert.issuer || cert.date) {
        doc.setTextColor(...colors.sidebarMuted);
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

  // Education in sidebar
  if (cvData.education.length > 0) {
    drawSidebarSection(doc, "EDUCATION", y, colors);
    y += 8;
    for (const edu of cvData.education) {
      checkPageBreak(16);
      setFont(doc, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      const degreeLines = doc.splitTextToSize(edu.degree, sidebarContentWidth);
      for (const line of degreeLines) { doc.text(line, sidebarLeft + 2, y); y += 4; }
      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(...colors.sidebarMuted);
        const schoolLines = doc.splitTextToSize(edu.school, sidebarContentWidth);
        for (const line of schoolLines) { doc.text(line, sidebarLeft + 2, y); y += 3.5; }
      }
      if (edu.dateRange) {
        setFont(doc, "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(...colors.accent);
        doc.text(edu.dateRange, sidebarLeft + 2, y);
        y += 4;
      }
      y += 3;
    }
  }

  // === MAIN CONTENT ===
  y = 18;

  if (cvData.summary) {
    drawMainSection(doc, "PROFESSIONAL SUMMARY", y, mainLeft, mainWidth, colors);
    y += 10;
    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const summaryLines = doc.splitTextToSize(cvData.summary, mainWidth);
    for (const line of summaryLines) { doc.text(line, mainLeft, y); y += 4.5; }
    y += 6;
  }

  if (cvData.experience.length > 0) {
    drawMainSection(doc, "PROFESSIONAL EXPERIENCE", y, mainLeft, mainWidth, colors);
    y += 10;
    for (let i = 0; i < cvData.experience.length; i++) {
      const exp = cvData.experience[i];
      checkPageBreak(24);
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      const titleLines = doc.splitTextToSize(exp.title, mainWidth - 40);
      doc.text(titleLines[0], mainLeft, y);
      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(exp.dateRange, mainLeft + mainWidth, y, { align: "right" });
      }
      y += 5;
      if (exp.company) {
        setFont(doc, "italic");
        doc.setFontSize(9);
        doc.setTextColor(...colors.primaryDark);
        doc.text(exp.company, mainLeft, y);
        y += 5;
      }
      for (const bullet of exp.bullets) {
        checkPageBreak(8);
        doc.setFillColor(...colors.accent);
        doc.circle(mainLeft + 1.5, y - 1, 1, "F");
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        const bulletLines = doc.splitTextToSize(bullet, mainWidth - 8);
        for (const line of bulletLines) { doc.text(line, mainLeft + 5, y); y += 4.2; }
        y += 1;
      }
      if (i < cvData.experience.length - 1) {
        y += 2;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(mainLeft, y, mainLeft + mainWidth * 0.3, y);
        y += 5;
      }
    }
    y += 4;
  }

  // Education in main if experience is short
  if (cvData.education.length > 0 && cvData.experience.length <= 2) {
    drawMainSection(doc, "EDUCATION", y, mainLeft, mainWidth, colors);
    y += 10;
    for (const edu of cvData.education) {
      checkPageBreak(14);
      setFont(doc, "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.degree, mainLeft, y);
      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(edu.dateRange, mainLeft + mainWidth, y, { align: "right" });
      }
      y += 5;
      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(edu.school, mainLeft, y);
        y += 4;
      }
      if (edu.details) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        const detailLines = doc.splitTextToSize(edu.details, mainWidth);
        for (const line of detailLines) { doc.text(line, mainLeft, y); y += 3.8; }
      }
      y += 3;
    }
  }

  return doc;
}

// ============================================================================
// TEMPLATE 2: MODERN CLEAN (single column, full width)
// ============================================================================
function generateModernTemplate(cvData: CVData, jsPDFClass: typeof jsPDF, theme: CVTheme): jsPDF {
  const doc = new jsPDFClass({ orientation: "portrait", unit: "mm", format: "a4" });
  const colors = getThemeColors(theme);
  const pageWidth = 210;
  const pageHeight = 297;
  const marginLeft = 20;
  const marginRight = 20;
  const contentWidth = pageWidth - marginLeft - marginRight;

  let y = 0;

  function checkPageBreak(needed: number): boolean {
    if (y + needed > pageHeight - 15) {
      doc.addPage();
      y = 20;
      return true;
    }
    return false;
  }

  // Top accent bar
  doc.setFillColor(...colors.accent);
  doc.rect(0, 0, pageWidth, 5, "F");

  y = 18;

  // Name
  if (cvData.name) {
    setFont(doc, "bold");
    doc.setFontSize(26);
    doc.setTextColor(15, 23, 42);
    doc.text(cvData.name, marginLeft, y);
    y += 9;
  }

  // Contact line
  const contactParts = [cvData.email, cvData.phone, cvData.location, cvData.linkedin, cvData.website].filter(Boolean);
  if (contactParts.length > 0) {
    setFont(doc, "normal");
    doc.setFontSize(9);
    doc.setTextColor(...colors.primary);
    const contactLine = contactParts.join("  |  ");
    const contactLines = doc.splitTextToSize(contactLine, contentWidth);
    for (const line of contactLines) {
      doc.text(line, marginLeft, y);
      y += 4.5;
    }
  }

  // Divider
  y += 2;
  doc.setFillColor(...colors.accent);
  doc.rect(marginLeft, y, contentWidth, 0.8, "F");
  y += 8;

  // Summary
  if (cvData.summary) {
    drawModernSection(doc, "PROFESSIONAL SUMMARY", y, marginLeft, contentWidth, colors);
    y += 9;
    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(50, 50, 50);
    const summaryLines = doc.splitTextToSize(cvData.summary, contentWidth);
    for (const line of summaryLines) { doc.text(line, marginLeft, y); y += 4.5; }
    y += 6;
  }

  // Experience
  if (cvData.experience.length > 0) {
    drawModernSection(doc, "PROFESSIONAL EXPERIENCE", y, marginLeft, contentWidth, colors);
    y += 9;
    for (let i = 0; i < cvData.experience.length; i++) {
      const exp = cvData.experience[i];
      checkPageBreak(20);

      // Title and date on same line
      setFont(doc, "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(exp.title, marginLeft, y);
      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(...colors.primary);
        doc.text(exp.dateRange, marginLeft + contentWidth, y, { align: "right" });
      }
      y += 5;

      if (exp.company) {
        setFont(doc, "italic");
        doc.setFontSize(9.5);
        doc.setTextColor(80, 80, 80);
        doc.text(exp.company, marginLeft, y);
        y += 5;
      }

      for (const bullet of exp.bullets) {
        checkPageBreak(8);
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        const bulletLines = doc.splitTextToSize("•  " + bullet, contentWidth - 4);
        for (const line of bulletLines) { doc.text(line, marginLeft + 4, y); y += 4.2; }
        y += 0.5;
      }

      if (i < cvData.experience.length - 1) { y += 4; }
    }
    y += 4;
  }

  // Education
  if (cvData.education.length > 0) {
    drawModernSection(doc, "EDUCATION", y, marginLeft, contentWidth, colors);
    y += 9;
    for (const edu of cvData.education) {
      checkPageBreak(14);
      setFont(doc, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.degree, marginLeft, y);
      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(...colors.primary);
        doc.text(edu.dateRange, marginLeft + contentWidth, y, { align: "right" });
      }
      y += 5;
      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.text(edu.school, marginLeft, y);
        y += 4;
      }
      if (edu.details) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 100, 100);
        const detailLines = doc.splitTextToSize(edu.details, contentWidth);
        for (const line of detailLines) { doc.text(line, marginLeft, y); y += 3.8; }
      }
      y += 4;
    }
    y += 2;
  }

  // Skills
  if (cvData.skills.length > 0) {
    drawModernSection(doc, "SKILLS", y, marginLeft, contentWidth, colors);
    y += 9;
    const uniqueSkills = [...new Set(cvData.skills)];

    // Skills as pills
    let skillX = marginLeft;
    let skillY = y;
    for (const skill of uniqueSkills) {
      const textWidth = doc.getTextWidth(skill);
      const pillWidth = textWidth + 6;
      const pillHeight = 6;
      if (skillX + pillWidth > pageWidth - marginRight) {
        skillX = marginLeft;
        skillY += pillHeight + 3;
      }
      doc.setFillColor(...colors.primaryLight);
      doc.roundedRect(skillX, skillY - 3.5, pillWidth, pillHeight, 2, 2, "F");
      doc.setTextColor(255, 255, 255);
      setFont(doc, "normal");
      doc.setFontSize(8);
      doc.text(skill, skillX + 3, skillY);
      skillX += pillWidth + 3;
    }
    y = skillY + 10;
  }

  // Certifications
  if (cvData.certifications.length > 0) {
    drawModernSection(doc, "CERTIFICATIONS", y, marginLeft, contentWidth, colors);
    y += 9;
    for (const cert of cvData.certifications) {
      checkPageBreak(8);
      setFont(doc, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(cert.name, marginLeft, y);
      if (cert.issuer || cert.date) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 100, 100);
        const sub = [cert.issuer, cert.date].filter(Boolean).join(" · ");
        doc.text("  —  " + sub, marginLeft + doc.getTextWidth(cert.name), y);
      }
      y += 5;
    }
  }

  // Bottom accent bar
  doc.setFillColor(...colors.accent);
  doc.rect(0, pageHeight - 3, pageWidth, 3, "F");

  return doc;
}

// ============================================================================
// TEMPLATE 3: EXECUTIVE (top banner + two-column)
// ============================================================================
function generateExecutiveTemplate(cvData: CVData, jsPDFClass: typeof jsPDF, theme: CVTheme): jsPDF {
  const doc = new jsPDFClass({ orientation: "portrait", unit: "mm", format: "a4" });
  const colors = getThemeColors(theme);
  const pageWidth = 210;
  const pageHeight = 297;

  let y = 0;

  function checkPageBreak(needed: number): boolean {
    if (y + needed > pageHeight - 15) {
      doc.addPage();
      // Top accent on new page
      doc.setFillColor(...colors.sidebar);
      doc.rect(0, 0, pageWidth, 3, "F");
      y = 12;
      return true;
    }
    return false;
  }

  function checkColumnPageBreak(colY: number, needed: number): number {
    if (colY + needed > pageHeight - 15) {
      doc.addPage();
      doc.setFillColor(...colors.sidebar);
      doc.rect(0, 0, pageWidth, 3, "F");
      return 12;
    }
    return colY;
  }

  // Top banner area
  const bannerHeight = cvData.name ? 42 : 10;
  doc.setFillColor(...colors.sidebar);
  doc.rect(0, 0, pageWidth, bannerHeight, "F");

  // Accent line at very top
  doc.setFillColor(...colors.accent);
  doc.rect(0, 0, pageWidth, 3, "F");

  y = 15;

  // Name in banner
  if (cvData.name) {
    setFont(doc, "bold");
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text(cvData.name.toUpperCase(), 20, y);
    y += 8;

    // Contact in banner
    const contactParts = [cvData.email, cvData.phone, cvData.location, cvData.linkedin, cvData.website].filter(Boolean);
    if (contactParts.length > 0) {
      setFont(doc, "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.sidebarMuted);
      const contactLine = contactParts.join("  |  ");
      const contactLines = doc.splitTextToSize(contactLine, pageWidth - 40);
      for (const line of contactLines) {
        doc.text(line, 20, y);
        y += 4;
      }
    }
  }

  y = bannerHeight + 8;

  // Two-column layout below banner
  const col1Left = 20;
  const col1Width = (pageWidth - 40) * 0.6;
  const col2Left = col1Left + col1Width + 8;
  const col2Width = (pageWidth - 40) * 0.4;
  let col1Y = y;
  let col2Y = y;

  // Left column: Experience + Education
  if (cvData.summary) {
    col1Y = checkColumnPageBreak(col1Y, 15);
    drawExecSection(doc, "PROFESSIONAL SUMMARY", col1Y, col1Left, col1Width, colors);
    col1Y += 9;
    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(50, 50, 50);
    const summaryLines = doc.splitTextToSize(cvData.summary, col1Width);
    for (const line of summaryLines) { doc.text(line, col1Left, col1Y); col1Y += 4.5; }
    col1Y += 6;
  }

  if (cvData.experience.length > 0) {
    col1Y = checkColumnPageBreak(col1Y, 15);
    drawExecSection(doc, "PROFESSIONAL EXPERIENCE", col1Y, col1Left, col1Width, colors);
    col1Y += 9;
    for (let i = 0; i < cvData.experience.length; i++) {
      const exp = cvData.experience[i];
      col1Y = checkColumnPageBreak(col1Y, 20);

      setFont(doc, "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(exp.title, col1Left, col1Y);
      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(...colors.primary);
        doc.text(exp.dateRange, col1Left + col1Width, col1Y, { align: "right" });
      }
      col1Y += 4.5;

      if (exp.company) {
        setFont(doc, "italic");
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.text(exp.company, col1Left, col1Y);
        col1Y += 4.5;
      }

      for (const bullet of exp.bullets) {
        col1Y = checkColumnPageBreak(col1Y, 8);
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(50, 50, 50);
        const bulletLines = doc.splitTextToSize("▸  " + bullet, col1Width - 4);
        for (const line of bulletLines) { doc.text(line, col1Left + 4, col1Y); col1Y += 4; }
        col1Y += 0.5;
      }
      if (i < cvData.experience.length - 1) col1Y += 3;
    }
    col1Y += 4;
  }

  if (cvData.education.length > 0) {
    col1Y = checkColumnPageBreak(col1Y, 15);
    drawExecSection(doc, "EDUCATION", col1Y, col1Left, col1Width, colors);
    col1Y += 9;
    for (const edu of cvData.education) {
      col1Y = checkColumnPageBreak(col1Y, 14);
      setFont(doc, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.degree, col1Left, col1Y);
      if (edu.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(...colors.primary);
        doc.text(edu.dateRange, col1Left + col1Width, col1Y, { align: "right" });
      }
      col1Y += 4.5;
      if (edu.school) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(80, 80, 80);
        doc.text(edu.school, col1Left, col1Y);
        col1Y += 4;
      }
      if (edu.details) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        const lines = doc.splitTextToSize(edu.details, col1Width);
        for (const line of lines) { doc.text(line, col1Left, col1Y); col1Y += 3.5; }
      }
      col1Y += 3;
    }
  }

  // Right column: Skills + Certifications
  if (cvData.skills.length > 0) {
    col2Y = checkColumnPageBreak(col2Y, 15);
    drawExecSection(doc, "SKILLS", col2Y, col2Left, col2Width, colors);
    col2Y += 9;
    const uniqueSkills = [...new Set(cvData.skills)];
    for (const skill of uniqueSkills) {
      col2Y = checkColumnPageBreak(col2Y, 8);
      setFont(doc, "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(50, 50, 50);

      // Skill with bullet bar
      doc.setFillColor(...colors.accent);
      doc.rect(col2Left, col2Y - 2, 2, 2, "F");
      doc.text(skill, col2Left + 5, col2Y);
      col2Y += 5;
    }
    col2Y += 4;
  }

  if (cvData.certifications.length > 0) {
    col2Y = checkColumnPageBreak(col2Y, 15);
    drawExecSection(doc, "CERTIFICATIONS", col2Y, col2Left, col2Width, colors);
    col2Y += 9;
    for (const cert of cvData.certifications) {
      col2Y = checkColumnPageBreak(col2Y, 10);
      setFont(doc, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      const certLines = doc.splitTextToSize(cert.name, col2Width);
      for (const line of certLines) { doc.text(line, col2Left, col2Y); col2Y += 4; }
      if (cert.issuer || cert.date) {
        setFont(doc, "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        const sub = [cert.issuer, cert.date].filter(Boolean).join(" · ");
        doc.text(sub, col2Left, col2Y);
        col2Y += 4;
      }
      col2Y += 2;
    }
  }

  return doc;
}

// ============================================================================
// TEMPLATE 4: CREATIVE BOLD (accent bars, bold typography)
// ============================================================================
function generateCreativeTemplate(cvData: CVData, jsPDFClass: typeof jsPDF, theme: CVTheme): jsPDF {
  const doc = new jsPDFClass({ orientation: "portrait", unit: "mm", format: "a4" });
  const colors = getThemeColors(theme);
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  let y = 0;

  function checkPageBreak(needed: number): boolean {
    if (y + needed > pageHeight - 15) {
      doc.addPage();
      // Side accent on new page
      doc.setFillColor(...colors.accent);
      doc.rect(0, 0, 4, pageHeight, "F");
      y = 15;
      return true;
    }
    return false;
  }

  // Left accent bar
  doc.setFillColor(...colors.accent);
  doc.rect(0, 0, 4, pageHeight, "F");

  // Top accent bar
  doc.setFillColor(...colors.sidebar);
  doc.rect(0, 0, pageWidth, 3, "F");

  y = 14;

  // Name
  if (cvData.name) {
    setFont(doc, "bold");
    doc.setFontSize(28);
    doc.setTextColor(15, 23, 42);
    doc.text(cvData.name, margin, y);
    y += 9;

    // Accent underline
    doc.setFillColor(...colors.accent);
    const nameWidth = doc.getTextWidth(cvData.name);
    doc.rect(margin, y, Math.min(nameWidth, contentWidth), 1.5, "F");
    y += 5;
  }

  // Contact
  const contactParts = [cvData.email, cvData.phone, cvData.location, cvData.linkedin, cvData.website].filter(Boolean);
  if (contactParts.length > 0) {
    setFont(doc, "normal");
    doc.setFontSize(9);
    doc.setTextColor(...colors.primary);
    const contactLine = contactParts.join("  •  ");
    const contactLines = doc.splitTextToSize(contactLine, contentWidth);
    for (const line of contactLines) {
      doc.text(line, margin, y);
      y += 4.5;
    }
  }
  y += 6;

  // Summary with background
  if (cvData.summary) {
    drawCreativeSection(doc, "ABOUT ME", y, margin, contentWidth, colors);
    y += 9;

    // Light background for summary
    const summaryLines = doc.splitTextToSize(cvData.summary, contentWidth - 8);
    const summaryHeight = summaryLines.length * 4.5 + 8;
    doc.setFillColor(...colors.primaryLight.map(c => Math.min(245, c + 60)) as [number, number, number]);
    doc.roundedRect(margin, y - 3, contentWidth, summaryHeight, 2, 2, "F");

    setFont(doc, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(50, 50, 50);
    for (const line of summaryLines) { doc.text(line, margin + 4, y + 2); y += 4.5; }
    y += 8;
  }

  // Experience
  if (cvData.experience.length > 0) {
    drawCreativeSection(doc, "EXPERIENCE", y, margin, contentWidth, colors);
    y += 9;
    for (let i = 0; i < cvData.experience.length; i++) {
      const exp = cvData.experience[i];
      checkPageBreak(20);

      // Role title with accent dot
      doc.setFillColor(...colors.accent);
      doc.circle(margin + 2, y - 2, 2.5, "F");
      setFont(doc, "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(exp.title, margin + 8, y);
      if (exp.dateRange) {
        setFont(doc, "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...colors.primary);
        doc.text(exp.dateRange, margin + contentWidth, y, { align: "right" });
      }
      y += 4.5;

      if (exp.company) {
        setFont(doc, "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...colors.primaryDark);
        doc.text(exp.company, margin + 8, y);
        y += 5;
      }

      for (const bullet of exp.bullets) {
        checkPageBreak(8);
        // Small accent dash
        doc.setFillColor(...colors.accent);
        doc.rect(margin + 8, y - 2, 3, 0.8, "F");
        setFont(doc, "normal");
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        const bulletLines = doc.splitTextToSize(bullet, contentWidth - 14);
        for (const line of bulletLines) { doc.text(line, margin + 14, y); y += 4.2; }
        y += 0.5;
      }

      if (i < cvData.experience.length - 1) {
        y += 3;
        // Dashed separator
        doc.setDrawColor(...colors.primaryLight);
        doc.setLineDashPattern([2, 2], 0);
        doc.line(margin + 8, y, margin + contentWidth, y);
        doc.setLineDashPattern([], 0);
        y += 4;
      }
    }
    y += 4;
  }

  // Education + Skills side by side
  const hasEdu = cvData.education.length > 0;
  const hasSkills = cvData.skills.length > 0;

  if (hasEdu || hasSkills) {
    const halfWidth = (contentWidth - 8) / 2;
    const leftX = margin;
    const rightX = margin + halfWidth + 8;

    let eduY = y;
    let skillY = y;
    if (hasEdu) {
      drawCreativeSection(doc, "EDUCATION", y, leftX, halfWidth, colors);
      eduY = y + 9;
      for (const edu of cvData.education) {
        checkPageBreak(12);
        setFont(doc, "bold");
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        const degreeLines = doc.splitTextToSize(edu.degree, halfWidth);
        for (const line of degreeLines) { doc.text(line, leftX, eduY); eduY += 4; }
        if (edu.school) {
          setFont(doc, "normal");
          doc.setFontSize(8);
          doc.setTextColor(80, 80, 80);
          doc.text(edu.school, leftX, eduY);
          eduY += 3.5;
        }
        if (edu.dateRange) {
          setFont(doc, "italic");
          doc.setFontSize(7.5);
          doc.setTextColor(...colors.primary);
          doc.text(edu.dateRange, leftX, eduY);
          eduY += 4;
        }
        eduY += 2;
      }
    }

    if (hasSkills) {
      drawCreativeSection(doc, "SKILLS", y, rightX, halfWidth, colors);
      skillY = y + 9;
      const uniqueSkills = [...new Set(cvData.skills)];
      let skillX = rightX;
      for (const skill of uniqueSkills) {
        const textWidth = doc.getTextWidth(skill);
        const pillWidth = textWidth + 5;
        const pillHeight = 5.5;
        if (skillX + pillWidth > rightX + halfWidth) {
          skillX = rightX;
          skillY += pillHeight + 2;
        }
        doc.setFillColor(...colors.accent);
        doc.roundedRect(skillX, skillY - 3, pillWidth, pillHeight, 1.5, 1.5, "F");
        doc.setTextColor(255, 255, 255);
        setFont(doc, "normal");
        doc.setFontSize(7.5);
        doc.text(skill, skillX + 2.5, skillY);
        skillX += pillWidth + 2;
      }
    }
    y = Math.max(eduY, skillY) + 8;
  }

  // Certifications
  if (cvData.certifications.length > 0) {
    drawCreativeSection(doc, "CERTIFICATIONS", y, margin, contentWidth, colors);
    y += 9;
    for (const cert of cvData.certifications) {
      checkPageBreak(8);
      doc.setFillColor(...colors.accent);
      doc.circle(margin + 2, y - 1, 1.5, "F");
      setFont(doc, "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(cert.name, margin + 6, y);
      if (cert.issuer || cert.date) {
        setFont(doc, "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        const sub = [cert.issuer, cert.date].filter(Boolean).join(" · ");
        doc.text("  —  " + sub, margin + 6 + doc.getTextWidth(cert.name), y);
      }
      y += 5;
    }
  }

  // Bottom bar
  doc.setFillColor(...colors.accent);
  doc.rect(0, pageHeight - 3, pageWidth, 3, "F");

  return doc;
}

// ============ Section drawing helpers ============

function drawSidebarSection(doc: jsPDF, title: string, y: number, colors: ReturnType<typeof getThemeColors>) {
  const sidebarLeft = 4;
  setFont(doc, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...colors.accent);
  doc.text(title, sidebarLeft + 2, y);
  doc.setFillColor(...colors.accent);
  doc.rect(sidebarLeft + 2, y + 2, 30, 0.6, "F");
}

function drawMainSection(doc: jsPDF, title: string, y: number, left: number, width: number, colors: ReturnType<typeof getThemeColors>) {
  setFont(doc, "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(title, left, y);
  doc.setFillColor(...colors.accent);
  doc.rect(left, y + 3, width, 0.8, "F");
}

function drawModernSection(doc: jsPDF, title: string, y: number, left: number, width: number, colors: ReturnType<typeof getThemeColors>) {
  // Accent dot + title
  doc.setFillColor(...colors.accent);
  doc.circle(left, y - 2, 2, "F");
  setFont(doc, "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(title, left + 6, y);
  // Underline
  doc.setFillColor(...colors.accent);
  doc.rect(left, y + 2.5, width, 0.6, "F");
}

function drawExecSection(doc: jsPDF, title: string, y: number, left: number, width: number, colors: ReturnType<typeof getThemeColors>) {
  // Title with left accent bar
  doc.setFillColor(...colors.accent);
  doc.rect(left, y - 4, 2, 7, "F");
  setFont(doc, "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(title, left + 5, y);
  doc.setFillColor(226, 232, 240);
  doc.rect(left + 5, y + 1.5, width - 5, 0.4, "F");
}

function drawCreativeSection(doc: jsPDF, title: string, y: number, left: number, width: number, colors: ReturnType<typeof getThemeColors>) {
  // Bold colored title
  setFont(doc, "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...colors.primaryDark);
  doc.text(title.toUpperCase(), left, y);
  // Thick accent underline
  doc.setFillColor(...colors.accent);
  doc.rect(left, y + 2, Math.min(width, 40), 1.5, "F");
}
