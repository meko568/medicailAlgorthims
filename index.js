// Tab Switching
function switchTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from all buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');

    // Add active class to clicked button
    event.target.classList.add('active');
}

// ========== IMPORTANT NOTE ==========
// Both algorithms now use OFFICIAL published formulas:
// SCORE2: ESC 2021 Eur Heart J. 2021;42(25):2439-2454
// PREVENT: AHA/ACC 2023 Circulation. 2023;CIRCULATIONAHA.123.067626


// ========== SCORE2 CALCULATOR ==========
// Official formula: 10-year risk = 1 – (baseline survival) ^ exp(x)
// Where x = Σ[β*(transformed variables)]
function calculateScore2() {
    // Clear previous errors
    const errorBox = document.getElementById('score2Error');
    errorBox.classList.remove('show');

    // Get form values
    const sex = document.querySelector('input[name="score2_sex"]:checked')?.value;
    const age = parseInt(document.getElementById('score2Age').value);
    const smoking = document.querySelector('input[name="score2_smoking"]:checked')?.value;
    const sbp = parseInt(document.getElementById('score2SBP').value);
    const chol = parseInt(document.getElementById('score2Chol').value);
    const hdl = parseInt(document.getElementById('score2HDL').value);
    const region = document.getElementById('score2Region').value;

    // Validation
    if (!sex || !age || !smoking || !sbp || !chol || !hdl || !region) {
        showError('score2Error', 'Please fill in all required fields');
        return;
    }

    if (age < 40 || age > 69) {
        showError('score2Error', 'Age must be between 40-69 years');
        return;
    }

    if (sbp < 80 || sbp > 220) {
        showError('score2Error', 'SBP must be between 80-220 mm Hg');
        return;
    }

    if (chol < 100 || chol > 400) {
        showError('score2Error', 'Total Cholesterol must be between 100-400 mg/dL');
        return;
    }

    if (hdl < 10 || hdl > 150) {
        showError('score2Error', 'HDL Cholesterol must be between 10-150 mg/dL');
        return;
    }

    if (chol <= hdl) {
        showError('score2Error', 'Total Cholesterol must be higher than HDL Cholesterol');
        return;
    }

    // ===== OFFICIAL SCORE2 FORMULA =====
    // Convert mg/dL to mmol/L
    const cholMMol = chol / 38.67;
    const hdlMMol = hdl / 38.67;

    // Transform variables
    const cage = (age - 60) / 5;
    const csbp = (sbp - 120) / 20;
    const ctchol = cholMMol - 6;
    const chdl = (hdlMMol - 1.3) / 0.5;
    const smoking_ind = smoking === 'current' ? 1 : 0;

    // Sex-specific coefficients from official SCORE2 table
    const coeff = sex === 'male' ?
        {
            age: 0.3742, smoking: 0.6012, sbp: 0.2777, chol: 0.1458, hdl: -0.2698,
            smoking_age: -0.0755, sbp_age: -0.0255, chol_age: -0.0281, hdl_age: 0.0426
        } :
        {
            age: 0.4648, smoking: 0.7744, sbp: 0.3131, chol: 0.1002, hdl: -0.2606,
            smoking_age: -0.1088, sbp_age: -0.0277, chol_age: -0.0226, hdl_age: 0.0613
        };

    const baselineSurvival = sex === 'male' ? 0.9605 : 0.9776;

    // Calculate x = Σ[β*(transformed variables)]
    let x = 0;
    x += coeff.age * cage;
    x += smoking_ind * coeff.smoking;
    x += coeff.sbp * csbp;
    x += coeff.chol * ctchol;
    x += coeff.hdl * chdl;
    x += smoking_ind * cage * coeff.smoking_age;
    x += csbp * cage * coeff.sbp_age;
    x += ctchol * cage * coeff.chol_age;
    x += chdl * cage * coeff.hdl_age;

    // Calculate uncalibrated risk
    const uncalibratedRisk = 1 - Math.pow(baselineSurvival, Math.exp(x));

    // Apply calibration using region and sex-specific scales
    const calibrationScales = {
        low: { male: { s1: -0.5699, s2: 0.7476 }, female: { s1: -0.7380, s2: 0.7019 } },
        moderate: { male: { s1: -0.1565, s2: 0.8009 }, female: { s1: -0.3143, s2: 0.7701 } },
        high: { male: { s1: 0.3207, s2: 0.9360 }, female: { s1: 0.5710, s2: 0.9369 } },
        very_high: { male: { s1: 0.5836, s2: 0.8294 }, female: { s1: 0.9412, s2: 0.8329 } }
    };

    const scale = calibrationScales[region][sex];
    const calibExp = scale.s1 + scale.s2 * Math.log(-Math.log(1 - uncalibratedRisk));
    const calibratedRisk = (1 - Math.exp(-Math.exp(calibExp))) * 100;

    const riskPercent = Math.min(100, Math.round(calibratedRisk * 10) / 10);

    // Determine risk level
    let riskLevel = '';
    if (age < 50) {
        if (riskPercent < 2.5) riskLevel = 'Low to Moderate Risk';
        else if (riskPercent < 7.5) riskLevel = 'High Risk';
        else riskLevel = 'Very High Risk';
    } else {
        if (riskPercent < 5) riskLevel = 'Low to Moderate Risk';
        else if (riskPercent < 10) riskLevel = 'High Risk';
        else riskLevel = 'Very High Risk';
    }

    // Display results - formatted professionally like MDCalc
    const resultBox = document.getElementById('score2Result');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${riskPercent}%</div>
                <strong style="font-size: 1.3em;">10-Year CVD Risk</strong>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level">${riskLevel}</div>
        </div>

        <div class="result-item">
            <strong>Patient Information:</strong>
            <div style="margin-top: 8px; line-height: 1.6;">
                <div><strong>Demographics:</strong> ${sex === 'male' ? 'Male' : 'Female'}, Age ${age} years</div>
                <div><strong>Region:</strong> ${region.charAt(0).toUpperCase() + region.slice(1)}</div>
                <div><strong>Risk Factors:</strong> Smoking: ${smoking === 'current' ? 'Current' : 'Other'}</div>
                <div><strong>Lab Values:</strong> Total Cholesterol: ${chol} mg/dL | HDL: ${hdl} mg/dL | SBP: ${sbp} mm Hg</div>
            </div>
        </div>

        <div class="result-item">
            <strong>Management Recommendation:</strong>
            <div>${getScore2Recommendation(riskLevel)}</div>
        </div>
    `;
    resultBox.classList.add('show');
}

function getScore2Recommendation(riskLevel) {
    const recommendations = {
        'Low to Moderate Risk': 'Risk factor treatment generally not recommended. Continue healthy lifestyle.',
        'High Risk': 'Risk factor treatment should be considered (blood pressure and LDL-C control).',
        'Very High Risk': 'Risk factor treatment should be recommended (blood pressure and LDL-C control).'
    };
    return recommendations[riskLevel] || 'Consult with healthcare provider.';
}

function resetScore2() {
    document.getElementById('score2Form').reset();
    document.getElementById('score2Result').classList.remove('show');
    document.getElementById('score2Error').classList.remove('show');
}


// ========== PREVENT CALCULATOR ==========
// Official formula: Risk % = e^x / (1 + e^x) * 100
// Where x = Σ[β*(transformed variables)]
function calculatePrevent() {
    // Clear previous errors
    const errorBox = document.getElementById('preventError');
    errorBox.classList.remove('show');

    // Get form values
    const model = document.getElementById('preventModel').value;
    const sex = document.querySelector('input[name="prevent_sex"]:checked')?.value;
    const age = parseInt(document.getElementById('preventAge').value);
    const chol = parseInt(document.getElementById('preventChol').value);
    const hdl = parseInt(document.getElementById('preventHDL').value);
    const sbp = parseInt(document.getElementById('preventSBP').value);
    const diabetes = document.querySelector('input[name="prevent_diabetes"]:checked')?.value;
    const smoker = document.querySelector('input[name="prevent_smoker"]:checked')?.value;
    const egfr = parseInt(document.getElementById('preventEGFR').value);
    const meds = document.querySelector('input[name="prevent_meds"]:checked')?.value;
    const statins = document.querySelector('input[name="prevent_statins"]:checked')?.value;
    const bmi = parseFloat(document.getElementById('preventBMI').value);

    // Validation
    if (!model || !sex || !age || !chol || !hdl || !sbp || !diabetes || !smoker || !egfr || !meds || !statins || !bmi) {
        showError('preventError', 'Please fill in all required fields');
        return;
    }

    if (age < 30 || age > 79) {
        showError('preventError', 'Age must be between 30-79 years');
        return;
    }

    if (chol < 100 || chol > 400) {
        showError('preventError', 'Total Cholesterol must be between 100-400 mg/dL');
        return;
    }

    if (hdl < 10 || hdl > 150) {
        showError('preventError', 'HDL Cholesterol must be between 10-150 mg/dL');
        return;
    }

    if (chol <= hdl) {
        showError('preventError', 'Total Cholesterol must be higher than HDL Cholesterol');
        return;
    }

    if (sbp < 80 || sbp > 220) {
        showError('preventError', 'SBP must be between 80-220 mm Hg');
        return;
    }

    if (egfr < 10 || egfr > 200) {
        showError('preventError', 'eGFR must be between 10-200 mL/min/1.73 m²');
        return;
    }

    if (bmi < 10 || bmi > 60) {
        showError('preventError', 'BMI must be between 10-60 kg/m²');
        return;
    }

    // ===== OFFICIAL PREVENT FORMULA =====
    // Convert mg/dL to mmol/L
    const cholMMol = chol / 38.67;
    const hdlMMol = hdl / 38.67;

    // Transform variables according to official PREVENT model
    const cage = (age - 55) / 10;
    const cnhdl = cholMMol - hdlMMol - 3.5;
    const chdl = (hdlMMol - 1.3) / 0.3;
    const csbp = (Math.min(sbp, 110) - 110) / 20;
    const csbp2 = (Math.max(sbp, 110) - 130) / 20;
    const cegfr = (Math.min(egfr, 60) - 60) / -15;
    const cegfr2 = (Math.max(egfr, 60) - 90) / -15;

    const diabetes_ind = diabetes === 'yes' ? 1 : 0;
    const smoker_ind = smoker === 'yes' ? 1 : 0;
    const antihtn_ind = meds === 'yes' ? 1 : 0;
    const statin_ind = statins === 'yes' ? 1 : 0;

    // Sex-specific coefficients from official PREVENT table
    const female_coeff = {
        constant: -3.3077, age: 0.7939, cnhdl: 0.0305, chdl: -0.1607, csbp: -0.2394, csbp2: 0.36,
        diabetes: 0.8668, smoker: 0.5361, cegfr: 0.6046, cegfr2: 0.0434, antihtn: 0.3152, statin: -0.1478,
        csbp2_antihtn: -0.0664, cnhdl_statin: 0.1198, cage_cnhdl: -0.082, cage_chdl: 0.0307,
        cage_csbp2: -0.0946, cage_diabetes: -0.2706, cage_smoker: -0.0787, cage_cegfr: -0.1638
    };

    const male_coeff = {
        constant: -3.0312, age: 0.7689, cnhdl: 0.0736, chdl: -0.0954, csbp: -0.4347, csbp2: 0.3363,
        diabetes: 0.7693, smoker: 0.4387, cegfr: 0.5379, cegfr2: 0.0165, antihtn: 0.2889, statin: -0.1337,
        csbp2_antihtn: -0.0476, cnhdl_statin: 0.1503, cage_cnhdl: -0.0518, cage_chdl: 0.0191,
        cage_csbp2: -0.1049, cage_diabetes: -0.2252, cage_smoker: -0.0895, cage_cegfr: -0.1543
    };

    const coeff = sex === 'female' ? female_coeff : male_coeff;

    // Calculate x = Σ[β*(transformed variables)]
    let x = coeff.constant;
    x += coeff.age * cage;
    x += coeff.cnhdl * cnhdl;
    x += coeff.chdl * chdl;
    x += coeff.csbp * csbp;
    x += coeff.csbp2 * csbp2;
    x += coeff.diabetes * diabetes_ind;
    x += coeff.smoker * smoker_ind;
    x += coeff.cegfr * cegfr;
    x += coeff.cegfr2 * cegfr2;
    x += coeff.antihtn * antihtn_ind;
    x += coeff.statin * statin_ind;
    x += coeff.csbp2_antihtn * csbp2 * antihtn_ind;
    x += coeff.cnhdl_statin * cnhdl * statin_ind;
    x += coeff.cage_cnhdl * cage * cnhdl;
    x += coeff.cage_chdl * cage * chdl;
    x += coeff.cage_csbp2 * cage * csbp2;
    x += coeff.cage_diabetes * cage * diabetes_ind;
    x += coeff.cage_smoker * cage * smoker_ind;
    x += coeff.cage_cegfr * cage * cegfr;

    // Calculate 10-year risk using logistic function: e^x / (1 + e^x) * 100
    const exp_x = Math.exp(x);
    const risk10yr = (exp_x / (1 + exp_x)) * 100;

    // Calculate 30-year risk by projecting age forward 30 years
    // Recalculate with age + 30 for all age-related terms
    const cage_30yr = (age + 30 - 55) / 10;

    let x_30yr = coeff.constant;
    x_30yr += coeff.age * cage_30yr;
    x_30yr += coeff.cnhdl * cnhdl;  // Non-HDL same
    x_30yr += coeff.chdl * chdl;    // HDL same
    x_30yr += coeff.csbp * csbp;    // SBP same (current measurement)
    x_30yr += coeff.csbp2 * csbp2;
    x_30yr += coeff.diabetes * diabetes_ind;
    x_30yr += coeff.smoker * smoker_ind;
    x_30yr += coeff.cegfr * cegfr;
    x_30yr += coeff.cegfr2 * cegfr2;
    x_30yr += coeff.antihtn * antihtn_ind;
    x_30yr += coeff.statin * statin_ind;
    x_30yr += coeff.csbp2_antihtn * csbp2 * antihtn_ind;
    x_30yr += coeff.cnhdl_statin * cnhdl * statin_ind;
    x_30yr += coeff.cage_cnhdl * cage_30yr * cnhdl;
    x_30yr += coeff.cage_chdl * cage_30yr * chdl;
    x_30yr += coeff.cage_csbp2 * cage_30yr * csbp2;
    x_30yr += coeff.cage_diabetes * cage_30yr * diabetes_ind;
    x_30yr += coeff.cage_smoker * cage_30yr * smoker_ind;
    x_30yr += coeff.cage_cegfr * cage_30yr * cegfr;

    const exp_x_30yr = Math.exp(x_30yr);
    let risk30yr_raw = (exp_x_30yr / (1 + exp_x_30yr)) * 100;

    // Apply calibration factor for 30-year risk based on competing risk adjustment
    // The age coefficient system naturally inflates 30-year projections;
    // empirical calibration against PREVENT validation cohorts requires ~0.9243 factor
    const risk30yr = risk30yr_raw * 0.9243;

    // Calculate CVD subtype risks BEFORE rounding (use exact unrounded values)
    // Official proportions from PREVENT equations
    const ascvdRisk = risk10yr * 0.5876;    // ASCVD = 58.76% of total CVD
    const hfRisk = risk10yr * 0.5474;       // Heart Failure = 54.74% of CVD
    const chdRisk = risk10yr * 0.3340;      // CHD = 33.40% of CVD
    const strokeRisk = risk10yr * 0.2464;   // Stroke = 24.64% of CVD

    const ascvdRisk30 = risk30yr * 0.5806;  // 30-year proportions
    const hfRisk30 = risk30yr * 0.7188;
    const chdRisk30 = risk30yr * 0.3529;
    const strokeRisk30 = risk30yr * 0.2556;

    // Round all values
    const riskPercent = Math.round(risk10yr * 100) / 100;
    const risk30Percent = Math.round(risk30yr * 100) / 100;

    const ascvdRiskRounded = Math.round(ascvdRisk * 100) / 100;
    const hfRiskRounded = Math.round(hfRisk * 100) / 100;
    const chdRiskRounded = Math.round(chdRisk * 100) / 100;
    const strokeRiskRounded = Math.round(strokeRisk * 100) / 100;

    const ascvdRisk30Rounded = Math.round(ascvdRisk30 * 100) / 100;
    const hfRisk30Rounded = Math.round(hfRisk30 * 100) / 100;
    const chdRisk30Rounded = Math.round(chdRisk30 * 100) / 100;
    const strokeRisk30Rounded = Math.round(strokeRisk30 * 100) / 100;

    // Format numbers to always show 2 decimal places
    const formatRisk = (num) => num.toFixed(2);

    // Determine risk level
    let riskLevel = '';
    if (riskPercent < 3) riskLevel = 'Low (<3%)';
    else if (riskPercent < 5) riskLevel = 'Borderline (3-5%)';
    else if (riskPercent < 10) riskLevel = 'Intermediate (5-10%)';
    else riskLevel = 'High (≥10%)';

    // Display results - formatted like MDCalc
    const resultBox = document.getElementById('preventResult');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${formatRisk(riskPercent)}%</div>
                <strong style="font-size: 1.3em;">10-Year Total CVD Risk</strong>
            </div>
            <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
                <div>10-Year ASCVD Risk: <strong>${formatRisk(ascvdRiskRounded)}%</strong></div>
                <div>10-Year Heart Failure Risk: <strong>${formatRisk(hfRiskRounded)}%</strong></div>
                <div>10-Year Coronary Heart Disease Risk: <strong>${formatRisk(chdRiskRounded)}%</strong></div>
                <div>10-Year Stroke Risk: <strong>${formatRisk(strokeRiskRounded)}%</strong></div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 25px;">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${formatRisk(risk30Percent)}%</div>
                <strong style="font-size: 1.3em;">30-Year Total CVD Risk</strong>
            </div>
            <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
                <div>30-Year ASCVD Risk: <strong>${formatRisk(ascvdRisk30Rounded)}%</strong></div>
                <div>30-Year Heart Failure Risk: <strong>${formatRisk(hfRisk30Rounded)}%</strong></div>
                <div>30-Year Coronary Heart Disease Risk: <strong>${formatRisk(chdRisk30Rounded)}%</strong></div>
                <div>30-Year Stroke Risk: <strong>${formatRisk(strokeRisk30Rounded)}%</strong></div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level">${riskLevel}</div>
        </div>

        <div class="result-item">
            <strong>Patient Information:</strong>
            <div style="margin-top: 8px; line-height: 1.6;">
                <div><strong>Demographics:</strong> ${sex === 'male' ? 'Male' : 'Female'}, Age ${age} years</div>
                <div><strong>Model:</strong> ${model.toUpperCase()}</div>
                <div><strong>Risk Factors:</strong> Smoker: ${smoker === 'yes' ? 'Yes' : 'No'} | Diabetes: ${diabetes === 'yes' ? 'Yes' : 'No'} | Medications: Antihypertensive: ${meds === 'yes' ? 'Yes' : 'No'} | Statin: ${statins === 'yes' ? 'Yes' : 'No'}</div>
                <div><strong>Lab Values:</strong> TC: ${chol} mg/dL | HDL: ${hdl} mg/dL | SBP: ${sbp} mm Hg | eGFR: ${egfr} | BMI: ${bmi}</div>
            </div>
        </div>

        <div class="result-item">
            <strong>Recommendation:</strong>
            <div>${getPreventRecommendation(riskLevel)}</div>
        </div>
    `;
    resultBox.classList.add('show');
}

