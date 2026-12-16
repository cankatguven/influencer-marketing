/** Everything a creator reads before accepting an invitation. */
export type CreatorBriefContent = {
  greeting?: { title: string; text: string };
  goal?: string;
  message?: string;
  product?: string;
  audience?: string;
  tone?: string;
  ideas: { title: string; text: string; image?: string }[];
  ideasNote?: string;
  deliverables?: [label: string, value: string][];
  dates?: [label: string, value: string][];
  musts: string[];
  avoid: string[];
  caption?: { text: string; hashtags: string; note: string };
  approval?: string;
  steps?: { title: string; text: string }[];
  partnership?: string;
  /** Other parts of the brand's text, such as a legal note. */
  notes?: { title: string; text: string }[];
  /** A picture from the brief, served by /api/creator-briefs. */
  productImage?: string;
  /** The brief also exists as a designed PDF with this many pages. */
  pdfPages?: number;
};
