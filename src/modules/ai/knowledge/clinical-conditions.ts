/**
 * Eleehia AI — Researched Clinical Conditions Knowledge Base
 * Evidence-based educational summaries tailored for Nigeria, West Africa, and Global Healthcare.
 * Sources: WHO, NCDC Nigeria, ESC/ESH, ADA, ACOG, KDIGO, NICE, Nigeria FMOH.
 */

export interface MedicalKnowledgeEntry {
  id: string;
  topic: string;
  category:
    | "Cardiovascular"
    | "Metabolic & Endocrine"
    | "Infectious Disease"
    | "Haematology & Genetic"
    | "Maternal & Reproductive"
    | "Renal & Hepatic"
    | "Respiratory & Neurological"
    | "Gastrointestinal"
    | "Mental Health";
  keywords: string[];
  summary: string;
  keyFacts: string[];
  warningSigns: string[];
  questionsForDoctor: string[];
  evidenceSource: string;
}

export const MEDICAL_KNOWLEDGE_BASE: MedicalKnowledgeEntry[] = [
  {
    id: "med-hypertension",
    topic: "Hypertension (High Blood Pressure)",
    category: "Cardiovascular",
    keywords: ["hypertension", "blood pressure", "bp", "systolic", "diastolic", "amlodipine", "lisinopril", "losartan"],
    summary:
      "Hypertension is sustained elevation of arterial blood pressure (commonly ≥140/90 mmHg in clinic or ≥135/85 mmHg on home monitoring). Often symptom-free ('silent killer'), consistent control dramatically lowers stroke, heart failure, and kidney disease risk.",
    keyFacts: [
      "Measure BP after sitting quietly for 5 minutes with arm supported at heart level.",
      "Dietary sodium reduction (<5g salt/day), regular brisk walking, and consistent daily medication are cornerstones of control.",
      "Never stop blood pressure medication abruptly because readings look normal — normal readings mean the treatment is working.",
    ],
    warningSigns: [
      "Readings ≥180/120 mmHg with headache, chest pain, breathlessness, or vision changes (hypertensive emergency).",
    ],
    questionsForDoctor: [
      "What is my personal target blood pressure range?",
      "Should I keep a 7-day morning and evening home BP log before my next review?",
    ],
    evidenceSource: "WHO Guideline for Pharmacological Treatment of Hypertension & ESC/ESH",
  },
  {
    id: "med-diabetes",
    topic: "Diabetes Mellitus & Pre-Diabetes (HbA1c / Glucose)",
    category: "Metabolic & Endocrine",
    keywords: ["diabetes", "hba1c", "a1c", "blood sugar", "glucose", "fasting glucose", "metformin", "insulin", "polyuria", "excessive thirst"],
    summary:
      "Diabetes involves chronically elevated blood glucose due to insulin resistance or deficiency. Standard diagnostic thresholds include Fasting Plasma Glucose ≥126 mg/dL (7.0 mmol/L) or HbA1c ≥6.5% on confirmatory testing; HbA1c 5.7%–6.4% indicates pre-diabetes.",
    keyFacts: [
      "HbA1c reflects average blood glucose over the previous 2–3 months.",
      "Annual screening of kidneys (urine ACR & eGFR), eyes (dilated retinal exam), and feet prevents long-term complications.",
      "Hypoglycaemia (<70 mg/dL / 3.9 mmol/L) causes shakiness, sweating, or confusion and needs rapid oral glucose.",
    ],
    warningSigns: [
      "Persistent vomiting, fruity breath, rapid deep breathing, or confusion (possible diabetic ketoacidosis / DKA).",
    ],
    questionsForDoctor: [
      "What is my target HbA1c and how often should I check fasting vs. post-meal glucose?",
      "Am I due for annual kidney (eGFR/urine albumin) and eye screening?",
    ],
    evidenceSource: "ADA Standards of Care in Diabetes & WHO",
  },
  {
    id: "med-malaria",
    topic: "Malaria (Plasmodium falciparum)",
    category: "Infectious Disease",
    keywords: ["malaria", "rdt", "plasmodium", "act", "artemether", "lumefantrine", "coartem", "chills", "rigors", "fever"],
    summary:
      "Malaria is a mosquito-borne parasitic infection endemic across Nigeria. WHO and Nigeria FMOH guidelines mandate parasitological confirmation (Malaria RDT or blood film microscopy) before starting Artemisinin-based Combination Therapy (ACT).",
    keyFacts: [
      "Not all fevers are malaria — testing first prevents missed bacterial/viral infections and drug resistance.",
      "Complete the entire prescribed ACT course even if fever resolves on day 2; take artemether-lumefantrine with a meal or milk for proper absorption.",
      "Preventive measures include insecticide-treated bed nets (ITNs) and intermittent preventive treatment in pregnancy (IPTp-SP) under clinician care.",
    ],
    warningSigns: [
      "Confusion, convulsions, inability to drink/keep fluids down, dark cola-coloured urine, yellowing eyes, or severe weakness (severe malaria — emergency).",
    ],
    questionsForDoctor: [
      "Was malaria confirmed by RDT or microscopy, and what is the parasite density if microscopy was done?",
      "If my fever does not improve within 48 hours of starting treatment, what should I do?",
    ],
    evidenceSource: "WHO Guidelines for Malaria & Nigeria FMOH National Malaria Elimination Programme",
  },
  {
    id: "med-typhoid",
    topic: "Enteric Fever (Typhoid) & Widal Test Limitations",
    category: "Infectious Disease",
    keywords: ["typhoid", "widal", "salmonella", "enteric fever", "persistent fever"],
    summary:
      "Typhoid (enteric fever) is caused by Salmonella Typhi via contaminated water or food. A single Widal test has high false-positive rates in endemic regions like Nigeria; blood culture (early illness) or stool culture is the clinical gold standard.",
    keyFacts: [
      "Avoid self-medicating with antibiotics based solely on an unverified Widal titre.",
      "Safe drinking water, handwashing with soap, and proper food hygiene are primary prevention measures.",
    ],
    warningSigns: [
      "Severe worsening abdominal pain, rigid abdomen, bloody stools, or persistent high fever with delirium.",
    ],
    questionsForDoctor: [
      "Is blood culture or another confirmatory test recommended rather than relying only on Widal?",
      "Which antibiotic is appropriate given local resistance patterns?",
    ],
    evidenceSource: "WHO Typhoid Surveillance & NCDC Nigeria Guidance",
  },
  {
    id: "med-sickle-cell",
    topic: "Sickle Cell Disease & Haemoglobin Genotype (AA, AS, SS, SC)",
    category: "Haematology & Genetic",
    keywords: ["sickle", "genotype", "hbss", "hbsc", "hbas", "electrophoresis", "hplc", "vaso-occlusive", "crisis", "hydroxyurea", "folic acid"],
    summary:
      "Sickle Cell Disease (HbSS, HbSC) is an inherited red blood cell disorder common in Nigeria. Confirmed haemoglobin electrophoresis or HPLC identifies genotype accurately for family planning and proactive specialist care.",
    keyFacts: [
      "Daily hydration, malaria prevention, pneumococcal/meningococcal vaccinations, routine folic acid, and specialist-guided hydroxyurea reduce crisis frequency.",
      "Individuals with AS trait are generally healthy carriers; knowing both partners' genotypes supports informed family planning.",
      "Trigger avoidance: dehydration, extreme cold, untreated infections, and physical exhaustion.",
    ],
    warningSigns: [
      "Fever ≥38.5°C, chest pain with cough/shortness of breath (acute chest syndrome), sudden severe anaemia/pallor, stroke signs, or priapism >2 hours.",
    ],
    questionsForDoctor: [
      "Has my genotype been confirmed by haemoglobin electrophoresis or HPLC?",
      "Am I a candidate for preventive therapies like hydroxyurea and routine transcranial Doppler or organ screening?",
    ],
    evidenceSource: "Nigeria National Guidelines for the Control and Management of Sickle Cell Disease & WHO",
  },
  {
    id: "med-anaemia",
    topic: "Anaemia (Low Haemoglobin / PCV)",
    category: "Haematology & Genetic",
    keywords: ["anaemia", "anemia", "haemoglobin", "hemoglobin", "pcv", "ferritin", "iron deficiency", "pale", "fatigue"],
    summary:
      "Anaemia occurs when haemoglobin falls below reference thresholds (generally <12.0 g/dL in non-pregnant women, <11.0 g/dL in pregnancy, <13.0 g/dL in men). Common causes include iron deficiency, heavy menstrual bleeding, malaria, nutritional folate/B12 deficiency, and haemoglobinopathies.",
    keyFacts: [
      "Identifying the underlying cause (MCV, ferritin, blood film, stool/malaria screen) matters before taking long-term supplements.",
      "Vitamin C (e.g., citrus) enhances oral iron absorption, while tea/coffee taken immediately with iron reduces absorption.",
    ],
    warningSigns: [
      "Dizziness on standing, chest pain, fainting, or shortness of breath at rest.",
    ],
    questionsForDoctor: [
      "What type of anaemia do my red blood cell indices (MCV, MCH) suggest?",
      "Should we check serum ferritin, B12, folate, or screen for occult blood loss?",
    ],
    evidenceSource: "WHO Haemoglobin Concentrations for the Diagnosis of Anaemia",
  },
  {
    id: "med-preeclampsia-maternal",
    topic: "Antenatal Care, Pre-eclampsia & Maternal Safety",
    category: "Maternal & Reproductive",
    keywords: ["pregnancy", "pregnant", "antenatal", "anc", "pre-eclampsia", "preeclampsia", "eclampsia", "gestational", "ogtt", "fetal movement", "trimester"],
    summary:
      "Structured antenatal care (WHO recommends at least 8 contacts) monitors blood pressure, urine protein, haemoglobin, blood glucose (OGTT at 24–28 weeks), and fetal growth. Pre-eclampsia is new hypertension (≥140/90 mmHg) after 20 weeks with proteinuria or organ signs.",
    keyFacts: [
      "Essential antenatal checks include blood group/Rhesus factor, genotype, HIV/Hepatitis B/Syphilis screening, tetanus-diphtheria vaccination, and iron/folic acid supplementation.",
      "Certain common medications (e.g., ACE inhibitors like lisinopril, ARBs like losartan, and late-trimester NSAIDs) are contraindicated in pregnancy — always verify every medicine with your clinician.",
    ],
    warningSigns: [
      "BP ≥140/90 mmHg, severe headache, visual blurring/flashing lights, upper right abdominal pain, sudden swelling of face/hands, vaginal bleeding, or reduced baby movement.",
    ],
    questionsForDoctor: [
      "Are all my current medications and supplements safe for my trimester?",
      "When should I complete my 24–28 week Oral Glucose Tolerance Test and anomaly/growth scans?",
    ],
    evidenceSource: "WHO Recommendations on Antenatal Care for a Positive Pregnancy Experience & ACOG",
  },
  {
    id: "med-hepatitis-b",
    topic: "Hepatitis B & Liver Health (ALT / AST / HBsAg)",
    category: "Renal & Hepatic",
    keywords: ["hepatitis", "hbsag", "liver", "alt", "ast", "bilirubin", "jaundice", "cirrhosis"],
    summary:
      "Hepatitis B (HBV) is a viral liver infection prevalent in West Africa. Screening via HBsAg identifies infection early; vaccination protects non-immune adults and newborns (birth-dose HBV vaccine within 24 hours is critical).",
    keyFacts: [
      "Elevated ALT/AST enzymes can reflect viral hepatitis, fatty liver, alcohol, or herbal/drug-induced liver injury.",
      "Avoid unregulated herbal mixtures or excessive paracetamol (>4g/day) when liver enzymes are elevated.",
    ],
    warningSigns: [
      "Yellowing of eyes/skin (jaundice), dark urine, abdominal swelling (ascites), or confusion.",
    ],
    questionsForDoctor: [
      "If HBsAg is positive, do I need HBV DNA viral load, HBeAg, and liver elastography/ultrasound?",
      "Should my household contacts be screened and vaccinated against Hepatitis B?",
    ],
    evidenceSource: "WHO Guidelines for the Prevention, Diagnosis, Care and Treatment of Chronic Hepatitis B",
  },
  {
    id: "med-ckd",
    topic: "Kidney Health (Creatinine, eGFR & Urine Protein)",
    category: "Renal & Hepatic",
    keywords: ["kidney", "renal", "creatinine", "egfr", "urea", "proteinuria", "ckd", "albumin"],
    summary:
      "Chronic Kidney Disease (CKD) is assessed using serum creatinine (to calculate eGFR) and urine albumin-to-creatinine ratio (ACR). Uncontrolled hypertension, diabetes, and frequent unmonitored NSAID use are leading preventable drivers.",
    keyFacts: [
      "Early CKD often has no symptoms; routine eGFR and urine protein checks catch it while progression can be slowed.",
      "Avoid frequent over-the-counter NSAIDs (ibuprofen, diclofenac, piroxicam) if kidney function is reduced.",
    ],
    warningSigns: [
      "Markedly reduced urine output, severe leg/facial swelling, persistent nausea, or shortness of breath.",
    ],
    questionsForDoctor: [
      "What is my calculated eGFR and urine albumin-to-creatinine ratio?",
      "Do any of my regular medications need dose adjustment for kidney protection?",
    ],
    evidenceSource: "KDIGO Clinical Practice Guideline for Chronic Kidney Disease",
  },
  {
    id: "med-tb-respiratory",
    topic: "Tuberculosis (TB), Asthma & Chronic Cough",
    category: "Respiratory & Neurological",
    keywords: ["tuberculosis", "tb", "cough", "sputum", "genexpert", "asthma", "wheeze", "inhaler", "pneumonia"],
    summary:
      "Any cough lasting more than 2 weeks — especially with night sweats, weight loss, or fever — warrants Tuberculosis screening (GeneXpert MTB/RIF sputum test is widely available and free at DOTS centres in Nigeria). Episodic wheezing and chest tightness may reflect asthma.",
    keyFacts: [
      "TB is curable with a complete, uninterrupted 6-month directly observed regimen.",
      "For asthma, controller inhaled corticosteroids reduce airway inflammation and prevent emergency attacks.",
    ],
    warningSigns: [
      "Coughing up blood, severe breathlessness, bluish lips, or inability to speak full sentences.",
    ],
    questionsForDoctor: [
      "Should I submit sputum for GeneXpert MTB/RIF testing or have a chest X-ray?",
      "If asthma is suspected, what is my written action plan for reliever vs. controller inhalers?",
    ],
    evidenceSource: "WHO Consolidated Guidelines on Tuberculosis & GINA Asthma Guidelines",
  },
  {
    id: "med-ulcer-gi",
    topic: "Peptic Ulcer Disease, Gastritis & H. pylori",
    category: "Gastrointestinal",
    keywords: ["ulcer", "gastritis", "h. pylori", "pylori", "heartburn", "gerd", "acid reflux", "epigastric", "stomach pain"],
    summary:
      "Burning upper abdominal pain is commonly linked to Helicobacter pylori infection, frequent NSAID painkiller use, or gastro-oesophageal reflux (GERD). Non-invasive H. pylori stool antigen or urea breath testing confirms active infection.",
    keyFacts: [
      "Long-term NSAID painkillers (diclofenac, ibuprofen, aspirin) can irritate or erode the stomach lining.",
      "Confirmed H. pylori requires a full clinician-prescribed eradication regimen rather than antacids alone.",
    ],
    warningSigns: [
      "Vomiting blood or coffee-ground material, black tarry stools, unexplained weight loss, or difficulty swallowing.",
    ],
    questionsForDoctor: [
      "Should I be tested for H. pylori via stool antigen or urea breath test?",
      "Are any of my painkillers contributing to stomach irritation?",
    ],
    evidenceSource: "ACG Clinical Guideline on H. pylori & NICE Dyspepsia Guidelines",
  },
  {
    id: "med-lipid-cholesterol",
    topic: "Lipid Profile & Cardiovascular Risk (LDL, HDL, Triglycerides)",
    category: "Cardiovascular",
    keywords: ["cholesterol", "lipid", "ldl", "hdl", "triglyceride", "statin", "atherosclerosis"],
    summary:
      "A lipid panel measures Total Cholesterol, LDL ('bad'), HDL ('good'), and Triglycerides. Clinicians interpret LDL in context of total cardiovascular risk (age, BP, diabetes, smoking) rather than in isolation.",
    keyFacts: [
      "Optimal LDL for general adults is typically <100 mg/dL, with stricter targets (<70 mg/dL) in high cardiovascular risk or diabetes.",
      "Increasing soluble fibre (oats, beans, okra, vegetables), replacing trans/saturated fats with unsaturated oils, and 150 minutes/week of moderate exercise improve lipids.",
    ],
    warningSigns: [
      "Chest pressure on exertion, radiating arm/jaw pain, or sudden shortness of breath.",
    ],
    questionsForDoctor: [
      "What is my 10-year cardiovascular risk score and personal LDL target?",
      "Should we trial 3 months of structured lifestyle changes before considering a statin?",
    ],
    evidenceSource: "ESC/EAS Guidelines for the Management of Dyslipidaemias & AHA/ACC",
  },
  {
    id: "med-thyroid",
    topic: "Thyroid Function (TSH & Free T4)",
    category: "Metabolic & Endocrine",
    keywords: ["thyroid", "tsh", "t4", "t3", "hypothyroid", "hyperthyroid", "goitre", "goiter", "levothyroxine"],
    summary:
      "The thyroid gland regulates metabolism, heart rate, and energy. TSH is the primary screening test: elevated TSH with low Free T4 indicates hypothyroidism (fatigue, weight gain, cold intolerance); suppressed TSH with high Free T4 indicates hyperthyroidism (palpitations, weight loss, heat intolerance).",
    keyFacts: [
      "Thyroid hormone levels are especially important before and during pregnancy for healthy fetal brain development.",
      "Levothyroxine is best taken on an empty stomach 30–60 minutes before breakfast and separated from iron/calcium supplements by 4 hours.",
    ],
    warningSigns: [
      "Rapid racing heart (>120 bpm at rest), high fever with agitation, or neck swelling causing breathing/swallowing difficulty.",
    ],
    questionsForDoctor: [
      "Do I need Free T4, Free T3, or thyroid antibodies (TPO) alongside my TSH result?",
      "When should I repeat thyroid labs after any dose adjustment?",
    ],
    evidenceSource: "American Thyroid Association (ATA) & NICE Thyroid Guidelines",
  },
  {
    id: "med-uti",
    topic: "Urinary Tract Infection (UTI) & Urinalysis",
    category: "Infectious Disease",
    keywords: ["uti", "urinary", "burning urination", "dysuria", "urinalysis", "nitrite", "leukocyte", "bladder"],
    summary:
      "UTIs cause burning during urination, urgency, and frequency. Urinalysis (leukocyte esterase, nitrites) and mid-stream urine microscopy/culture/sensitivity (MCS) guide targeted antibiotic choice — especially important in pregnancy and recurrent infections.",
    keyFacts: [
      "A clean-catch mid-stream urine sample reduces contamination and improves culture accuracy.",
      "Always complete prescribed antibiotics to avoid recurrence and antimicrobial resistance.",
    ],
    warningSigns: [
      "High fever, chills, flank/lower back pain, or nausea/vomiting (possible kidney infection / pyelonephritis).",
    ],
    questionsForDoctor: [
      "Should we send a urine MCS (microscopy, culture, and sensitivity) before or alongside starting treatment?",
      "If I am pregnant, which antibiotics are safest for my trimester?",
    ],
    evidenceSource: "WHO Essential Medicines Antibiotic Book & NICE UTI Guidelines",
  },
  {
    id: "med-mental-health",
    topic: "Mental Health, Stress, Anxiety & Depression",
    category: "Mental Health",
    keywords: ["depression", "anxiety", "panic", "insomnia", "mental health", "burnout", "sadness", "hopeless"],
    summary:
      "Depression and anxiety are common, treatable medical conditions — not personal weaknesses. Persistent low mood, loss of interest, sleep disruption, or overwhelming worry lasting more than 2 weeks deserves compassionate clinical evaluation.",
    keyFacts: [
      "Evidence-based treatments include cognitive behavioural therapy (CBT), structured social support, sleep/exercise routines, and clinician-guided medication when indicated.",
      "Physical causes such as thyroid dysfunction, anaemia, or vitamin B12 deficiency can mimic mood symptoms and can be ruled out with simple labs.",
    ],
    warningSigns: [
      "Any thoughts of self-harm or suicide require immediate emergency support (call 112 in Nigeria or visit the nearest hospital).",
    ],
    questionsForDoctor: [
      "Could we screen for both mental health support options and physical contributors like thyroid or anaemia?",
      "Are there verified therapists or tele-psychiatry services I can connect with on Eleehia?",
    ],
    evidenceSource: "WHO mhGAP Intervention Guide",
  },
];