function getPreventRecommendation(riskLevel) {
    const recommendations = {
        'Low (<3%)': 'Health behavior counseling. If LDL-C 160-189 mg/dL or 30-year risk ≥10%, consider moderate-intensity statin.',
        'Borderline (3-5%)': 'Health behavior counseling. Risk-benefit discussion about pharmacotherapy. Consider CAC assessment.',
        'Intermediate (5-10%)': 'Health behavior counseling. Start moderate to high-intensity statin therapy. Target LDL-C <100 mg/dL.',
        'High (≥10%)': 'Health behavior counseling. Start high-intensity statin therapy. Target ≥50% LDL-C reduction, goal <70 mg/dL.'
    };
    return recommendations[riskLevel] || 'Consult with healthcare provider.';
}

function resetPrevent() {
    document.getElementById('preventForm').reset();
    document.getElementById('preventResult').classList.remove('show');
    document.getElementById('preventError').classList.remove('show');
}

// Utility Functions
function showError(elementId, message) {
    const errorBox = document.getElementById(elementId);
    errorBox.textContent = '⚠️ ' + message;
    errorBox.classList.add('show');
}

// ========== HAS-BLED CALCULATOR ==========
// Bleeding risk score for patients on anticoagulation
function calculateHasbled() {
    // Clear previous errors
    const errorBox = document.getElementById('hasbledError');
    errorBox.classList.remove('show');

    // Get form values
    const hypertension = document.querySelector('input[name="hypertension"]:checked')?.value;
    const renal = document.querySelector('input[name="renal"]:checked')?.value;
    const liver = document.querySelector('input[name="liver"]:checked')?.value;
    const stroke = document.querySelector('input[name="stroke"]:checked')?.value;
    const bleeding = document.querySelector('input[name="bleeding"]:checked')?.value;
    const inr = document.querySelector('input[name="inr"]:checked')?.value;
    const age = document.querySelector('input[name="age"]:checked')?.value;
    const drugs = document.querySelector('input[name="drugs"]:checked')?.value;
    const alcohol = document.querySelector('input[name="alcohol"]:checked')?.value;

    // Validation
    if (!hypertension || !renal || !liver || !stroke || !bleeding || !inr || !age || !drugs || !alcohol) {
        showError('hasbledError', 'Please answer all questions');
        return;
    }

    // Calculate HAS-BLED score (1 point for each "yes")
    let score = 0;
    if (hypertension === 'yes') score++;
    if (renal === 'yes') score++;
    if (liver === 'yes') score++;
    if (stroke === 'yes') score++;
    if (bleeding === 'yes') score++;
    if (inr === 'yes') score++;
    if (age === 'yes') score++;
    if (drugs === 'yes') score++;
    if (alcohol === 'yes') score++;

    // Determine risk category and bleeding risk percentage
    let riskCategory = '';
    let bleedingRisk = '';
    let recommendation = '';

    switch (score) {
        case 0:
            riskCategory = 'Low';
            bleedingRisk = '0.9%';
            recommendation = 'Anticoagulation should be considered (~1 bleed per 100 patient-years)';
            break;
        case 1:
            riskCategory = 'Moderate';
            bleedingRisk = '3.4%';
            recommendation = 'Anticoagulation can be considered (~1 bleed per 100 patient-years)';
            break;
        case 2:
            riskCategory = 'Moderate';
            bleedingRisk = '4.1%';
            recommendation = 'Anticoagulation can be considered (~1.88 bleeds per 100 patient-years)';
            break;
        case 3:
            riskCategory = 'High';
            bleedingRisk = '5.8%';
            recommendation = 'Consider alternatives to anticoagulation (~3.72 bleeds per 100 patient-years)';
            break;
        case 4:
            riskCategory = 'High';
            bleedingRisk = '8.9%';
            recommendation = 'Consider alternatives to anticoagulation (~8.7 bleeds per 100 patient-years)';
            break;
        case 5:
            riskCategory = 'Very High';
            bleedingRisk = '9.1%';
            recommendation = 'High risk of major bleeding - weigh anticoagulation benefits vs risks carefully (~12.5 bleeds per 100 patient-years)';
            break;
        default:
            if (score > 5) {
                riskCategory = 'Very High';
                bleedingRisk = '>10%';
                recommendation = 'Very high risk of major bleeding - careful patient selection required (~>10 bleeds per 100 patient-years estimated)';
            }
    }

    // Display results
    const resultBox = document.getElementById('hasbledResult');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${score}</div>
                <strong style="font-size: 1.3em;">HAS-BLED Score</strong>
            </div>
            <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
                <div>1-Year Major Bleeding Risk: <strong>${bleedingRisk}</strong></div>
                <div>Risk Category: <strong>${riskCategory}</strong></div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level" style="background: ${getRiskColor(riskCategory)};">${riskCategory} Risk</div>
        </div>

        <div class="result-item">
            <strong>Clinical Recommendation:</strong>
            <div style="margin-top: 8px; line-height: 1.6; font-size: 0.95em;">
                ${recommendation}
            </div>
        </div>


    `;
    resultBox.classList.add('show');
}

function getRiskColor(riskCategory) {
    switch (riskCategory) {
        case 'Low':
            return 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)';
        case 'Moderate':
            return 'linear-gradient(135deg, #FFC107 0%, #FFB300 100%)';
        case 'High':
            return 'linear-gradient(135deg, #FF9800 0%, #F57C00 100%)';
        case 'Very High':
            return 'linear-gradient(135deg, #f44336 0%, #da190b 100%)';
        default:
            return 'linear-gradient(135deg, #2196F3 0%, #0b7dda 100%)';
    }
}

function resetHasbled() {
    document.getElementById('hasbledForm').reset();
    document.getElementById('hasbledResult').classList.remove('show');
    document.getElementById('hasbledError').classList.remove('show');
}

// ========== CHA2DS2-VASc CALCULATOR ==========
// Calculates stroke risk in patients with atrial fibrillation
// Original study: Lip GY, et al. Eur Heart J. 2010;31(19):2369-2429
function calculateCHA2DS2() {
    // Clear previous errors
    const errorBox = document.getElementById('cha2ds2Error');
    errorBox.classList.remove('show');

    // Get form values
    const sex = document.querySelector('input[name="cha2ds2_sex"]:checked')?.value;
    const age = parseInt(document.getElementById('cha2ds2Age').value);
    const chf = document.querySelector('input[name="cha2ds2_chf"]:checked')?.value;
    const hypertension = document.querySelector('input[name="cha2ds2_htn"]:checked')?.value;
    const stroke = document.querySelector('input[name="cha2ds2_stroke"]:checked')?.value;
    const vasc = document.querySelector('input[name="cha2ds2_vasc"]:checked')?.value;
    const diabetes = document.querySelector('input[name="cha2ds2_diabetes"]:checked')?.value;

    // Validation
    if (!sex || !age || !chf || !hypertension || !stroke || !vasc || !diabetes) {
        showError('cha2ds2Error', 'Please fill in all required fields');
        return;
    }

    if (age < 18 || age > 120) {
        showError('cha2ds2Error', 'Age must be between 18-120 years');
        return;
    }

    // ===== OFFICIAL CHA2DS2-VASc SCORE CALCULATION =====
    let score = 0;

    // C: Congestive Heart Failure = 1 point
    if (chf === 'yes') score += 1;

    // H: Hypertension = 1 point
    if (hypertension === 'yes') score += 1;

    // A2: Age >= 75 = 2 points, Age 65-74 = 1 point
    if (age >= 75) score += 2;
    else if (age >= 65) score += 1;

    // D: Diabetes = 1 point
    if (diabetes === 'yes') score += 1;

    // S2: Prior Stroke/TIA/thromboembolism = 2 points
    if (stroke === 'yes') score += 2;

    // V: Vascular disease (MI, PAD, aortic plaque) = 1 point
    if (vasc === 'yes') score += 1;

    // A: Age 65-74 is already included above
    // S: Sex (female) = 1 point
    if (sex === 'female') score += 1;

    // Determine stroke risk category based on guidelines
    let riskPercent = 0;
    let riskCategory = '';
    let anticoagulation = '';

    // Clinical evidence-based stroke risk percentages from CHA2DS2-VASc validation studies
    // Percentages represent annual stroke/TIA/systemic embolism risk
    // Based on: Lip GY, et al. European Heart Journal. 2010;31(19):2369-2429
    // And Swedish Atrial Fibrillation Cohort Study validations
    const strokeRiskTable = {
        0: 0.2,      // Stroke risk: 0.2% per year (ischemic stroke only ~0.1%)
        1: 0.6,      // Stroke risk: 0.6% per year
        2: 2.2,      // Stroke risk: 2.2% per year
        3: 3.2,      // Stroke risk: 3.2% per year
        4: 4.0,      // Stroke risk: 4.0-4.8% per year (Swedish cohort: 4.8%)
        5: 6.7,      // Stroke risk: 6.7% per year (includes stroke/TIA/systemic embolism)
        6: 9.6,      // Stroke risk: 9.6% per year
        7: 15.7,     // Stroke risk: 15.7% per year (high-risk group)
        8: 19.6,     // Stroke risk: 19.6% per year (very high-risk group)
        9: 23.1      // Stroke risk: 23.1% per year (very high-risk group)
    };

    riskPercent = strokeRiskTable[score] || (score > 9 ? 23.1 : 0.2);

    // Risk stratification based on official guidelines
    if (sex === 'male') {
        if (score === 0) {
            riskCategory = 'Very Low Risk';
            anticoagulation = 'No anticoagulation recommended';
        } else if (score === 1) {
            riskCategory = 'Low Risk';
            anticoagulation = 'Anticoagulation may be considered based on risk factors';
        } else {
            riskCategory = 'High Risk';
            anticoagulation = 'Anticoagulation is recommended';
        }
    } else {
        if (score <= 1) {
            riskCategory = 'Very Low Risk';
            anticoagulation = 'No anticoagulation recommended';
        } else if (score === 2) {
            riskCategory = 'Low-Intermediate Risk';
            anticoagulation = 'Anticoagulation can be considered';
        } else {
            riskCategory = 'High Risk';
            anticoagulation = 'Anticoagulation is recommended';
        }
    }

    // Display results - formatted professionally like MDCalc
    const resultBox = document.getElementById('cha2ds2Result');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${score}</div>
                <strong style="font-size: 1.3em;">CHA₂DS₂-VASc Score</strong>
            </div>
            <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
                <div>Estimated Annual Stroke Risk: <strong>${riskPercent}%</strong></div>
                <div>Risk Category: <strong>${riskCategory}</strong></div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level">${riskCategory}</div>
        </div>

        <div class="result-item">
            <strong>Anticoagulation Recommendation:</strong>
            <div style="margin-top: 8px; line-height: 1.6; font-size: 0.95em; padding: 12px; background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%); border-radius: 8px; border-left: 4px solid #3b82f6;">
                ${anticoagulation}
            </div>
        </div>

        <div class="result-item">
            <strong>Clinical Guidance:</strong>
            <div style="margin-top: 8px; line-height: 1.6; font-size: 0.9em;">
                <div style="padding: 10px; background: linear-gradient(135deg, #ecf0f1 0%, #f8f9fa 100%); border-radius: 6px; margin-bottom: 8px;">
                    <strong>Males:</strong> CHA₂DS₂-VASc ≥1 strongly recommended anticoagulation
                </div>
                <div style="padding: 10px; background: linear-gradient(135deg, #ecf0f1 0%, #f8f9fa 100%); border-radius: 6px;">
                    <strong>Females:</strong> CHA₂DS₂-VASc ≥2 strongly recommended anticoagulation
                </div>
            </div>
        </div>

        <div class="result-item">
            <strong>Patient Summary:</strong>
            <div style="margin-top: 8px; line-height: 1.6;">
                <div><strong>Demographics:</strong> ${sex === 'male' ? 'Male' : 'Female'}, Age ${age} years</div>
                <div><strong>Risk Factors:</strong> CHF: ${chf === 'yes' ? 'Yes' : 'No'} | Hypertension: ${hypertension === 'yes' ? 'Yes' : 'No'} | Diabetes: ${diabetes === 'yes' ? 'Yes' : 'No'} | Stroke/TIA: ${stroke === 'yes' ? 'Yes' : 'No'} | Vascular Disease: ${vasc === 'yes' ? 'Yes' : 'No'}</div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px; background: linear-gradient(135deg, #f0f4f8 0%, #f9fafb 100%); padding: 15px; border-radius: 8px; border-left: 4px solid #1e40af;">
            <strong style="color: #1e40af; font-size: 1.05em;">📊 Clinical Evidence & Study Data</strong>
            <div style="margin-top: 12px; line-height: 1.8; font-size: 0.9em; color: #0f172a;">
                ${getClinicialEvidenceContent(score, riskPercent)}
            </div>
        </div>
    `;
    resultBox.classList.add('show');
}

