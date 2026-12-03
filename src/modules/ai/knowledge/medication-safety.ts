/**
 * Eleehia AI — Medication Safety & Patient Education Reference
 * Strictly educational — Eleehia AI NEVER prescribes or alters doses.
 * Highlights key safety considerations, allergy cross-awareness, and pregnancy cautions.
 */

export interface MedicationSafetyEntry {
  id: string;
  drugName: string;
  drugClass: string;
  pattern: RegExp;
  educationalSummary: string;
  keySafetyNote: string;
  source: string;
}

export const MEDICATION_SAFETY_BASE: MedicationSafetyEntry[] = [
  {
    id: "drug-amlodipine",
    drugName: "Amlodipine",
    drugClass: "Calcium Channel Blocker",
    pattern: /\bamlodipine\b/i,
    educationalSummary:
      "Relaxes blood vessels to lower blood pressure and reduce heart workload. Taken once daily at the same time.",
    keySafetyNote:
      "Mild ankle swelling is a known side effect; do not stop abruptly without clinician guidance.",
    source: "WHO Essential Medicines Formulary",
  },
  {
    id: "drug-ace-arb",
    drugName: "ACE Inhibitors / ARBs (Lisinopril, Enalapril, Losartan)",
    drugClass: "RAAS Antihypertensive",
    pattern: /\b(lisinopril|enalapril|ramipril|losartan|valsartan|telmisartan)\b/i,
    educationalSummary:
      "Lowers blood pressure and protects kidneys in diabetes and proteinuria.",
    keySafetyNote:
      "Contraindicated in pregnancy (can harm the developing fetus). Clinicians also monitor potassium and creatinine after starting.",
    source: "WHO Essential Medicines & ESC/ESH Guidelines",
  },
  {
    id: "drug-metformin",
    drugName: "Metformin",
    drugClass: "Biguanide (First-line Type 2 Diabetes)",
    pattern: /\bmetformin\b/i,
    educationalSummary:
      "Improves insulin sensitivity and lowers hepatic glucose output without typically causing hypoglycaemia on its own.",
    keySafetyNote:
      "Take with meals to reduce stomach upset; clinicians monitor kidney function (eGFR) and periodic Vitamin B12 levels.",
    source: "ADA Standards of Care",
  },
  {
    id: "drug-act",
    drugName: "Artemether-Lumefantrine (ACT)",
    drugClass: "Antimalarial Combination",
    pattern: /\b(artemether|lumefantrine|coartem|lonart|amatem)\b/i,
    educationalSummary:
      "First-line treatment for confirmed uncomplicated Plasmodium falciparum malaria.",
    keySafetyNote:
      "Take with food or milk to ensure full absorption and complete all 6 doses even if symptoms clear early.",
    source: "WHO Malaria Guidelines",
  },
  {
    id: "drug-nsaids",
    drugName: "NSAIDs (Ibuprofen, Diclofenac, Naproxen, Piroxicam)",
    drugClass: "Non-Steroidal Anti-Inflammatory",
    pattern: /\b(ibuprofen|diclofenac|naproxen|piroxicam|meloxicam|felvin|nsaid)\b/i,
    educationalSummary:
      "Pain and inflammation relievers commonly purchased over the counter.",
    keySafetyNote:
      "Frequent or unmonitored use can trigger stomach ulcers, raise blood pressure, strain kidneys, and should be avoided in late pregnancy.",
    source: "WHO / NICE Prescribing Safety",
  },
  {
    id: "drug-penicillin",
    drugName: "Penicillins (Amoxicillin, Augmentin, Ampiclox)",
    drugClass: "Beta-Lactam Antibiotic",
    pattern: /\b(amoxicillin|augmentin|ampiclox|penicillin|amoxiclav)\b/i,
    educationalSummary:
      "Antibiotics used only for clinician-confirmed bacterial infections (not effective for viral colds or malaria).",
    keySafetyNote:
      "Always inform every clinician and pharmacist if you have a history of penicillin rash, hives, or breathing reactions.",
    source: "WHO AWaRe Antibiotic Book",
  },
  {
    id: "drug-paracetamol",
    drugName: "Paracetamol (Acetaminophen)",
    drugClass: "Analgesic / Antipyretic",
    pattern: /\b(paracetamol|acetaminophen|panadol)\b/i,
    educationalSummary:
      "Relieves mild-to-moderate pain and fever with a strong safety profile when dosed correctly.",
    keySafetyNote:
      "Avoid exceeding the maximum adult daily limit (4,000 mg / 24h, lower in liver disease) and check combination cold medicines for hidden paracetamol.",
    source: "WHO Essential Medicines Formulary",
  },
];
