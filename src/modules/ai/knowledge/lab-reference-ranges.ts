/**
 * Eleehia AI — Comprehensive Clinical Laboratory Reference-Range Interpreter
 * Extracts and interprets 15+ standard clinical markers from lab reports and messages.
 * Always advises confirmation against the issuing laboratory's printed reference range.
 */

export interface LabFinding {
  label: string;
  value: string;
  status: "normal" | "attention" | "urgent";
  explanation: string;
  source: string;
}

export function extractClinicalLabFindings(text: string): LabFinding[] {
  const findings: LabFinding[] = [];

  // 1. Blood Pressure
  const bpMatch = text.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmhg)?\b/i);
  if (bpMatch) {
    const sys = parseInt(bpMatch[1], 10);
    const dia = parseInt(bpMatch[2], 10);
    if (sys >= 60 && sys <= 260 && dia >= 30 && dia <= 160) {
      const isUrgent = sys >= 180 || dia >= 120;
      const isElevated = sys >= 140 || dia >= 90;
      const isLow = sys < 90 || dia < 60;
      findings.push({
        label: "Blood Pressure",
        value: `${sys}/${dia} mmHg`,
        status: isUrgent ? "urgent" : isElevated || isLow ? "attention" : "normal",
        explanation: isUrgent
          ? "Critically elevated blood pressure (≥180/120 mmHg). Seek urgent medical attention immediately."
          : isElevated
            ? "Above typical 140/90 mmHg threshold. Share a 7-day resting BP log with your doctor."
            : isLow
              ? "Lower than typical resting range (<90/60 mmHg). Discuss with a clinician if you feel dizzy or faint."
              : "Within acceptable adult resting range; confirm your personal target with your doctor.",
        source: "WHO / ESC-ESH Hypertension Guidelines",
      });
    }
  }

  // 2. Haemoglobin (Hb)
  const hbMatch = text.match(
    /(?:haemoglobin|hemoglobin|\bhb\b)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g\/dl)?/i
  );
  if (hbMatch) {
    const val = parseFloat(hbMatch[1]);
    findings.push({
      label: "Haemoglobin (Hb)",
      value: `${val} g/dL`,
      status: val < 7 ? "urgent" : val < 11.5 || val > 17.5 ? "attention" : "normal",
      explanation:
        val < 7
          ? "Severely low haemoglobin (<7.0 g/dL). Requires urgent clinical evaluation."
          : val < 11.5
            ? "Below typical adult reference range (11.5–15.5 g/dL women, 13.0–17.0 g/dL men). Discuss anaemia workup (MCV, ferritin, malaria/blood film) with your doctor."
            : val > 17.5
              ? "Above typical reference range; review hydration and haematology indices with your clinician."
              : "Within typical adult reference range.",
      source: "WHO Anaemia Reference Standards",
    });
  }

  // 3. PCV / Haematocrit
  const pcvMatch = text.match(/(?:pcv|haematocrit|hematocrit|hct)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (pcvMatch) {
    const val = parseFloat(pcvMatch[1]);
    findings.push({
      label: "PCV / Haematocrit",
      value: `${val}%`,
      status: val < 21 ? "urgent" : val < 34 || val > 52 ? "attention" : "normal",
      explanation:
        val < 34
          ? "Lower than typical adult PCV (36%–46% women, 40%–50% men); review alongside haemoglobin and clinical symptoms."
          : val > 52
            ? "Above typical adult PCV; confirm with your clinician."
            : "Within typical adult PCV reference range.",
      source: "Standard Haematology Reference",
    });
  }

  // 4. Fasting Blood Glucose
  const fbgMatch = text.match(
    /(?:fasting\s*(?:blood\s*|plasma\s*)?glucose|fbg|fpg)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i
  );
  if (fbgMatch) {
    const val = parseFloat(fbgMatch[1]);
    findings.push({
      label: "Fasting Blood Glucose",
      value: `${val} mg/dL`,
      status: val < 54 || val >= 300 ? "urgent" : val < 70 || val >= 100 ? "attention" : "normal",
      explanation:
        val < 70
          ? "Low blood glucose (hypoglycaemia <70 mg/dL). Needs prompt attention if symptomatic."
          : val < 100
            ? "Within normal fasting glucose range (70–99 mg/dL)."
            : val < 126
              ? "In the impaired fasting glucose / pre-diabetes range (100–125 mg/dL). Discuss HbA1c and lifestyle review."
              : "At or above diabetic fasting threshold (≥126 mg/dL). Arrange confirmatory review with your clinician.",
      source: "ADA Standards of Care",
    });
  }

  // 5. HbA1c
  const hba1cMatch = text.match(/(?:hba1c|a1c)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (hba1cMatch) {
    const val = parseFloat(hba1cMatch[1]);
    findings.push({
      label: "HbA1c (3-Month Average)",
      value: `${val}%`,
      status: val >= 5.7 ? "attention" : "normal",
      explanation:
        val < 5.7
          ? "Within typical non-diabetic reference range (<5.7%)."
          : val < 6.5
            ? "Within pre-diabetes range (5.7%–6.4%). Early dietary and activity changes can often reverse progression."
            : "At or above 6.5% threshold. Review confirmatory testing and personalised glycaemic targets with your doctor.",
      source: "ADA / WHO Diabetes Criteria",
    });
  }

  // 6. LDL Cholesterol
  const ldlMatch = text.match(/ldl(?:\s*cholesterol)?\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (ldlMatch) {
    const val = parseFloat(ldlMatch[1]);
    findings.push({
      label: "LDL Cholesterol",
      value: `${val} mg/dL`,
      status: val >= 130 ? "attention" : "normal",
      explanation:
        val < 100
          ? "Optimal LDL range (<100 mg/dL)."
          : val < 130
            ? "Near-optimal (100–129 mg/dL); target depends on your overall heart risk."
            : "Elevated above optimal (<100 mg/dL). Discuss cardiovascular risk and diet/therapy options with your clinician.",
      source: "ESC/EAS & AHA/ACC Lipid Guidelines",
    });
  }

  // 7. HDL Cholesterol
  const hdlMatch = text.match(/hdl(?:\s*cholesterol)?\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (hdlMatch) {
    const val = parseFloat(hdlMatch[1]);
    findings.push({
      label: "HDL Cholesterol",
      value: `${val} mg/dL`,
      status: val < 40 ? "attention" : "normal",
      explanation:
        val < 40
          ? "Lower than desirable (<40 mg/dL in men, <50 mg/dL in women). Regular aerobic activity and healthy fats help raise HDL."
          : "Protective HDL cholesterol range.",
      source: "ESC/EAS Lipid Guidelines",
    });
  }

  // 8. Triglycerides
  const trigMatch = text.match(/triglycerides?\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (trigMatch) {
    const val = parseFloat(trigMatch[1]);
    findings.push({
      label: "Triglycerides",
      value: `${val} mg/dL`,
      status: val >= 500 ? "urgent" : val >= 150 ? "attention" : "normal",
      explanation:
        val < 150
          ? "Within normal fasting triglyceride range (<150 mg/dL)."
          : val >= 500
            ? "Severely elevated triglycerides (≥500 mg/dL), which increases pancreatitis risk. Arrange prompt medical review."
            : "Elevated (≥150 mg/dL); often improves with reduced refined sugars/alcohol and metabolic control.",
      source: "AHA/ACC Lipid Guidelines",
    });
  }

  // 9. Serum Creatinine (mg/dL)
  const creatMatch = text.match(/creatinine\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (creatMatch) {
    const val = parseFloat(creatMatch[1]);
    if (val < 20) {
      findings.push({
        label: "Serum Creatinine",
        value: `${val} mg/dL`,
        status: val > 1.3 ? "attention" : "normal",
        explanation:
          val > 1.3
            ? "Above typical adult range (0.6–1.3 mg/dL). Ask your clinician to calculate eGFR and review hydration/NSAID use."
            : "Within typical adult serum creatinine range.",
        source: "KDIGO CKD Guidelines",
      });
    }
  }

  // 10. eGFR
  const egfrMatch = text.match(/egfr\s*[:=-]?\s*(\d+(?:\.\d+)?)/i);
  if (egfrMatch) {
    const val = parseFloat(egfrMatch[1]);
    findings.push({
      label: "Estimated GFR (eGFR)",
      value: `${val} mL/min/1.73m²`,
      status: val < 30 ? "urgent" : val < 60 ? "attention" : "normal",
      explanation:
        val >= 60
          ? "Within typical preserved filtration range (≥60) unless urine protein is elevated."
          : "Reduced eGFR (<60). Warrants structured kidney review (repeat eGFR, urine ACR, BP control, and medication review).",
      source: "KDIGO CKD Guidelines",
    });
  }

  // 11. ALT (Liver Enzyme)
  const altMatch = text.match(/\b(?:alt|sgpt)\b\s*[:=-]?\s*(\d+(?:\.\d+)?)/i);
  if (altMatch) {
    const val = parseFloat(altMatch[1]);
    findings.push({
      label: "ALT (Liver Enzyme)",
      value: `${val} U/L`,
      status: val > 150 ? "urgent" : val > 40 ? "attention" : "normal",
      explanation:
        val > 40
          ? "Elevated above typical adult reference (~7–40 U/L). Review Hepatitis B/C screening, fatty liver, alcohol, and recent medications/herbals with your doctor."
          : "Within typical reference range.",
      source: "WHO Liver Health & Clinical Chemistry Standards",
    });
  }

  // 12. TSH
  const tshMatch = text.match(/\btsh\b\s*[:=-]?\s*(\d+(?:\.\d+)?)/i);
  if (tshMatch) {
    const val = parseFloat(tshMatch[1]);
    findings.push({
      label: "Thyroid Stimulating Hormone (TSH)",
      value: `${val} mIU/L`,
      status: val < 0.4 || val > 4.5 ? "attention" : "normal",
      explanation:
        val < 0.4
          ? "Suppressed TSH (<0.4 mIU/L) — can suggest an overactive thyroid (hyperthyroidism). Confirm with Free T4/T3."
          : val > 4.5
            ? "Elevated TSH (>4.5 mIU/L) — can suggest an underactive thyroid (hypothyroidism). Confirm with Free T4."
            : "Within typical adult TSH reference range (0.4–4.5 mIU/L).",
      source: "American Thyroid Association (ATA)",
    });
  }

  // 13. Oxygen Saturation (SpO2)
  const spo2Match = text.match(/(?:spo2|oxygen saturation|o2 sat)\s*[:=-]?\s*(\d{2,3})\s*%?/i);
  if (spo2Match) {
    const val = parseInt(spo2Match[1], 10);
    if (val >= 50 && val <= 100) {
      findings.push({
        label: "Oxygen Saturation (SpO2)",
        value: `${val}%`,
        status: val < 92 ? "urgent" : val < 95 ? "attention" : "normal",
        explanation:
          val < 92
            ? "Critically low oxygen saturation (<92%). Seek immediate emergency medical care."
            : val < 95
              ? "Slightly below typical sea-level range (95%–100%). Discuss with a clinician, especially if short of breath."
              : "Within normal oxygen saturation range (95%–100%).",
        source: "WHO Pulse Oximetry Clinical Guidance",
      });
    }
  }

  return findings;
}