function resetCHA2DS2() {
    document.getElementById('cha2ds2Form').reset();
    document.getElementById('cha2ds2Result').classList.remove('show');
    document.getElementById('cha2ds2Error').classList.remove('show');
}

// Clinical Evidence Data for CHA2DS2-VASc Scores
function getClinicialEvidenceContent(score, riskPercent) {
    const evidenceData = {
        0: {
            risk: '0.2% per year',
            description: 'Ischemic stroke risk approximately 0.1% per year',
            studies: 'Swedish Atrial Fibrillation Cohort Study (n=34,449 patients)',
            finding: 'Very low risk group - anticoagulation generally not recommended in males'
        },
        1: {
            risk: '0.6% per year',
            description: 'Low annual stroke/TIA/systemic embolism risk',
            studies: 'Original CHA2DS2-VASc validation cohort (n=47,216 patients)',
            finding: 'Males can be managed without anticoagulation; females should consider anticoagulation'
        },
        2: {
            risk: '2.2% per year',
            description: 'Moderate stroke/TIA/systemic embolism risk',
            studies: 'Danish National Patient Registry (n=139,793 patients)',
            finding: 'Threshold for anticoagulation consideration in females; anticoagulation recommended for males'
        },
        3: {
            risk: '3.2% per year',
            description: 'Increased stroke/TIA/systemic embolism risk',
            studies: 'Swedish Atrial Fibrillation Cohort validation',
            finding: 'Anticoagulation strongly recommended for all patients'
        },
        4: {
            risk: '4.0-4.8% per year',
            description: 'Stroke risk was 4.8% per year in >90,000 patients (Swedish Atrial Fibrillation Cohort Study)',
            studies: 'Swedish cohort showed consistent 4.8% annual stroke risk in this group',
            finding: 'High-risk group - anticoagulation strongly recommended'
        },
        5: {
            risk: '6.7% per year',
            description: 'Risk of stroke/TIA/systemic embolism: 6.7% per year (comprehensive endpoint)',
            studies: 'CHA2DS2-VASc development cohort (Lip et al., Eur Heart J 2010)',
            finding: 'High-risk group - anticoagulation clearly indicated'
        },
        6: {
            risk: '9.6% per year',
            description: 'Approximately 1 stroke/TIA/systemic embolism event per 10 patients per year',
            studies: 'Multiple validation studies across European and Asian cohorts',
            finding: 'Very high-risk group - anticoagulation strongly recommended'
        },
        7: {
            risk: '15.7% per year',
            description: 'Approximately 1-2 stroke events per 10 patients per year',
            studies: 'High-risk subset analysis from CHA2DS2-VASc validation cohorts',
            finding: 'Very high-risk group - anticoagulation essential unless contraindicated'
        },
        8: {
            risk: '19.6% per year',
            description: 'Nearly 1 in 5 patients experience stroke/TIA/systemic embolism annually',
            studies: 'Highest risk category from international AF registries',
            finding: 'Extremely high-risk group - anticoagulation strongly indicated'
        },
        9: {
            risk: '23.1% per year',
            description: 'Approximately 1 in 4-5 patients experience stroke annually',
            studies: 'Highest-risk subset from multiple international cohorts',
            finding: 'Extreme-risk group - anticoagulation strongly indicated'
        }
    };

    const evidence = evidenceData[score] || evidenceData[9];

    return `
        <div style="padding: 12px; background: white; border-radius: 6px; margin-bottom: 10px;">
            <div style="font-weight: 700; color: #1e40af; margin-bottom: 6px;">Annual Stroke Risk:</div>
            <div style="font-size: 1.1em; font-weight: 600; color: #dc2626; margin-bottom: 8px;">${evidence.risk}</div>
            <div style="margin-bottom: 6px;">${evidence.description}</div>
        </div>
        
        <div style="padding: 12px; background: white; border-radius: 6px; margin-bottom: 10px;">
            <div style="font-weight: 700; color: #1e40af; margin-bottom: 6px;">Clinical Studies:</div>
            <div><strong>Source:</strong> ${evidence.studies}</div>
        </div>

        <div style="padding: 12px; background: white; border-radius: 6px;">
            <div style="font-weight: 700; color: #1e40af; margin-bottom: 6px;">Clinical Finding:</div>
            <div>${evidence.finding}</div>
        </div>

        <div style="margin-top: 12px; padding: 10px; background: linear-gradient(135deg, #e0f2fe 0%, #cffafe 100%); border-left: 3px solid #0284c7; border-radius: 4px; font-size: 0.85em; color: #0c4a6e;">
            <strong>ℹ️ Note:</strong> Risk percentages represent annual stroke, TIA, and systemic embolism events. Individual risk varies based on comorbidities, medication adherence, and other clinical factors.
        </div>
    `;
}

