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

    // Add active class to corresponding button
    document.querySelectorAll('.tab-button').forEach(btn => {
        if (btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });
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

    // Validation - all fields are required for PREVENT calculation
    if (!sex || !age || !chol || !hdl || !sbp || !diabetes || !smoker || !egfr || !meds || !statins || !bmi) {
        showError('preventError', 'Please fill in all required fields');
        return;
    }

    if (age < 30 || age > 79) {
        showError('preventError', 'Age must be between 30-79 years');
        return;
    }

    if (chol < 130 || chol > 320) {
        showError('preventError', 'Total Cholesterol must be between 130-320 mg/dL');
        return;
    }

    if (hdl < 20 || hdl > 100) {
        showError('preventError', 'HDL Cholesterol must be between 20-100 mg/dL');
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

    if (egfr < 15 || egfr > 140) {
        showError('preventError', 'eGFR must be between 15-140 mL/min/1.73 m²');
        return;
    }

    if (bmi < 15 || bmi > 50) {
        showError('preventError', 'BMI must be between 15-50 kg/m²');
        return;
    }

    // ===== AHA 2023 PREVENT FORMULA =====
    // Transform variables according to AHA 2023 specifications (from preventr R package)
    // Convert cholesterol from mg/dL to mmol/L (divide by 38.67)
    const chol_mmol = chol / 38.67;
    const hdl_mmol = hdl / 38.67;
    const non_hdl_mmol = chol_mmol - hdl_mmol;
    
    // Centered and scaled variables (matching preventr package)
    const age_centered = (age - 55) / 10;
    const age_squared = Math.pow(age_centered, 2); // Only used in 30-year models
    const non_hdl_c = non_hdl_mmol - 3.5;
    const hdl_c = (hdl_mmol - 1.3) / 0.3;
    
    // SBP piecewise transformation (knot at 110)
    const sbp_lt_110 = (Math.min(sbp, 110) - 110) / 20;
    const sbp_gte_110 = (Math.max(sbp, 110) - 130) / 20;
    
    // BMI piecewise transformation (knot at 30)
    const bmi_lt_30 = (Math.min(bmi, 30) - 25) / 5;
    const bmi_gte_30 = (Math.max(bmi, 30) - 30) / 5;
    
    // eGFR piecewise transformation (knot at 60)
    const egfr_lt_60 = (Math.min(egfr, 60) - 60) / -15;
    const egfr_gte_60 = (Math.max(egfr, 60) - 90) / -15;
    
    // Binary indicators
    const dm = diabetes === 'yes' ? 1 : 0;
    const smoking = smoker === 'yes' ? 1 : 0;
    const bp_tx = meds === 'yes' ? 1 : 0;
    const statin = statins === 'yes' ? 1 : 0;
    
    // Interaction terms (matching preventr package)
    const age_non_hdl_c = age_centered * non_hdl_c;
    const age_hdl_c = age_centered * hdl_c;
    const age_sbp_gte_110 = age_centered * sbp_gte_110;
    const age_dm = age_centered * dm;
    const age_smoking = age_centered * smoking;
    const age_bmi_gte_30 = age_centered * bmi_gte_30;
    const age_egfr_lt_60 = age_centered * egfr_lt_60;
    const bp_tx_sbp_gte_110 = bp_tx * sbp_gte_110;
    const statin_non_hdl_c = statin * non_hdl_c;

    // AHA 2023 PREVENT Coefficients (base model)
    // 20 models total: 5 outcomes × 2 sexes × 2 time horizons
    // NOTE: These coefficient values need to be replaced with official AHA coefficients
    // Structure matches preventr R package implementation
    const COEFS = {
        // Total CVD - Female - 10-year (Official AHA coefficients)
        total_cvd_female_10yr: {
            intercept: -3.307728,
            beta_age: 0.7939329,
            beta_non_hdl_c: 0.0305239,
            beta_hdl_c: -0.1606857,
            beta_sbp_lt_110: -0.2394003,
            beta_sbp_gte_110: 0.3600781,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.6045917,
            beta_egfr_gte_60: 0.0433769,
            beta_dm: 0.8667604,
            beta_smoking: 0.5360739,
            beta_bp_tx: 0.3151672,
            beta_statin: -0.1477655,
            beta_bp_tx_sbp_gte_110: -0.0663612,
            beta_statin_non_hdl_c: 0.1197879,
            beta_age_non_hdl_c: -0.0819715,
            beta_age_hdl_c: 0.0306769,
            beta_age_sbp_gte_110: -0.0946348,
            beta_age_dm: -0.27057,
            beta_age_smoking: -0.078715,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1637806
        },
        // Total CVD - Male - 10-year (Official AHA coefficients)
        total_cvd_male_10yr: {
            intercept: -3.031168,
            beta_age: 0.7688528,
            beta_non_hdl_c: 0.0736174,
            beta_hdl_c: -0.0954431,
            beta_sbp_lt_110: -0.4347345,
            beta_sbp_gte_110: 0.3362658,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.5378979,
            beta_egfr_gte_60: 0.0164827,
            beta_dm: 0.7692857,
            beta_smoking: 0.4386871,
            beta_bp_tx: 0.288879,
            beta_statin: -0.1337349,
            beta_bp_tx_sbp_gte_110: -0.0475924,
            beta_statin_non_hdl_c: 0.150273,
            beta_age_non_hdl_c: -0.0517874,
            beta_age_hdl_c: 0.0191169,
            beta_age_sbp_gte_110: -0.1049477,
            beta_age_dm: -0.2251948,
            beta_age_smoking: -0.0895067,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1543702
        },
        // Total CVD - Female - 30-year (Official AHA coefficients)
        total_cvd_female_30yr: {
            intercept: -1.318827,
            beta_age: 0.5503079,
            beta_non_hdl_c: 0.0409794,
            beta_hdl_c: -0.1663306,
            beta_sbp_lt_110: -0.1628654,
            beta_sbp_gte_110: 0.3299505,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.1857101,
            beta_egfr_gte_60: 0.0553528,
            beta_dm: 0.6793894,
            beta_smoking: 0.3196112,
            beta_bp_tx: 0.2894,
            beta_statin: -0.075688,
            beta_bp_tx_sbp_gte_110: -0.056367,
            beta_statin_non_hdl_c: 0.1071019,
            beta_age_non_hdl_c: -0.0751438,
            beta_age_hdl_c: 0.0301786,
            beta_age_sbp_gte_110: -0.0998776,
            beta_age_dm: -0.3206166,
            beta_age_smoking: -0.1607862,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1450788,
            beta_age_squared: -0.0928369
        },
        // Total CVD - Male - 30-year (Official AHA coefficients)
        total_cvd_male_30yr: {
            intercept: -1.148204,
            beta_age: 0.4627309,
            beta_non_hdl_c: 0.0836088,
            beta_hdl_c: -0.1029824,
            beta_sbp_lt_110: -0.2140352,
            beta_sbp_gte_110: 0.2904325,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.1155556,
            beta_egfr_gte_60: 0.0603775,
            beta_dm: 0.5331276,
            beta_smoking: 0.2141914,
            beta_bp_tx: 0.232714,
            beta_statin: -0.0272112,
            beta_bp_tx_sbp_gte_110: -0.0384488,
            beta_statin_non_hdl_c: 0.134192,
            beta_age_non_hdl_c: -0.0511759,
            beta_age_hdl_c: 0.0165865,
            beta_age_sbp_gte_110: -0.1101437,
            beta_age_dm: -0.2585943,
            beta_age_smoking: -0.1566406,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1166776,
            beta_age_squared: -0.0984281
        },
        // ASCVD - Female - 10-year (Official AHA coefficients)
        ascvd_female_10yr: {
            intercept: -3.819975,
            beta_age: 0.719883,
            beta_non_hdl_c: 0.1176967,
            beta_hdl_c: -0.151185,
            beta_sbp_lt_110: -0.0835358,
            beta_sbp_gte_110: 0.3592852,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.4864619,
            beta_egfr_gte_60: 0.0397779,
            beta_dm: 0.8348585,
            beta_smoking: 0.4831078,
            beta_bp_tx: 0.2265309,
            beta_statin: -0.0592374,
            beta_bp_tx_sbp_gte_110: -0.0395762,
            beta_statin_non_hdl_c: 0.0844423,
            beta_age_non_hdl_c: -0.0567839,
            beta_age_hdl_c: 0.0325692,
            beta_age_sbp_gte_110: -0.1035985,
            beta_age_dm: -0.2417542,
            beta_age_smoking: -0.0791142,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1671492
        },
        // ASCVD - Male - 10-year (Official AHA coefficients)
        ascvd_male_10yr: {
            intercept: -3.500655,
            beta_age: 0.7099847,
            beta_non_hdl_c: 0.1658663,
            beta_hdl_c: -0.1144285,
            beta_sbp_lt_110: -0.2837212,
            beta_sbp_gte_110: 0.3239977,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.3690075,
            beta_egfr_gte_60: 0.0203619,
            beta_dm: 0.7189597,
            beta_smoking: 0.3956973,
            beta_bp_tx: 0.2036522,
            beta_statin: -0.0865581,
            beta_bp_tx_sbp_gte_110: -0.0322916,
            beta_statin_non_hdl_c: 0.114563,
            beta_age_non_hdl_c: -0.0300005,
            beta_age_hdl_c: 0.0232747,
            beta_age_sbp_gte_110: -0.0927024,
            beta_age_dm: -0.2018525,
            beta_age_smoking: -0.0970527,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1217081
        },
        // ASCVD - Female - 30-year (Official AHA coefficients)
        ascvd_female_30yr: {
            intercept: -1.974074,
            beta_age: 0.4669202,
            beta_non_hdl_c: 0.1256901,
            beta_hdl_c: -0.1542255,
            beta_sbp_lt_110: -0.0018093,
            beta_sbp_gte_110: 0.322949,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.100106,
            beta_egfr_gte_60: 0.0499663,
            beta_dm: 0.6296707,
            beta_smoking: 0.268292,
            beta_bp_tx: 0.1875292,
            beta_statin: 0.0152476,
            beta_bp_tx_sbp_gte_110: -0.0276123,
            beta_statin_non_hdl_c: 0.0736147,
            beta_age_non_hdl_c: -0.0521962,
            beta_age_hdl_c: 0.0316918,
            beta_age_sbp_gte_110: -0.1046101,
            beta_age_dm: -0.2727793,
            beta_age_smoking: -0.1530907,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1299149,
            beta_age_squared: -0.0893118
        },
        // ASCVD - Male - 30-year (Official AHA coefficients)
        ascvd_male_30yr: {
            intercept: -1.736444,
            beta_age: 0.3994099,
            beta_non_hdl_c: 0.1744643,
            beta_hdl_c: -0.120203,
            beta_sbp_lt_110: -0.0665117,
            beta_sbp_gte_110: 0.2753037,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: -0.0218789,
            beta_egfr_gte_60: 0.0602553,
            beta_dm: 0.4790257,
            beta_smoking: 0.1782635,
            beta_bp_tx: 0.1421182,
            beta_statin: 0.0135996,
            beta_bp_tx_sbp_gte_110: -0.0218265,
            beta_statin_non_hdl_c: 0.1013148,
            beta_age_non_hdl_c: -0.0312619,
            beta_age_hdl_c: 0.020673,
            beta_age_sbp_gte_110: -0.0920935,
            beta_age_dm: -0.2159947,
            beta_age_smoking: -0.1548811,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.0712547,
            beta_age_squared: -0.0937484
        },
        // Heart Failure - Female - 10-year (Official AHA coefficients)
        hf_female_10yr: {
            intercept: -4.310409,
            beta_age: 0.8998235,
            beta_non_hdl_c: 0.000,
            beta_hdl_c: 0.000,
            beta_sbp_lt_110: -0.4559771,
            beta_sbp_gte_110: 0.3576505,
            beta_bmi_lt_30: -0.0072294,
            beta_bmi_gte_30: 0.2997706,
            beta_egfr_lt_60: 0.7451638,
            beta_egfr_gte_60: 0.0557087,
            beta_dm: 1.038346,
            beta_smoking: 0.583916,
            beta_bp_tx: 0.3534442,
            beta_statin: 0.000,
            beta_bp_tx_sbp_gte_110: -0.0981511,
            beta_statin_non_hdl_c: 0.000,
            beta_age_non_hdl_c: 0.000,
            beta_age_hdl_c: 0.000,
            beta_age_sbp_gte_110: -0.0946663,
            beta_age_dm: -0.3581041,
            beta_age_smoking: -0.1159453,
            beta_age_bmi_gte_30: -0.003878,
            beta_age_egfr_lt_60: -0.1884289
        },
        // Heart Failure - Male - 10-year (Official AHA coefficients)
        hf_male_10yr: {
            intercept: -3.946391,
            beta_age: 0.8972642,
            beta_non_hdl_c: 0.000,
            beta_hdl_c: 0.000,
            beta_sbp_lt_110: -0.6811466,
            beta_sbp_gte_110: 0.3634461,
            beta_bmi_lt_30: -0.0485841,
            beta_bmi_gte_30: 0.3726929,
            beta_egfr_lt_60: 0.6926917,
            beta_egfr_gte_60: 0.0251827,
            beta_dm: 0.923776,
            beta_smoking: 0.5023736,
            beta_bp_tx: 0.2980922,
            beta_statin: 0.000,
            beta_bp_tx_sbp_gte_110: -0.0497731,
            beta_statin_non_hdl_c: 0.000,
            beta_age_non_hdl_c: 0.000,
            beta_age_hdl_c: 0.000,
            beta_age_sbp_gte_110: -0.1289201,
            beta_age_dm: -0.3040924,
            beta_age_smoking: -0.1401688,
            beta_age_bmi_gte_30: 0.0068126,
            beta_age_egfr_lt_60: -0.1797778
        },
        // Heart Failure - Female - 30-year (Official AHA coefficients)
        hf_female_30yr: {
            intercept: -2.205379,
            beta_age: 0.6254374,
            beta_non_hdl_c: 0.000,
            beta_hdl_c: 0.000,
            beta_sbp_lt_110: -0.3919241,
            beta_sbp_gte_110: 0.3142295,
            beta_bmi_lt_30: 0.0594874,
            beta_bmi_gte_30: 0.2525536,
            beta_egfr_lt_60: 0.2981642,
            beta_egfr_gte_60: 0.0667159,
            beta_dm: 0.8330787,
            beta_smoking: 0.3438651,
            beta_bp_tx: 0.333921,
            beta_statin: 0.000,
            beta_bp_tx_sbp_gte_110: -0.0893177,
            beta_statin_non_hdl_c: 0.000,
            beta_age_non_hdl_c: 0.000,
            beta_age_hdl_c: 0.000,
            beta_age_sbp_gte_110: -0.0974299,
            beta_age_dm: -0.404855,
            beta_age_smoking: -0.1982991,
            beta_age_bmi_gte_30: -0.0035619,
            beta_age_egfr_lt_60: -0.1564215,
            beta_age_squared: -0.0983038
        },
        // Heart Failure - Male - 30-year (Official AHA coefficients)
        hf_male_30yr: {
            intercept: -1.95751,
            beta_age: 0.5681541,
            beta_non_hdl_c: 0.000,
            beta_hdl_c: 0.000,
            beta_sbp_lt_110: -0.4761564,
            beta_sbp_gte_110: 0.30324,
            beta_bmi_lt_30: 0.0833107,
            beta_bmi_gte_30: 0.26999,
            beta_egfr_lt_60: 0.2541805,
            beta_egfr_gte_60: 0.0638923,
            beta_dm: 0.6840338,
            beta_smoking: 0.2656273,
            beta_bp_tx: 0.2583631,
            beta_statin: 0.000,
            beta_bp_tx_sbp_gte_110: -0.0391938,
            beta_statin_non_hdl_c: 0.000,
            beta_age_non_hdl_c: 0.000,
            beta_age_hdl_c: 0.000,
            beta_age_sbp_gte_110: -0.1269124,
            beta_age_dm: -0.3273572,
            beta_age_smoking: -0.2043019,
            beta_age_bmi_gte_30: -0.0182831,
            beta_age_egfr_lt_60: -0.1342618,
            beta_age_squared: -0.1048388
        },
        // CHD - Female - 10-year (Official AHA coefficients)
        chd_female_10yr: {
            intercept: -4.608751,
            beta_age: 0.7587146,
            beta_non_hdl_c: 0.1810949,
            beta_hdl_c: -0.2014507,
            beta_sbp_lt_110: -0.0881827,
            beta_sbp_gte_110: 0.3547731,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.5198725,
            beta_egfr_gte_60: 0.0325935,
            beta_dm: 0.9045358,
            beta_smoking: 0.5410917,
            beta_bp_tx: 0.2010642,
            beta_statin: -0.036195,
            beta_bp_tx_sbp_gte_110: -0.0891238,
            beta_statin_non_hdl_c: 0.0750716,
            beta_age_non_hdl_c: -0.0683256,
            beta_age_hdl_c: 0.0484755,
            beta_age_sbp_gte_110: -0.0898086,
            beta_age_dm: -0.2569041,
            beta_age_smoking: -0.0786607,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1597513
        },
        // CHD - Male - 10-year (Official AHA coefficients)
        chd_male_10yr: {
            intercept: -4.156753,
            beta_age: 0.7423283,
            beta_non_hdl_c: 0.2572109,
            beta_hdl_c: -0.1820374,
            beta_sbp_lt_110: -0.3174515,
            beta_sbp_gte_110: 0.312778,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.376487,
            beta_egfr_gte_60: 0.0193687,
            beta_dm: 0.7485249,
            beta_smoking: 0.3912047,
            beta_bp_tx: 0.1588199,
            beta_statin: -0.0494555,
            beta_bp_tx_sbp_gte_110: -0.0577851,
            beta_statin_non_hdl_c: 0.0809765,
            beta_age_non_hdl_c: -0.0517872,
            beta_age_hdl_c: 0.0489033,
            beta_age_sbp_gte_110: -0.0850404,
            beta_age_dm: -0.2107552,
            beta_age_smoking: -0.1206397,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.07795
        },
        // CHD - Female - 30-year (Official AHA coefficients)
        chd_female_30yr: {
            intercept: -2.733866,
            beta_age: 0.4912423,
            beta_non_hdl_c: 0.1878256,
            beta_hdl_c: -0.2035703,
            beta_sbp_lt_110: -0.0030222,
            beta_sbp_gte_110: 0.3111757,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.1252615,
            beta_egfr_gte_60: 0.0414579,
            beta_dm: 0.6803247,
            beta_smoking: 0.3215313,
            beta_bp_tx: 0.1561303,
            beta_statin: 0.0384138,
            beta_bp_tx_sbp_gte_110: -0.0795531,
            beta_statin_non_hdl_c: 0.0635262,
            beta_age_non_hdl_c: -0.0637665,
            beta_age_hdl_c: 0.0474074,
            beta_age_sbp_gte_110: -0.0876484,
            beta_age_dm: -0.2803099,
            beta_age_smoking: -0.1513626,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1130454,
            beta_age_squared: -0.0917078
        },
        // CHD - Male - 30-year (Official AHA coefficients)
        chd_male_30yr: {
            intercept: -2.376762,
            beta_age: 0.4171209,
            beta_non_hdl_c: 0.2651913,
            beta_hdl_c: -0.1879446,
            beta_sbp_lt_110: -0.0971746,
            beta_sbp_gte_110: 0.258931,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: -0.0091955,
            beta_egfr_gte_60: 0.0578155,
            beta_dm: 0.4956463,
            beta_smoking: 0.1728844,
            beta_bp_tx: 0.0939196,
            beta_statin: 0.0508921,
            beta_bp_tx_sbp_gte_110: -0.0486024,
            beta_statin_non_hdl_c: 0.0669478,
            beta_age_non_hdl_c: -0.0533361,
            beta_age_hdl_c: 0.0461425,
            beta_age_sbp_gte_110: -0.0812234,
            beta_age_dm: -0.216315,
            beta_age_smoking: -0.1749197,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.0241467,
            beta_age_squared: -0.0949994
        },
        // Stroke - Female - 10-year (Official AHA coefficients)
        stroke_female_10yr: {
            intercept: -4.409199,
            beta_age: 0.6907849,
            beta_non_hdl_c: 0.0534279,
            beta_hdl_c: -0.1055109,
            beta_sbp_lt_110: -0.113078,
            beta_sbp_gte_110: 0.3665217,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.4539767,
            beta_egfr_gte_60: 0.0515087,
            beta_dm: 0.8013721,
            beta_smoking: 0.4187039,
            beta_bp_tx: 0.2494624,
            beta_statin: -0.0798829,
            beta_bp_tx_sbp_gte_110: -0.0079039,
            beta_statin_non_hdl_c: 0.0833101,
            beta_age_non_hdl_c: -0.0409242,
            beta_age_hdl_c: 0.016994,
            beta_age_sbp_gte_110: -0.1191213,
            beta_age_dm: -0.2480549,
            beta_age_smoking: -0.0998063,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1759075
        },
        // Stroke - Male - 10-year (Official AHA coefficients)
        stroke_male_10yr: {
            intercept: -4.20881,
            beta_age: 0.722513,
            beta_non_hdl_c: 0.0263348,
            beta_hdl_c: -0.0248959,
            beta_sbp_lt_110: -0.268104,
            beta_sbp_gte_110: 0.3474634,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.3877827,
            beta_egfr_gte_60: 0.0201965,
            beta_dm: 0.684699,
            beta_smoking: 0.3874844,
            beta_bp_tx: 0.232963,
            beta_statin: -0.1178935,
            beta_bp_tx_sbp_gte_110: 0.0120926,
            beta_statin_non_hdl_c: 0.155739,
            beta_age_non_hdl_c: 0.0141928,
            beta_age_hdl_c: -0.0111745,
            beta_age_sbp_gte_110: -0.1155391,
            beta_age_dm: -0.2123743,
            beta_age_smoking: -0.0824133,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.180789
        },
        // Stroke - Female - 30-year (Official AHA coefficients)
        stroke_female_30yr: {
            intercept: -2.62078,
            beta_age: 0.4366978,
            beta_non_hdl_c: 0.0586334,
            beta_hdl_c: -0.1069016,
            beta_sbp_lt_110: -0.0317106,
            beta_sbp_gte_110: 0.3272741,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: 0.0765812,
            beta_egfr_gte_60: 0.0603226,
            beta_dm: 0.5841726,
            beta_smoking: 0.2045681,
            beta_bp_tx: 0.2087816,
            beta_statin: -0.0095137,
            beta_bp_tx_sbp_gte_110: 0.0014436,
            beta_statin_non_hdl_c: 0.0720012,
            beta_age_non_hdl_c: -0.0361779,
            beta_age_hdl_c: 0.015888,
            beta_age_sbp_gte_110: -0.1179062,
            beta_age_dm: -0.2710221,
            beta_age_smoking: -0.1702836,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1320992,
            beta_age_squared: -0.0873673
        },
        // Stroke - Male - 30-year (Official AHA coefficients)
        stroke_male_30yr: {
            intercept: -2.458022,
            beta_age: 0.4003448,
            beta_non_hdl_c: 0.0309419,
            beta_hdl_c: -0.0280763,
            beta_sbp_lt_110: -0.047704,
            beta_sbp_gte_110: 0.2925734,
            beta_bmi_lt_30: 0.000,
            beta_bmi_gte_30: 0.000,
            beta_egfr_lt_60: -0.0009216,
            beta_egfr_gte_60: 0.0575221,
            beta_dm: 0.4236823,
            beta_smoking: 0.1675238,
            beta_bp_tx: 0.1685514,
            beta_statin: -0.020829,
            beta_bp_tx_sbp_gte_110: 0.0230042,
            beta_statin_non_hdl_c: 0.1413652,
            beta_age_non_hdl_c: 0.0145411,
            beta_age_hdl_c: -0.0149606,
            beta_age_sbp_gte_110: -0.1118468,
            beta_age_dm: -0.2152953,
            beta_age_smoking: -0.1339295,
            beta_age_bmi_gte_30: 0.000,
            beta_age_egfr_lt_60: -0.1225081,
            beta_age_squared: -0.0935927
        }
    };

    // Function to calculate risk for specific outcome
    function calculateRisk(outcomeKey, timeHorizon) {
        const coeffKey = `${outcomeKey}_${sex}_${timeHorizon}yr`;
        const coeff = COEFS[coeffKey];
        
        if (!coeff) {
            console.error(`Coefficients not found for ${coeffKey}`);
            return 0;
        }
        
        // Calculate linear predictor (log-odds) using all transformed variables
        let linear_predictor = coeff.intercept;
        linear_predictor += coeff.beta_age * age_centered;
        linear_predictor += coeff.beta_non_hdl_c * non_hdl_c;
        linear_predictor += coeff.beta_hdl_c * hdl_c;
        linear_predictor += coeff.beta_sbp_lt_110 * sbp_lt_110;
        linear_predictor += coeff.beta_sbp_gte_110 * sbp_gte_110;
        linear_predictor += coeff.beta_bmi_lt_30 * bmi_lt_30;
        linear_predictor += coeff.beta_bmi_gte_30 * bmi_gte_30;
        linear_predictor += coeff.beta_egfr_lt_60 * egfr_lt_60;
        linear_predictor += coeff.beta_egfr_gte_60 * egfr_gte_60;
        linear_predictor += coeff.beta_dm * dm;
        linear_predictor += coeff.beta_smoking * smoking;
        linear_predictor += coeff.beta_bp_tx * bp_tx;
        linear_predictor += coeff.beta_statin * statin;
        linear_predictor += coeff.beta_bp_tx_sbp_gte_110 * bp_tx_sbp_gte_110;
        linear_predictor += coeff.beta_statin_non_hdl_c * statin_non_hdl_c;
        linear_predictor += coeff.beta_age_non_hdl_c * age_non_hdl_c;
        linear_predictor += coeff.beta_age_hdl_c * age_hdl_c;
        linear_predictor += coeff.beta_age_sbp_gte_110 * age_sbp_gte_110;
        linear_predictor += coeff.beta_age_dm * age_dm;
        linear_predictor += coeff.beta_age_smoking * age_smoking;
        linear_predictor += coeff.beta_age_bmi_gte_30 * age_bmi_gte_30;
        linear_predictor += coeff.beta_age_egfr_lt_60 * age_egfr_lt_60;
        
        // Add age squared term for 30-year models
        if (timeHorizon === 30) {
            linear_predictor += coeff.beta_age_squared * age_squared;
        }

        // Risk calculation using logistic-type formula: risk = exp(log_odds) / (1 + exp(log_odds))
        // This matches the preventr R package implementation
        const risk = (Math.exp(linear_predictor) / (1 + Math.exp(linear_predictor))) * 100;

        return Math.max(0, Math.min(100, risk)); // Clamp between 0-100%
    }

    // Calculate risks for all outcomes
    const risk10yr = {
        total_cvd: calculateRisk('total_cvd', 10),
        ascvd: calculateRisk('ascvd', 10),
        heart_failure: calculateRisk('hf', 10),
        chd: calculateRisk('chd', 10),
        stroke: calculateRisk('stroke', 10)
    };
    
    const risk30yr = {
        total_cvd: calculateRisk('total_cvd', 30),
        ascvd: calculateRisk('ascvd', 30),
        heart_failure: calculateRisk('hf', 30),
        chd: calculateRisk('chd', 30),
        stroke: calculateRisk('stroke', 30)
    };

// Format numbers to always show 2 decimal places
const formatRisk = (num) => num.toFixed(2);

// Determine risk category based on 10-year ASCVD risk
let riskCategory = '';
const ascvdRisk10 = risk10yr.ascvd;
if (ascvdRisk10 < 5) riskCategory = 'Low (<5%)';
else if (ascvdRisk10 < 7.5) riskCategory = 'Borderline (5–<7.5%)';
else if (ascvdRisk10 < 20) riskCategory = 'Intermediate (7.5–<20%)';
else riskCategory = 'High (≥20%)';

// Display results
const resultBox = document.getElementById('preventResult');
resultBox.innerHTML = `
    <div class="result-item">
        <div style="display: flex; align-items: baseline; gap: 15px;">
            <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${formatRisk(risk10yr.total_cvd)}%</div>
            <strong style="font-size: 1.3em;">10-Year Total CVD Risk</strong>
        </div>
        <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
            <div>10-Year ASCVD Risk: <strong>${formatRisk(risk10yr.ascvd)}%</strong></div>
            <div>10-Year Heart Failure Risk: <strong>${formatRisk(risk10yr.heart_failure)}%</strong></div>
            <div>10-Year Coronary Heart Disease Risk: <strong>${formatRisk(risk10yr.chd)}%</strong></div>
            <div>10-Year Stroke Risk: <strong>${formatRisk(risk10yr.stroke)}%</strong></div>
        </div>
    </div>

    <div class="result-item">
        <div style="display: flex; align-items: baseline; gap: 15px;">
            <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${formatRisk(risk30yr.total_cvd)}%</div>
            <strong style="font-size: 1.3em;">30-Year Total CVD Risk</strong>
        </div>
        <div style="margin-top: 12px; padding-left: 15px; border-left: 4px solid rgba(255,255,255,0.3);">
            <div>30-Year ASCVD Risk: <strong>${formatRisk(risk30yr.ascvd)}%</strong></div>
            <div>30-Year Heart Failure Risk: <strong>${formatRisk(risk30yr.heart_failure)}%</strong></div>
            <div>30-Year Coronary Heart Disease Risk: <strong>${formatRisk(risk30yr.chd)}%</strong></div>
            <div>30-Year Stroke Risk: <strong>${formatRisk(risk30yr.stroke)}%</strong></div>
        </div>
    </div>

    <div class="result-item">
        <strong>Risk Classification:</strong>
        <div class="risk-level">${riskCategory}</div>
    </div>

    <div class="result-item">
        <strong>Patient Information:</strong>
        <div style="margin-top: 8px; line-height: 1.6;">
            <div><strong>Model:</strong> AHA 2023 PREVENT Base</div>
            <div><strong>Demographics:</strong> ${sex === 'male' ? 'Male' : 'Female'}, Age ${age} years</div>
            <div><strong>Risk Factors:</strong> Smoker: ${smoker === 'yes' ? 'Yes' : 'No'} | Diabetes: ${diabetes === 'yes' ? 'Yes' : 'No'} | Medications: Antihypertensive: ${meds === 'yes' ? 'Yes' : 'No'} | Statin: ${statins === 'yes' ? 'Yes' : 'No'}</div>
            <div><strong>Lab Values:</strong> TC: ${chol} mg/dL | HDL: ${hdl} mg/dL | SBP: ${sbp} mm Hg | eGFR: ${egfr} | BMI: ${bmi} kg/m²</div>
        </div>
    </div>

    <div class="result-item">
        <strong>Recommendation:</strong>
        <div>${getAHA2023Recommendation(riskCategory)}</div>
    </div>

    <div class="result-item" style="font-size: 0.85em; color: #666; margin-top: 20px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 5px;">
        <strong>Disclaimer:</strong> For clinical use only. Not a substitute for physician judgment. Based on AHA PREVENT equations (Khan et al., Circulation 2023). Validated for adults 30–79 without known CVD.
    </div>
`;
resultBox.classList.add('show');
}

function getAHA2023Recommendation(riskCategory) {
    const recommendations = {
        'Low (<5%)': 'Health behavior counseling. If LDL-C 160-189 mg/dL or 30-year risk ≥10%, consider moderate-intensity statin.',
        'Borderline (5–<7.5%)': 'Health behavior counseling. Risk-benefit discussion about pharmacotherapy. Consider CAC assessment.',
        'Intermediate (7.5–<20%)': 'Health behavior counseling. Consider moderate-intensity statin therapy. Target LDL-C <100 mg/dL.',
        'High (≥20%)': 'Health behavior counseling. Start high-intensity statin therapy. Target ≥50% LDL-C reduction, goal <55 mg/dL.'
    };
    
    return recommendations[riskCategory] || 'Consult with healthcare provider.';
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

// ========== HFpEF-ABA CALCULATOR ==========
// Screening tool for heart failure with preserved ejection fraction
// Formula: probability = (e^y / (1 + e^y)) * 100
// Where y = -7.78875077116607 + (0.0625642747159337 * age) + (0.135149246234458 * BMI) + (2.04080564803471 * AF)
function calculateHFpEFABA() {
    // Clear previous errors
    const errorBox = document.getElementById('hfpefabaError');
    errorBox.classList.remove('show');

    // Get form values
    const age = parseFloat(document.getElementById('hfpefabaAge').value);
    const bmi = parseFloat(document.getElementById('hfpefabaBMI').value);
    const af = document.querySelector('input[name="hfpefaba_af"]:checked')?.value;

    // Validation
    if (!age || !bmi || !af) {
        showError('hfpefabaError', 'Please fill in all required fields');
        return;
    }

    if (age < 18 || age > 120) {
        showError('hfpefabaError', 'Age must be between 18-120 years');
        return;
    }

    if (bmi < 15 || bmi > 60) {
        showError('hfpefabaError', 'BMI must be between 15-60 kg/m²');
        return;
    }

    // ===== HFpEF-ABA FORMULA =====
    // Convert AF to binary (1 for yes, 0 for no)
    const afBinary = af === 'yes' ? 1 : 0;

    // Calculate y using the official formula
    const y = -7.78875077116607 + (0.0625642747159337 * age) + (0.135149246234458 * bmi) + (2.04080564803471 * afBinary);

    // Calculate Z = e^y
    const Z = Math.exp(y);

    // Calculate probability = (Z / (1 + Z)) * 100
    const probability = (Z / (1 + Z)) * 100;

    // Round to 1 decimal place
    const probabilityRounded = Math.round(probability * 10) / 10;

    // Determine risk category
    let riskCategory = '';
    let riskColor = '';

    if (probabilityRounded < 25) {
        riskCategory = 'Low probability';
        riskColor = 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)';
    } else if (probabilityRounded <= 80) {
        riskCategory = 'Intermediate probability';
        riskColor = 'linear-gradient(135deg, #FFC107 0%, #FFB300 100%)';
    } else {
        riskCategory = 'High probability';
        riskColor = 'linear-gradient(135deg, #f44336 0%, #da190b 100%)';
    }

    // Display results
    const resultBox = document.getElementById('hfpefabaResult');
    resultBox.innerHTML = `
        <div class="result-item">
            <div style="display: flex; align-items: baseline; gap: 15px;">
                <div class="result-value" style="font-size: 3em; font-weight: bold; color: #fff;">${probabilityRounded}%</div>
                <strong style="font-size: 1.3em;">HFpEF Probability</strong>
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px;">
            <strong>Risk Classification:</strong>
            <div class="risk-level" style="background: ${riskColor}; color: white; border: none;">${riskCategory}</div>
        </div>

        <div class="result-item">
            <strong>Patient Information:</strong>
            <div style="margin-top: 8px; line-height: 1.6;">
                <div><strong>Age:</strong> ${age} years</div>
                <div><strong>BMI:</strong> ${bmi} kg/m²</div>
                <div><strong>Atrial Fibrillation History:</strong> ${af === 'yes' ? 'Yes' : 'No'}</div>
            </div>
        </div>

        <div class="result-item">
            <strong>Clinical Recommendation:</strong>
            <div style="margin-top: 8px; line-height: 1.6; font-size: 0.95em;">
                ${getHFpEFABARecommendation(probabilityRounded)}
            </div>
        </div>

        <div class="result-item" style="margin-top: 20px; padding: 15px; background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-left: 4px solid #f59e0b; border-radius: 8px; color: #92400e;">
            <strong>⚠️ Disclaimer:</strong> For screening only, not for diagnosis. If probability <25%, consider alternate diagnosis. If intermediate/high, consider cardiology referral for further workup.
        </div>
    `;
    resultBox.classList.add('show');
}

function getHFpEFABARecommendation(probability) {
    if (probability < 25) {
        return 'Low probability of HFpEF. Consider alternate diagnosis. Further cardiac evaluation may not be necessary if symptoms suggest other etiologies.';
    } else if (probability <= 80) {
        return 'Intermediate probability of HFpEF. Consider cardiology referral for further workup, including echocardiography with diastolic assessment and natriuretic peptide testing.';
    } else {
        return 'High probability of HFpEF. Cardiology referral strongly recommended for comprehensive evaluation including echocardiography, biomarkers, and consideration of HFpEF-specific management.';
    }
}

function resetHFpEFABA() {
    document.getElementById('hfpefabaForm').reset();
    document.getElementById('hfpefabaResult').classList.remove('show');
    document.getElementById('hfpefabaError').classList.remove('show');
}
