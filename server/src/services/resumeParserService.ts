import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function validateResumeFileSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    // DOCX is a ZIP container starting with PK\x03\x04
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  return false;
}

export async function extractResumeText(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'application/pdf') {
    const parsed = await pdfParse(buffer);
    return (parsed.text || '').trim();
  }
  const result = await mammoth.extractRawText({ buffer });
  return (result.value || '').trim();
}

export function analyzeResumeStructure(text: string) {
  const lower = text.toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const hasContact = /(@|linkedin\.com|github\.com|\+?\d[\d\s-]{8,})/.test(lower);
  const hasSummary = /(summary|objective|profile|about me)/.test(lower);
  const hasExperience = /(experience|internship|intern|employment|work history)/.test(lower);
  const hasEducation = /(education|university|college|b\.tech|bachelor|master|degree|gpa|cgpa)/.test(lower);
  const hasSkills = /(skills|technologies|tech stack|languages|frameworks)/.test(lower);
  const hasProjects = /(projects|built|developed|engineered)/.test(lower);

  const feedback: string[] = [];
  if (!hasContact) feedback.push('Include a clear email address and GitHub/LinkedIn link in the header.');
  if (!hasSummary) feedback.push('Add a concise 2-3 sentence targeted professional summary at the top.');
  if (!hasSkills) feedback.push('Add a scannable Technical Skills section.');
  if (!hasProjects) feedback.push('Highlight 2-3 technical projects with measurable impact.');
  if (!hasEducation) feedback.push('Ensure degree, institution, and graduation year are clearly listed.');
  if (wordCount < 150) feedback.push('Resume text appears brief; expand project contributions and outcomes.');
  if (wordCount > 900) feedback.push('Consider tightening bullets so a fresh-graduate resume fits cleanly on 1 page.');

  const sectionScore = [hasContact, hasSummary, hasExperience, hasEducation, hasSkills, hasProjects].filter(
    Boolean
  ).length;
  const lengthBonus = wordCount >= 180 && wordCount <= 750 ? 20 : 10;
  const estimatedScore = Math.min(96, Math.max(25, Math.round((sectionScore / 6) * 76 + lengthBonus)));

  return {
    structureAnalysis: {
      hasContact,
      hasSummary,
      hasExperience,
      hasEducation,
      hasSkills,
      hasProjects,
      wordCount,
      feedback,
    },
    estimatedScore,
  };
}