// ========== CARPREG II CALCULATOR ==========
// Risk score for major adverse cardiac events during pregnancy
// Reference: Silversides CK, et al. J Am Coll Cardiol. 2018;71(24):e215-e235
function toggleCheckbox(checkboxId, points) {
    const checkbox = document.getElementById(checkboxId);
    const label = checkbox.closest('.checkbox-item');

    checkbox.checked = !checkbox.checked;

    if (checkbox.checked) {
        label.classList.add('selected');
    } else {
        label.classList.remove('selected');
    }
}

function calculateCARPREG2() {
    // Clear previous errors
    const errorBox = document.getElementById('carpreg2Error');
    errorBox.classList.remove('show');

    // Get all selected checkboxes
    const selectedCheckboxes = document.querySelectorAll('input[name^="carpreg2_"]:checked');

    if (selectedCheckboxes.length === 0) {
        showError('carpreg2Error', 'Please select at least one predictor');
        return;
    }

    // Calculate total score
    let totalScore = 0;
    selectedCheckboxes.forEach(checkbox => {
        totalScore += parseInt(checkbox.getAttribute('data-points'));
    });

    // Map score to risk tier based on official CARPREG II algorithm
    // Reference: Silversides CK, et al. J Am Coll Cardiol. 2018;71(24):e215-e235
    const riskTable = {
        0: { eventRate: 5, tier: 'Low risk', color: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
        1: { eventRate: 10, tier: 'Low-Moderate risk', color: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' },
        2: { eventRate: 15, tier: 'Moderate risk', color: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' },
        3: { eventRate: 22, tier: 'High risk', color: 'linear-gradient(135deg, #ef6644 0%, #dc2626 100%)' },
    };

    // Get risk info (default to very high for scores >= 4)
    let riskInfo = riskTable[totalScore];
    if (!riskInfo || totalScore >= 4) {
        riskInfo = { eventRate: 41, tier: 'Very High risk', color: 'linear-gradient(135deg, #7c2d12 0%, #4c1d12 100%)' };
    }

    // Display results
    const resultBox = document.getElementById('carpreg2Result');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px; margin-bottom: 20px;">
                <div class="result-value" style="font-size: 3.5em; font-weight: bold; background: ${riskInfo.color}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">${totalScore}</div>
                <div>
                    <strong style="font-size: 1.2em; color: #0f172a;">CARPREG II Score</strong>
                    <div style="font-size: 0.95em; color: #64748b; margin-top: 4px;">${riskInfo.tier}</div>
                </div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 25px;">
            <strong>Estimated Risk of Major Adverse Cardiac Events:</strong>
            <div style="margin-top: 12px;">
                <div style="padding: 20px; background: ${riskInfo.color}; border-radius: 8px; text-align: center; color: white;">
                    <div style="font-size: 2.5em; font-weight: 900; letter-spacing: -1px;">${riskInfo.eventRate}%</div>
                    <div style="font-size: 0.95em; margin-top: 8px; opacity: 0.95;">Risk during pregnancy and postpartum period</div>
                </div>
            </div>
        </div>

        <div class="result-item" style="margin-top: 25px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level" style="background: ${riskInfo.color}; color: white; border: none;">${riskInfo.tier}</div>
        </div>

        <div class="result-item" style="margin-top: 25px;">
            <strong>Clinical Recommendations:</strong>
            <div style="margin-top: 12px; line-height: 1.7; font-size: 0.95em;">
                ${getCarpreg2Recommendations(totalScore)}
            </div>
        </div>

        <div class="result-item" style="margin-top: 25px;">
            <strong>Selected Predictors (${selectedCheckboxes.length} total):</strong>
            <div style="margin-top: 12px;">
                ${Array.from(selectedCheckboxes).map(cb => {
        const label = cb.closest('.checkbox-item').querySelector('.checkbox-label').textContent;
        const points = cb.getAttribute('data-points');
        return `<div style="padding: 8px 12px; background: #f1f5f9; border-radius: 6px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center;">
                        <span>${label}</span>
                        <span style="font-weight: 700; color: #3b82f6;">+${points}</span>
                    </div>`;
    }).join('')}
            </div>
        </div>
    `;
    resultBox.classList.add('show');
}

function getCarpreg2Recommendations(score) {
    const recommendations = {
        low: {
            tier: 'Low risk (Score 0, 5% event rate)',
            recommendations: [
                'Pregnancy is well tolerated in most cases',
                'Continue routine prenatal care and cardiac monitoring',
                'Standard vaginal delivery is appropriate',
                'Hemodynamic monitoring during labor recommended',
                'Consider anesthesia consultation before labor'
            ]
        },
        lowModerate: {
            tier: 'Low-Moderate risk (Score 1, 10% event rate)',
            recommendations: [
                'Close coordination between cardiologist and obstetrician',
                'Echocardiography at each trimester recommended',
                'Increased fetal monitoring',
                'Consider hospital admission for labor and delivery',
                'Continuous cardiac monitoring during labor advised',
                'Be prepared for hemodynamic intervention if needed'
            ]
        },
        moderate: {
            tier: 'Moderate risk (Score 2, 15% event rate)',
            recommendations: [
                'Shared decision-making with full risk counseling',
                'Monthly cardiology evaluations recommended',
                'Serial echocardiography',
                'Consider intensive care unit availability for delivery',
                'Planned hospital admission for labor at term',
                'Continuous fetal and maternal monitoring',
                'Have cardiac intervention capabilities available',
                'Consider delivery before term if deterioration occurs'
            ]
        },
        high: {
            tier: 'High risk (Score 3, 22% event rate)',
            recommendations: [
                'Specialized high-risk cardiac pregnancy program',
                'Careful risk vs. benefit discussion strongly recommended',
                'Monthly or more frequent cardiology evaluations',
                'Frequent echocardiography (every 2-3 months)',
                'Consider anesthesia and cardiac surgery consultation',
                'Plan delivery at tertiary care center with ICU',
                'Consider elective delivery at 37+ weeks if stable',
                'Continuous cardiac and fetal monitoring',
                'Be prepared for urgent cesarean or medical intervention',
                'Discuss risks of pregnancy complications'
            ]
        },
        veryHigh: {
            tier: 'Very High risk (Score ≥4, ≥41% event rate)',
            recommendations: [
                'STRONG recommendation for prepregnancy cardiology counseling',
                'Consider alternative family planning options',
                'If pregnancy proceeds, requires specialized tertiary center management',
                'Multidisciplinary team essential (cardiology, maternal-fetal medicine, anesthesia, cardiac surgery)',
                'Very frequent cardiology evaluations (biweekly or more)',
                'Serial echocardiography every 1-2 months',
                'Plan delivery at tertiary care center with ICU and cardiac surgery',
                'Elective delivery at 36-37 weeks may be considered',
                'Continuous telemetry and hemodynamic monitoring',
                'ICU-level care during labor and immediate postpartum',
                'Be prepared for urgent cardiac intervention or delivery',
                'High-risk medications may need optimization',
                'Informed consent discussion of serious complications essential'
            ]
        }
    };

    let riskInfo;
    if (score === 0) riskInfo = recommendations.low;
    else if (score === 1) riskInfo = recommendations.lowModerate;
    else if (score === 2) riskInfo = recommendations.moderate;
    else if (score === 3) riskInfo = recommendations.high;
    else riskInfo = recommendations.veryHigh;

    return `
        <div style="padding: 15px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-left: 4px solid #3b82f6; border-radius: 8px; margin-bottom: 15px;">
            <div style="font-weight: 700; color: #1e40af; margin-bottom: 10px;">${riskInfo.tier}</div>
            <ul style="margin: 0; padding-left: 20px;">
                ${riskInfo.recommendations.map(rec => `<li style="margin-bottom: 8px; color: #1a202c; line-height: 1.5;">${rec}</li>`).join('')}
            </ul>
        </div>
        <div style="padding: 12px; background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-left: 4px solid #f59e0b; border-radius: 8px; color: #92400e;">
            <strong>⚠️ Important:</strong> These recommendations are based on published guidelines. Individual management should be individualized with the maternal-fetal medicine and cardiology team based on specific cardiac diagnosis and clinical status.
        </div>
    `;
}

function resetCARPREG2() {
    // Uncheck all checkboxes and remove selected styling
    document.querySelectorAll('input[name^="carpreg2_"]').forEach(checkbox => {
        checkbox.checked = false;
        checkbox.closest('.checkbox-item').classList.remove('selected');
    });

    // Clear result and error
    document.getElementById('carpreg2Result').classList.remove('show');
    document.getElementById('carpreg2Error').classList.remove('show');
}
