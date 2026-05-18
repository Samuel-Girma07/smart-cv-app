"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Linkedin,
  FileText,
  Briefcase,
  GraduationCap,
  Award,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Send,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CVData } from "@/lib/cv-store";
import { getMissingFields } from "@/lib/cv-extract";

interface InfoInputCardsProps {
  onSubmit: (data: CVData) => void;
  onCancel: () => void;
  initialData?: CVData | null;
  isFromUpload?: boolean;
  isExtracting?: boolean;
}

// Individual input card sections
interface SectionProps {
  title: string;
  icon: React.ReactNode;
  color: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
}

function SectionCard({ title, icon, color, children, defaultOpen = true, badge }: SectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <Card className="overflow-hidden border-border/60">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
      >
        <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center shrink-0`}>
          {icon}
        </div>
        <span className="text-sm font-semibold text-foreground flex-1 text-left">{title}</span>
        {badge}
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="px-4 pb-4 pt-0 space-y-3">
              {children}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

// Badge for fields extracted from CV
function ExtractedBadge() {
  return (
    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
      <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" />
      From CV
    </Badge>
  );
}

// Badge for missing fields that need attention
function MissingBadge() {
  return (
    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
      <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />
      Missing
    </Badge>
  );
}

export function InfoInputCards({ onSubmit, onCancel, initialData, isFromUpload = false, isExtracting = false }: InfoInputCardsProps) {
  const [name, setName] = useState(initialData?.name || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [location, setLocation] = useState(initialData?.location || "");
  const [linkedin, setLinkedin] = useState(initialData?.linkedin || "");
  const [website, setWebsite] = useState(initialData?.website || "");
  const [summary, setSummary] = useState(initialData?.summary || "");

  const [experience, setExperience] = useState<
    Array<{ title: string; company: string; dateRange: string; bullets: string[] }>
  >(initialData?.experience?.length > 0
    ? initialData.experience
    : [{ title: "", company: "", dateRange: "", bullets: [""] }]
  );

  const [education, setEducation] = useState<
    Array<{ degree: string; school: string; dateRange: string; details: string }>
  >(initialData?.education?.length > 0
    ? initialData.education.map(e => ({ ...e, details: e.details || "" }))
    : [{ degree: "", school: "", dateRange: "", details: "" }]
  );

  const [skills, setSkills] = useState<string>(initialData?.skills?.join(", ") || "");

  const [certifications, setCertifications] = useState<
    Array<{ name: string; issuer: string; date: string }>
  >(initialData?.certifications?.length > 0
    ? initialData.certifications.map(c => ({ name: c.name, issuer: c.issuer || "", date: c.date || "" }))
    : []
  );

  // Calculate which fields are missing when data comes from upload
  const missingFields = isFromUpload && initialData ? getMissingFields(initialData) : {};

  const hasMissingFields = isFromUpload && Object.values(missingFields).some(v => v === true);

  const addExperience = () => {
    setExperience([...experience, { title: "", company: "", dateRange: "", bullets: [""] }]);
  };

  const removeExperience = (idx: number) => {
    setExperience(experience.filter((_, i) => i !== idx));
  };

  const updateExperience = (idx: number, field: string, value: string) => {
    const updated = [...experience];
    updated[idx] = { ...updated[idx], [field]: value };
    setExperience(updated);
  };

  const updateBullet = (expIdx: number, bulletIdx: number, value: string) => {
    const updated = [...experience];
    const bullets = [...updated[expIdx].bullets];
    bullets[bulletIdx] = value;
    updated[expIdx] = { ...updated[expIdx], bullets };
    setExperience(updated);
  };

  const addBullet = (expIdx: number) => {
    const updated = [...experience];
    updated[expIdx] = { ...updated[expIdx], bullets: [...updated[expIdx].bullets, ""] };
    setExperience(updated);
  };

  const removeBullet = (expIdx: number, bulletIdx: number) => {
    const updated = [...experience];
    const bullets = updated[expIdx].bullets.filter((_, i) => i !== bulletIdx);
    updated[expIdx] = { ...updated[expIdx], bullets };
    setExperience(updated);
  };

  const addEducation = () => {
    setEducation([...education, { degree: "", school: "", dateRange: "", details: "" }]);
  };

  const removeEducation = (idx: number) => {
    setEducation(education.filter((_, i) => i !== idx));
  };

  const updateEducation = (idx: number, field: string, value: string) => {
    const updated = [...education];
    updated[idx] = { ...updated[idx], [field]: value };
    setEducation(updated);
  };

  const addCertification = () => {
    setCertifications([...certifications, { name: "", issuer: "", date: "" }]);
  };

  const removeCertification = (idx: number) => {
    setCertifications(certifications.filter((_, i) => i !== idx));
  };

  const updateCertification = (idx: number, field: string, value: string) => {
    const updated = [...certifications];
    updated[idx] = { ...updated[idx], [field]: value };
    setCertifications(updated);
  };

  const handleSubmit = () => {
    const cvData: CVData = {
      name,
      email,
      phone,
      location,
      linkedin,
      website,
      summary,
      experience: experience
        .filter(e => e.title || e.company)
        .map(e => ({
          ...e,
          bullets: e.bullets.filter(b => b.trim()),
        })),
      education: education
        .filter(e => e.degree || e.school)
        .map(({ details, ...rest }) => ({
          ...rest,
          ...(details ? { details } : {}),
        })),
      skills: skills
        .split(/[,;]/)
        .map(s => s.trim())
        .filter(Boolean),
      certifications: certifications
        .filter(c => c.name)
        .map(c => ({
          name: c.name,
          ...(c.issuer ? { issuer: c.issuer } : {}),
          ...(c.date ? { date: c.date } : {}),
        })),
    };

    onSubmit(cvData);
  };

  const hasMinData = name.trim() || experience.some(e => e.title || e.company) || education.some(e => e.degree || e.school);

  // Determine section badges
  const personalMissing = missingFields.name || missingFields.email || missingFields.phone || missingFields.location;
  const summaryMissing = missingFields.summary;
  const experienceMissing = missingFields.experience;
  const educationMissing = missingFields.education;
  const skillsMissing = missingFields.skills;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">
            {isFromUpload && initialData ? "Review Your Details" : "Fill in Your Details"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {isFromUpload && initialData
              ? hasMissingFields
                ? "We extracted what we could from your CV. Please fill in the missing fields highlighted below."
                : "We extracted your information from the uploaded CV. Review and edit as needed."
              : "Enter your information below. Leave fields blank if not applicable."}
          </p>
        </div>
      </div>

      {/* Missing fields summary */}
      {isFromUpload && hasMissingFields && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-700 dark:text-amber-400">
            <span className="font-medium">Some info couldn&apos;t be found in your CV:</span>{" "}
            {Object.entries(missingFields)
              .filter(([, missing]) => missing)
              .map(([field]) => field.charAt(0).toUpperCase() + field.slice(1))
              .join(", ")}
            <span className="text-amber-600/70 dark:text-amber-400/70"> — Please fill these in below.</span>
          </div>
        </div>
      )}

      {/* Extraction success notice */}
      {isFromUpload && !hasMissingFields && !isExtracting && initialData && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-700 dark:text-emerald-400">
            <span className="font-medium">All information extracted from your CV!</span> Review the details below and make any edits you want before generating.
          </div>
        </div>
      )}

      {/* Personal Info */}
      <SectionCard
        title="Personal Information"
        icon={<User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
        color="bg-emerald-500/10"
        defaultOpen={true}
        badge={isFromUpload ? (personalMissing ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Input
              placeholder="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`bg-muted/20 ${isFromUpload && missingFields.name ? "border-amber-500/50 focus:border-amber-500" : ""}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Input
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`bg-muted/20 ${isFromUpload && missingFields.email ? "border-amber-500/50 focus:border-amber-500" : ""}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Input
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`bg-muted/20 ${isFromUpload && missingFields.phone ? "border-amber-500/50 focus:border-amber-500" : ""}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Input
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={`bg-muted/20 ${isFromUpload && missingFields.location ? "border-amber-500/50 focus:border-amber-500" : ""}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Input
              placeholder="Website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="bg-muted/20"
            />
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <Linkedin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Input
              placeholder="LinkedIn URL"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              className="bg-muted/20"
            />
          </div>
        </div>
      </SectionCard>

      {/* Professional Summary */}
      <SectionCard
        title="Professional Summary"
        icon={<FileText className="w-4 h-4 text-violet-600 dark:text-violet-400" />}
        color="bg-violet-500/10"
        defaultOpen={true}
        badge={isFromUpload ? (summaryMissing ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <Textarea
          placeholder="A brief professional summary highlighting your key qualifications and career goals..."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={`min-h-[80px] bg-muted/20 resize-none ${isFromUpload && missingFields.summary ? "border-amber-500/50 focus:border-amber-500" : ""}`}
        />
        {!isFromUpload && (
          <p className="text-[10px] text-muted-foreground">
            💡 Tip: Leave blank and the AI will generate one for you based on your experience.
          </p>
        )}
        {isFromUpload && missingFields.summary && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400">
            Your CV didn&apos;t include a summary. Add one or the AI will generate one for you.
          </p>
        )}
      </SectionCard>

      {/* Experience */}
      <SectionCard
        title="Work Experience"
        icon={<Briefcase className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
        color="bg-amber-500/10"
        defaultOpen={true}
        badge={isFromUpload ? (experienceMissing ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <div className="space-y-4">
          {experience.map((exp, idx) => (
            <div key={idx} className="relative rounded-lg border border-border/50 p-3 space-y-2.5 bg-muted/10">
              {experience.length > 1 && (
                <button
                  onClick={() => removeExperience(idx)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">Role {idx + 1}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  placeholder="Job Title"
                  value={exp.title}
                  onChange={(e) => updateExperience(idx, "title", e.target.value)}
                  className="bg-muted/20"
                />
                <Input
                  placeholder="Company"
                  value={exp.company}
                  onChange={(e) => updateExperience(idx, "company", e.target.value)}
                  className="bg-muted/20"
                />
                <Input
                  placeholder="Date Range (e.g., Jan 2020 - Present)"
                  value={exp.dateRange}
                  onChange={(e) => updateExperience(idx, "dateRange", e.target.value)}
                  className="bg-muted/20 col-span-2"
                />
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Key Achievements</p>
                {exp.bullets.map((bullet, bIdx) => (
                  <div key={bIdx} className="flex items-start gap-2">
                    <span className="text-xs text-emerald-500 mt-2.5 shrink-0">•</span>
                    <Textarea
                      placeholder="Describe an achievement with action verbs and metrics..."
                      value={bullet}
                      onChange={(e) => updateBullet(idx, bIdx, e.target.value)}
                      className="min-h-[36px] bg-muted/20 resize-none text-xs"
                      rows={1}
                    />
                    {exp.bullets.length > 1 && (
                      <button
                        onClick={() => removeBullet(idx, bIdx)}
                        className="text-muted-foreground hover:text-destructive transition-colors mt-2 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => addBullet(idx)}
                  className="text-xs text-muted-foreground h-7"
                >
                  <Plus className="w-3 h-3 mr-1" /> Add Achievement
                </Button>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={addExperience}
            className="w-full text-xs border-dashed"
          >
            <Plus className="w-3 h-3 mr-1" /> Add Another Role
          </Button>
        </div>
      </SectionCard>

      {/* Education */}
      <SectionCard
        title="Education"
        icon={<GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />}
        color="bg-cyan-500/10"
        defaultOpen={isFromUpload && !!initialData?.education?.length}
        badge={isFromUpload ? (educationMissing ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <div className="space-y-3">
          {education.map((edu, idx) => (
            <div key={idx} className="relative rounded-lg border border-border/50 p-3 space-y-2.5 bg-muted/10">
              {education.length > 1 && (
                <button
                  onClick={() => removeEducation(idx)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) => updateEducation(idx, "degree", e.target.value)}
                  className="bg-muted/20"
                />
                <Input
                  placeholder="School / University"
                  value={edu.school}
                  onChange={(e) => updateEducation(idx, "school", e.target.value)}
                  className="bg-muted/20"
                />
                <Input
                  placeholder="Date Range"
                  value={edu.dateRange}
                  onChange={(e) => updateEducation(idx, "dateRange", e.target.value)}
                  className="bg-muted/20"
                />
                <Input
                  placeholder="Details (GPA, honors...)"
                  value={edu.details}
                  onChange={(e) => updateEducation(idx, "details", e.target.value)}
                  className="bg-muted/20"
                />
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={addEducation}
            className="w-full text-xs border-dashed"
          >
            <Plus className="w-3 h-3 mr-1" /> Add Education
          </Button>
        </div>
      </SectionCard>

      {/* Skills */}
      <SectionCard
        title="Skills"
        icon={<Award className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
        color="bg-rose-500/10"
        defaultOpen={isFromUpload && !!initialData?.skills?.length}
        badge={isFromUpload ? (skillsMissing ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <Textarea
          placeholder="Enter your skills separated by commas (e.g., Python, Project Management, Data Analysis, Leadership)"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          className={`min-h-[60px] bg-muted/20 resize-none ${isFromUpload && missingFields.skills ? "border-amber-500/50 focus:border-amber-500" : ""}`}
        />
        {skills && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {skills.split(/[,;]/).filter(s => s.trim()).map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] px-2 py-0.5">
                {skill.trim()}
              </Badge>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Certifications */}
      <SectionCard
        title="Certifications"
        icon={<Award className="w-4 h-4 text-orange-600 dark:text-orange-400" />}
        color="bg-orange-500/10"
        defaultOpen={isFromUpload && !!initialData?.certifications?.length}
        badge={isFromUpload ? (missingFields.certifications ? <MissingBadge /> : <ExtractedBadge />) : undefined}
      >
        <div className="space-y-3">
          {certifications.map((cert, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <div className="flex-1 grid grid-cols-3 gap-2">
                <Input
                  placeholder="Certification Name"
                  value={cert.name}
                  onChange={(e) => updateCertification(idx, "name", e.target.value)}
                  className="bg-muted/20 col-span-2"
                />
                <Input
                  placeholder="Issuer"
                  value={cert.issuer}
                  onChange={(e) => updateCertification(idx, "issuer", e.target.value)}
                  className="bg-muted/20"
                />
              </div>
              <button
                onClick={() => removeCertification(idx)}
                className="text-muted-foreground hover:text-destructive transition-colors mt-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={addCertification}
            className="w-full text-xs border-dashed"
          >
            <Plus className="w-3 h-3 mr-1" /> Add Certification
          </Button>
        </div>
      </SectionCard>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="text-muted-foreground"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!hasMinData || isExtracting}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 shadow-lg shadow-emerald-500/20"
        >
          {isExtracting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Extracting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Submit & Generate CV
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
