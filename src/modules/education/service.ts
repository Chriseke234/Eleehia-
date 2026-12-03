/**
 * Health Education Domain Module
 * Evidence-based, clinician-reviewed guides tailored for Nigeria and global care.
 * Uses real Unsplash photography URLs.
 */

export interface EducationArticle {
  id: string;
  slug: string;
  category:
    | "Hypertension"
    | "Maternal Health"
    | "Genotype & Family"
    | "Infectious Disease"
    | "Metabolic Health";
  title: string;
  summary: string;
  readTimeMinutes: number;
  reviewedBy: string;
  imageUrl: string;
  keyTakeaways: string[];
}

export const HEALTH_EDUCATION_ARTICLES: EducationArticle[] = [
  {
    id: "edu-001",
    slug: "understanding-blood-pressure-home-monitoring",
    category: "Hypertension",
    title: "How to Measure Blood Pressure Accurately at Home",
    summary:
      "Consistent home blood pressure logs help your clinician adjust treatment safely and avoid white-coat misreadings.",
    readTimeMinutes: 4,
    reviewedBy: "Dr. Chidi Nwosu (Internal Medicine)",
    imageUrl:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=80",
    keyTakeaways: [
      "Sit quietly with back supported and feet flat for 5 minutes before measuring.",
      "Avoid caffeine, exercise, or smoking for 30 minutes prior.",
      "Take two readings 1 minute apart, morning and evening, for 7 days before your visit.",
    ],
  },
  {
    id: "edu-002",
    slug: "antenatal-warning-signs-every-mother-should-know",
    category: "Maternal Health",
    title: "Antenatal Warning Signs: When to Seek Urgent Obstetric Care",
    summary:
      "Recognising early signs of pre-eclampsia, obstetric bleeding, or reduced baby movement protects both mother and child.",
    readTimeMinutes: 5,
    reviewedBy: "Dr. Aisha Bello-Garba (OB/GYN)",
    imageUrl:
      "https://images.unsplash.com/photo-1531983412531-1f49a365ffed?auto=format&fit=crop&w=1000&q=80",
    keyTakeaways: [
      "Never ignore severe persistent headache, blurred vision, or sudden facial/hand swelling.",
      "Any vaginal bleeding or leaking fluid in pregnancy needs prompt hospital evaluation.",
      "Track daily baby movements from 28 weeks and report noticeable decreases immediately.",
    ],
  },
  {
    id: "edu-003",
    slug: "genotype-compatibility-and-hplc-confirmation",
    category: "Genotype & Family",
    title: "Haemoglobin Genotype (AA, AS, SS): Why Laboratory Confirmation Matters",
    summary:
      "Why confirmatory haemoglobin electrophoresis or HPLC testing is essential before marriage, pregnancy, or paediatric care.",
    readTimeMinutes: 4,
    reviewedBy: "MLS. Funke Balogun (MLSCN)",
    imageUrl:
      "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1000&q=80",
    keyTakeaways: [
      "Always verify genotype at an MLSCN-accredited laboratory using electrophoresis or HPLC.",
      "AS + AS couples have a 25% chance per pregnancy of having a child with SS genotype.",
      "Early newborn screening enables life-saving preventive paediatric care.",
    ],
  },
  {
    id: "edu-004",
    slug: "malaria-testing-before-treatment",
    category: "Infectious Disease",
    title: "Why Testing Before Treating Fever Prevents Missed Diagnoses",
    summary:
      "Not every fever in Nigeria is malaria. Confirming with Malaria RDT or microscopy avoids unnecessary medication and delays.",
    readTimeMinutes: 3,
    reviewedBy: "Dr. Tunde Adeyemi (Family Medicine)",
    imageUrl:
      "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1000&q=80",
    keyTakeaways: [
      "Request a Malaria Rapid Diagnostic Test (RDT) or blood film before starting ACTs.",
      "Complete the full prescribed course once malaria is confirmed.",
      "If fever persists beyond 48 hours or with a negative test, consult a clinician promptly.",
    ],
  },
];
