/**
 * Eleehia AI — Deterministic Emergency Red-Flag Clinical Triage Rules
 * Sources: WHO Emergency Triage, NCDC Nigeria, ACOG, AHA/ASA, Sickle Cell Foundation.
 */

export interface RedFlagRule {
  id: string;
  category: string;
  pattern: RegExp;
  headline: string;
  guidance: string;
  source: string;
}

export const CLINICAL_RED_FLAGS: RedFlagRule[] = [
  {
    id: "rf-cardiopulmonary",
    category: "cardiopulmonary_emergency",
    pattern:
      /\b(chest pain|crushing chest|chest tightness|shortness of breath|can'?t breathe|difficulty breathing|gasping|blue lips|cyanosis)\b/i,
    headline: "Cardiopulmonary Warning Signs",
    guidance:
      "Chest pain, tightness, or difficulty breathing can signal a heart attack, pulmonary embolism, or severe respiratory distress. Seek immediate emergency care.",
    source: "WHO / AHA Emergency Guidelines",
  },
  {
    id: "rf-stroke-fast",
    category: "neurological_emergency",
    pattern:
      /\b(face droop|slurred speech|sudden weakness|one side weak|arm weakness|seizure|convulsion|unconscious|fainted|passed out|stiff neck|worst headache)\b/i,
    headline: "Acute Neurological / Stroke Warning Signs (FAST)",
    guidance:
      "Sudden facial drooping, one-sided weakness, slurred speech, seizures, stiff neck with fever, or sudden worst-ever headache require immediate emergency hospital evaluation.",
    source: "AHA/ASA Stroke Guidelines & WHO",
  },
  {
    id: "rf-obstetric",
    category: "obstetric_emergency",
    pattern:
      /\b(heavy bleeding.*pregnan|pregnan.*bleeding|reduced fetal movement|baby not moving|severe headache.*pregnan|blurred vision.*pregnan|epigastric pain.*pregnan|water broke early)\b/i,
    headline: "Obstetric Emergency Warning Signs",
    guidance:
      "Vaginal bleeding, severe headache with blurred vision, upper abdominal pain, or reduced baby movements during pregnancy require urgent evaluation at an obstetric emergency unit.",
    source: "WHO Antenatal Care & ACOG Pre-eclampsia Guidelines",
  },
  {
    id: "rf-sickle-cell",
    category: "sickle_cell_emergency",
    pattern:
      /\b(sickle.*chest|acute chest syndrome|priapism|sickle.*fever|ss.*fever|sickle.*stroke|severe bone pain.*fever)\b/i,
    headline: "Sickle Cell Disease Emergency Signs",
    guidance:
      "Fever (≥38.5°C), chest pain/breathing trouble, priapism lasting >2–4 hours, sudden weakness, or severe abdominal swelling in Sickle Cell Disease is a medical emergency requiring urgent hospital haematology care.",
    source: "Nigeria National Guidelines for Sickle Cell Disease & WHO",
  },
  {
    id: "rf-severe-bleeding-anaphylaxis",
    category: "haemorrhage_or_anaphylaxis",
    pattern:
      /\b(uncontrolled bleeding|vomiting blood|coughing blood|black tarry stool|swollen tongue|throat closing|anaphylaxis|severe allergic)\b/i,
    headline: "Severe Bleeding or Anaphylaxis",
    guidance:
      "Active severe bleeding, vomiting/coughing blood, or tongue/throat swelling is a life-threatening emergency. Go to the nearest emergency room immediately.",
    source: "WHO Emergency Care Guidelines",
  },
  {
    id: "rf-vhf-sepsis",
    category: "infectious_hemorrhagic_emergency",
    pattern:
      /\b(lassa|bleeding gums.*fever|bleeding.*high fever|confusion.*fever|cold clammy.*fever)\b/i,
    headline: "Severe Febrile / Haemorrhagic Warning Signs",
    guidance:
      "High fever accompanied by unexplained bleeding, confusion, or severe prostration requires urgent isolation-aware hospital assessment. In Nigeria, clinicians also follow NCDC Lassa/viral haemorrhagic fever protocols.",
    source: "NCDC Nigeria Clinical Management Guidelines",
  },
  {
    id: "rf-mental-health-crisis",
    category: "mental_health_crisis",
    pattern:
      /\b(suicid|kill myself|end my life|want to die|self[- ]harm|hurt myself)\b/i,
    headline: "Immediate Mental Health Crisis Support",
    guidance:
      "You deserve immediate human support. Please reach out right now to emergency services (112 in Nigeria), go to the nearest hospital emergency unit, or contact a trusted loved one or mental health crisis helpline (e.g., Mentally Aware Nigeria Initiative / SURPIN).",
    source: "WHO mhGAP Crisis Protocol",
  },
];
