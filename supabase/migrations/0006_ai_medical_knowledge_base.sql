-- ==============================================================================
-- Eleehia Migration 0006: Eleehia AI Researched Medical Knowledge Base
-- Stores clinician-reviewed, evidence-grounded medical knowledge in PostgreSQL
-- with full-text search (tsvector + GIN) for Eleehia AI retrieval (eleehia-med-v2).
-- ==============================================================================

create table if not exists public.ai_medical_knowledge (
  id text primary key,
  topic text not null,
  category text not null,
  keywords text[] not null default '{}',
  summary text not null,
  key_facts jsonb not null default '[]'::jsonb,
  warning_signs jsonb not null default '[]'::jsonb,
  questions_for_doctor jsonb not null default '[]'::jsonb,
  evidence_source text not null,
  region_focus text not null default 'Nigeria & Global',
  is_active boolean not null default true,
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(topic, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(evidence_source, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_medical_knowledge_search
  on public.ai_medical_knowledge using gin (search_vector);

alter table public.ai_medical_knowledge enable row level security;

drop policy if exists "Active AI medical knowledge is readable" on public.ai_medical_knowledge;
create policy "Active AI medical knowledge is readable"
  on public.ai_medical_knowledge for select
  using (is_active = true);

-- Seed researched clinical knowledge entries
insert into public.ai_medical_knowledge (id, topic, category, keywords, summary, evidence_source)
values
  ('med-hypertension', 'Hypertension (High Blood Pressure)', 'Cardiovascular', array['hypertension','blood pressure','bp','amlodipine','lisinopril'], 'Sustained elevation of arterial blood pressure (>=140/90 mmHg). Consistent control prevents stroke, heart failure, and kidney disease.', 'WHO Guideline for Pharmacological Treatment of Hypertension & ESC/ESH'),
  ('med-diabetes', 'Diabetes Mellitus & Pre-Diabetes (HbA1c / Glucose)', 'Metabolic & Endocrine', array['diabetes','hba1c','glucose','metformin','insulin'], 'Chronically elevated blood glucose (FPG >=126 mg/dL or HbA1c >=6.5%). Regular kidney, retinal, and foot screening prevents complications.', 'ADA Standards of Care in Diabetes & WHO'),
  ('med-malaria', 'Malaria (Plasmodium falciparum)', 'Infectious Disease', array['malaria','rdt','plasmodium','act','artemether','lumefantrine'], 'Parasitological confirmation via Malaria RDT or microscopy is required before starting ACT therapy.', 'WHO Guidelines for Malaria & Nigeria FMOH'),
  ('med-typhoid', 'Enteric Fever (Typhoid) & Widal Limitations', 'Infectious Disease', array['typhoid','widal','salmonella','enteric fever'], 'Single Widal tests have high false-positive rates in endemic regions; blood/stool culture is the diagnostic gold standard.', 'WHO Typhoid Surveillance & NCDC Nigeria'),
  ('med-sickle-cell', 'Sickle Cell Disease & Haemoglobin Genotype (AA, AS, SS, SC)', 'Haematology & Genetic', array['sickle','genotype','hbss','hbsc','electrophoresis','hplc','hydroxyurea'], 'Inherited haemoglobin disorder common in Nigeria. Confirmed electrophoresis/HPLC, hydration, malaria prevention, and specialist care save lives.', 'Nigeria National Guidelines for Sickle Cell Disease & WHO'),
  ('med-anaemia', 'Anaemia (Low Haemoglobin / PCV)', 'Haematology & Genetic', array['anaemia','haemoglobin','pcv','ferritin','iron'], 'Low haemoglobin (<12 g/dL non-pregnant women, <11 g/dL pregnancy, <13 g/dL men) requires identifying the underlying cause before long-term supplements.', 'WHO Haemoglobin Concentrations for Anaemia'),
  ('med-preeclampsia-maternal', 'Antenatal Care, Pre-eclampsia & Maternal Safety', 'Maternal & Reproductive', array['pregnancy','antenatal','pre-eclampsia','ogtt','fetal movement'], 'WHO recommends >=8 antenatal contacts; BP >=140/90 after 20 weeks with headache, blurred vision, or swelling needs urgent obstetric review.', 'WHO Antenatal Care Recommendations & ACOG'),
  ('med-hepatitis-b', 'Hepatitis B & Liver Health (ALT / AST / HBsAg)', 'Renal & Hepatic', array['hepatitis','hbsag','liver','alt','ast','jaundice'], 'HBsAg screening, newborn birth-dose vaccination, and avoiding unregulated hepatotoxic mixtures protect liver health.', 'WHO Guidelines for Chronic Hepatitis B'),
  ('med-ckd', 'Kidney Health (Creatinine, eGFR & Urine Protein)', 'Renal & Hepatic', array['kidney','renal','creatinine','egfr','ckd','proteinuria'], 'Early CKD detection via eGFR and urine ACR plus BP/diabetes control and NSAID avoidance preserves kidney function.', 'KDIGO Clinical Practice Guideline for CKD'),
  ('med-tb-respiratory', 'Tuberculosis (TB), Asthma & Chronic Cough', 'Respiratory & Neurological', array['tuberculosis','tb','cough','genexpert','asthma','inhaler'], 'Cough >2 weeks warrants GeneXpert MTB/RIF sputum screening; TB is curable with complete 6-month therapy.', 'WHO Consolidated Guidelines on TB & GINA'),
  ('med-ulcer-gi', 'Peptic Ulcer Disease, Gastritis & H. pylori', 'Gastrointestinal', array['ulcer','gastritis','h. pylori','gerd','heartburn'], 'Upper abdominal pain is often linked to H. pylori or NSAIDs; confirm active H. pylori via stool antigen or urea breath test.', 'ACG H. pylori & NICE Dyspepsia Guidelines'),
  ('med-lipid-cholesterol', 'Lipid Profile & Cardiovascular Risk (LDL, HDL, Triglycerides)', 'Cardiovascular', array['cholesterol','lipid','ldl','hdl','triglyceride','statin'], 'Interpret LDL in context of total cardiovascular risk, blood pressure, and metabolic profile.', 'ESC/EAS & AHA/ACC Dyslipidaemia Guidelines'),
  ('med-thyroid', 'Thyroid Function (TSH & Free T4)', 'Metabolic & Endocrine', array['thyroid','tsh','t4','hypothyroid','hyperthyroid','levothyroxine'], 'TSH screens thyroid function; confirm abnormalities with Free T4 and monitor closely in pregnancy.', 'American Thyroid Association (ATA) & NICE'),
  ('med-uti', 'Urinary Tract Infection (UTI) & Urinalysis', 'Infectious Disease', array['uti','urinary','dysuria','urinalysis','nitrite'], 'Clean-catch mid-stream urine MCS guides targeted antibiotic treatment, especially in pregnancy.', 'WHO AWaRe Antibiotic Book & NICE'),
  ('med-mental-health', 'Mental Health, Stress, Anxiety & Depression', 'Mental Health', array['depression','anxiety','panic','insomnia','mental health'], 'Persistent low mood or anxiety >2 weeks is treatable via CBT, clinical support, and ruling out physical mimics.', 'WHO mhGAP Intervention Guide')
on conflict (id) do update set
  topic = excluded.topic,
  summary = excluded.summary,
  evidence_source = excluded.evidence_source,
  updated_at = now();
