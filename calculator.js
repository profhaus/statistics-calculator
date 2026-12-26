// NORMAL DISTRIBUTION FUNCTIONS
// Global variable to store calculation results
let lastCalculationResults = null;

// DOM element references - will be initialized when DOM is ready
let sampleMeanInput, sampleSizeInput, popStdDevInput, popStdDevGroup, sampleStdDevInput;
let nullMeanInput, alphaInput, calculateBtn, clearBtn, errorMessage, resultsDiv;
let tailDirectionGroup, degreesOfFreedomItem, degreesOfFreedomDisplay;
let testSelector, testSubtitle, testInfo, testTypeRadios;
let zStatisticDisplay, zInterpretationDisplay, standardErrorDisplay;
let criticalZDisplay, pValueDisplay, pValueInterpretationDisplay;
let conclusionDisplay, conclusionItem, checkDecisionBtn, decisionFeedback;
let sampleStdDevGroup, testStatisticLabel, criticalValueLabel;

// T-DISTRIBUTION FUNCTIONS
function gamma(x) {
    const g = 7;
    const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    
    if (x < 0.5) {
        return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
    }
    
    x -= 1;
    let base = x + g + 0.5;
    let sum = p[0];
    for (let i = 1; i < p.length; i++) {
        sum += p[i] / (x + i);
    }
    
    return Math.sqrt(2 * Math.PI) * Math.pow(base, x + 0.5) * Math.exp(-base) * sum;
}

function tCDF(t, df) {
    if (t === 0) return 0.5;
    if (df <= 0) return NaN;
    if (df > 1000) return normalCDF(t);

    const absT = Math.min(Math.abs(t), 20);
    const halfWidth = 200;
    const step = absT / halfWidth;
    const normalization = gamma((df + 1) / 2) / (Math.sqrt(df * Math.PI) * gamma(df / 2));

    let integral = 0;
    if (step > 0) {
        integral = normalization;
        for (let i = 1; i <= halfWidth - 1; i++) {
            const x = i * step;
            const weight = i % 2 === 0 ? 2 : 4;
            const base = 1 + (x * x) / df;
            integral += weight * normalization * Math.pow(base, -(df + 1) / 2);
        }
        const endBase = 1 + (absT * absT) / df;
        integral += normalization * Math.pow(endBase, -(df + 1) / 2);
        integral *= step / 3;
    }

    const probability = Math.max(0, Math.min(1, 0.5 + (t > 0 ? integral : -integral)));
    return probability;
}

function incompleteBetaBisection(x, a, b) {
    // Compute the regularized incomplete beta function using bisection
    // This is slower but very reliable
    
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    
    // For small x, use direct computation
    // For large x, use the complement
    if (x < 0.5) {
        return incompleteBetaDirect(x, a, b);
    } else {
        return 1 - incompleteBetaDirect(1 - x, b, a);
    }
}

function incompleteBetaDirect(x, a, b) {
    // Direct computation of incomplete beta for x < 0.5
    // Using continued fractions (Lentz algorithm)
    
    if (x === 0) return 0;
    
    const logBetaTerm = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
    const logXTerm = a * Math.log(x) + b * Math.log(1 - x);
    
    const front = Math.exp(logXTerm - logBetaTerm);
    
    // Use Lentz's algorithm for the continued fraction
    const cf = continuedFractionBeta(a, b, x);
    
    return (front / a) * cf;
}

function regularizedIncompleteBeta(a, b, x) {
    // Compute the regularized incomplete beta function I_x(a, b)
    // This is the CDF of the beta distribution
    // I_x(a, b) = B_x(a, b) / B(a, b) where B_x is incomplete beta, B is complete beta
    
    if (x < 0 || x > 1) return x < 0 ? 0 : 1;
    if (x === 0) return 0;
    if (x === 1) return 1;
    
    // Handle symmetry: I_x(a,b) = 1 - I_(1-x)(b,a)
    if (x > (a + 1) / (a + b + 2)) {
        return 1 - regularizedIncompleteBeta(b, a, 1 - x);
    }
    
    // Compute using continued fractions (Lentz method)
    // The incomplete beta function in the first representation
    // I_x(a,b) = (x^a * (1-x)^b) / (a * B(a,b)) * (continued fraction)
    
    const logBetaNorm = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
    const logTerm = a * Math.log(x) + b * Math.log(1 - x) - logBetaNorm;
    const exp_term = Math.exp(logTerm);
    
    const cf = continuedFractionBeta(a, b, x);
    
    // The regularized incomplete beta is: 
    // I_x(a,b) = (x^a * (1-x)^b) / (a * B(a,b)) * CF
    return (exp_term / a) * cf;
}

function logBeta(a, b) {
    // log(B(a,b)) = log(gamma(a)) + log(gamma(b)) - log(gamma(a+b))
    return lnGamma(a) + lnGamma(b) - lnGamma(a + b);
}

function continuedFractionBeta(a, b, x) {
    // Modified Lentz method for evaluating continued fractions
    // Computes the continued fraction for the incomplete beta function
    
    const maxIterations = 500;
    const epsilon = 1e-14;
    
    let am = 1;
    let bm = 1;
    let az = 1;
    let qab = a + b;
    let qap = a + 1;
    let qam = a - 1;
    let bz = 1 - qab * x / qap;
    
    let aold = 0;
    
    for (let m = 1; m <= maxIterations; m++) {
        const em = m;
        const tem = 2 * em;
        let d = em * (b - em) * x / ((qam + tem) * (a + tem));
        
        am = 1 + d * am;
        bm = 1 + d / bm;
        d = -(a + em) * (qab + em) * x / ((qap + tem) * (a + tem));
        
        az = 1 + d * az;
        bz = 1 + d / bz;
        
        const anew = az / bz;
        
        if (Math.abs(anew - aold) < epsilon * Math.abs(anew)) {
            return anew;
        }
        
        aold = anew;
    }
    
    return az / bz;
}

function inverseTCDF(p, df) {
    // Find t such that P(T ≤ t) = p, where T ~ t-distribution with df degrees of freedom
    // Use bisection method which is robust and guaranteed to converge
    
    if (p < 0 || p > 1) {
        throw new Error("Probability must be between 0 and 1");
    }
    
    if (p === 0.5) return 0;
    if (p < 0.5) return -inverseTCDF(1 - p, df);  // Use symmetry
    
    // For p > 0.5, find positive t
    // Start with reasonable bounds
    let lower = 0;
    let upper = 10;
    
    // Expand upper bound if necessary
    while (tCDF(upper, df) < p) {
        upper *= 2;
    }
    
    // Bisection search
    const tolerance = 1e-12;
    for (let i = 0; i < 100; i++) {
        const mid = (lower + upper) / 2;
        const cdfMid = tCDF(mid, df);
        const error = cdfMid - p;
        
        if (Math.abs(error) < tolerance) {
            return mid;
        }
        
        if (error < 0) {
            lower = mid;
        } else {
            upper = mid;
        }
    }
    
    return (lower + upper) / 2;
}

function tPDF(t, df) {
    const numerator = gamma((df + 1) / 2);
    const denominator = Math.sqrt(df * Math.PI) * gamma(df / 2);
    const base = 1 + (t * t) / df;
    
    return (numerator / denominator) * Math.pow(base, -(df + 1) / 2);
}

function getTestType() {
    return document.querySelector("input[name=\"testType\"]:checked").value;
}

function getTailDirection() {
    return document.querySelector("input[name=\"tailDirection\"]:checked").value;
}

function updateTailDirectionVisibility() {
    if (getTestType() === "one-tailed") {
        tailDirectionGroup.style.display = "block";
    } else {
        tailDirectionGroup.style.display = "none";
    }
}

function updateTestSelection() {
    const testMethod = testSelector.value;

    if (testMethod === 'home') {
        window.location.href = "index.html";
        return;
    }
    if (testMethod === 'two-sample-t') {
        window.location.href = "two-sample-t.html";
        return;
    }
    if (testMethod === 'proportion-z') {
        window.location.href = "proportion-z.html";
        return;
    }
    if (testMethod === 'regression') {
        window.location.href = "regression.html";
        return;
    }
    
    if (testMethod === 'z-test') {
        popStdDevGroup.style.display = "";
        sampleStdDevGroup.style.display = "none";
        testSubtitle.textContent = "One-Sample Z-Test for Population Mean";
        testInfo.innerHTML = '<strong>What is this?</strong> This calculator performs a <strong>hypothesis test</strong> to determine if a sample mean is significantly different from a hypothesized population mean. Use this when you know the population standard deviation.';
    } else {
        popStdDevGroup.style.display = "none";
        sampleStdDevGroup.style.display = "";
        testSubtitle.textContent = "One-Sample T-Test for Population Mean";
        testInfo.innerHTML = '<strong>What is this?</strong> This calculator performs a <strong>hypothesis test</strong> to determine if a sample mean is significantly different from a hypothesized population mean. Use this when you don\'t know the population standard deviation and must estimate it from your sample.';
    }
}

function getUserDecision() {
    const selectedBtn = document.querySelector(".decision-btn.selected");
    return selectedBtn ? selectedBtn.getAttribute("data-decision") : null;
}

function checkDecision(zStatistic, criticalZ, testType, tailDirection, pValue, alpha, sampleMean, nullMean, rejectNull) {
    const userDecision = getUserDecision();
    
    let correctDecision = "fail";
    if (testType === "two-tailed") {
        if (Math.abs(zStatistic) > criticalZ) {
            correctDecision = "reject";
        }
    } else {
        if (tailDirection === "left") {
            if (zStatistic < criticalZ) {
                correctDecision = "reject";
            }
        } else {
            if (zStatistic > criticalZ) {
                correctDecision = "reject";
            }
        }
    }
    
    const isCorrect = userDecision === correctDecision;
    let feedbackHTML = "";
    
    if (isCorrect) {
        feedbackHTML += "<div style=\"background-color: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; border-radius: 4px;\">";
        feedbackHTML += "<strong style=\"color: #2e7d32;\">Correct!</strong><br><br>";
    } else {
        feedbackHTML += "<div style=\"background-color: #ffebee; border-left: 4px solid #f44336; padding: 15px; border-radius: 4px;\">";
        feedbackHTML += "<strong style=\"color: #c62828;\">Incorrect</strong><br><br>";
        feedbackHTML += "<strong>The correct answer is:</strong> " + (correctDecision === "reject" ? "Reject the Null Hypothesis" : "Fail to Reject the Null Hypothesis") + "<br><br>";
    }
    
    feedbackHTML += "<strong>Explanation using the Z-statistic:</strong><br>";
    
    if (testType === "two-tailed") {
        feedbackHTML += "Your Z-statistic is " + zStatistic.toFixed(4) + ". The critical value is +" + criticalZ.toFixed(4) + ". ";
        if (Math.abs(zStatistic) > criticalZ) {
            feedbackHTML += "Since " + Math.abs(zStatistic).toFixed(4) + " is greater than " + criticalZ.toFixed(4) + ", your Z-statistic falls in the rejection region, so we reject the null hypothesis.";
        } else {
            feedbackHTML += "Since " + Math.abs(zStatistic).toFixed(4) + " is not greater than " + criticalZ.toFixed(4) + ", your Z-statistic does not fall in the rejection region, so we fail to reject the null hypothesis.";
        }
    } else {
        feedbackHTML += "Your Z-statistic is " + zStatistic.toFixed(4) + ". The critical value is " + criticalZ.toFixed(4) + ". ";
        if (tailDirection === "left") {
            if (zStatistic < criticalZ) {
                feedbackHTML += "Since " + zStatistic.toFixed(4) + " is less than " + criticalZ.toFixed(4) + ", your Z-statistic falls in the left rejection region, so we reject the null hypothesis.";
            } else {
                feedbackHTML += "Since " + zStatistic.toFixed(4) + " is not less than " + criticalZ.toFixed(4) + ", your Z-statistic does not fall in the left rejection region, so we fail to reject the null hypothesis.";
            }
        } else {
            if (zStatistic > criticalZ) {
                feedbackHTML += "Since " + zStatistic.toFixed(4) + " is greater than " + criticalZ.toFixed(4) + ", your Z-statistic falls in the right rejection region, so we reject the null hypothesis.";
            } else {
                feedbackHTML += "Since " + zStatistic.toFixed(4) + " is not greater than " + criticalZ.toFixed(4) + ", your Z-statistic does not fall in the right rejection region, so we fail to reject the null hypothesis.";
            }
        }
    }
    
    feedbackHTML += "<br><br><strong>Explanation using the P-value:</strong><br>";
    feedbackHTML += "Your P-value is " + pValue.toFixed(6) + ". Your significance level is " + alpha + ". ";
    if (pValue < alpha) {
        feedbackHTML += "Since " + pValue.toFixed(6) + " is less than " + alpha + ", the P-value is less than alpha, so we reject the null hypothesis.";
    } else {
        feedbackHTML += "Since " + pValue.toFixed(6) + " is not less than " + alpha + ", the P-value is not less than alpha, so we fail to reject the null hypothesis.";
    }
    
    feedbackHTML += "<br><br><strong>Conclusion:</strong><br>";
    if (rejectNull) {
        feedbackHTML += "<div style=\"background-color: #ffebee; border-left: 4px solid #f44336; padding: 12px; border-radius: 4px; margin-top: 10px;\">At the " + (alpha * 100).toFixed(0) + "% significance level, we have sufficient evidence to conclude that the sample mean (" + sampleMean + ") is significantly different from the hypothesized mean (" + nullMean + ").</div>";
    } else {
        feedbackHTML += "<div style=\"background-color: #e8f5e9; border-left: 4px solid #4caf50; padding: 12px; border-radius: 4px; margin-top: 10px;\">At the " + (alpha * 100).toFixed(0) + "% significance level, we do not have sufficient evidence to conclude that the sample mean (" + sampleMean + ") is significantly different from the hypothesized mean (" + nullMean + "). The observed difference could reasonably be due to random sampling variation.</div>";
    }
    
    feedbackHTML += "</div>";
    return feedbackHTML;
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add("show");
    resultsDiv.classList.remove("show");
}

function clearError() {
    errorMessage.classList.remove("show");
    errorMessage.textContent = "";
}

function validateInputs() {
    const sampleMean = parseFloat(sampleMeanInput.value);
    const sampleSize = parseFloat(sampleSizeInput.value);
    const popStdDev = parseFloat(popStdDevInput.value);
    const nullMean = parseFloat(nullMeanInput.value);
    const alpha = parseFloat(alphaInput.value);

    if (isNaN(sampleMean)) {
        showError("Please enter a valid Sample Mean");
        return null;
    }
    if (isNaN(sampleSize) || sampleSize <= 0 || !Number.isInteger(sampleSize)) {
        showError("Please enter a valid Sample Size (must be a positive whole number)");
        return null;
    }
    if (isNaN(popStdDev) || popStdDev <= 0) {
        showError("Please enter a valid Population Standard Deviation (must be a positive number)");
        return null;
    }
    if (isNaN(nullMean)) {
        showError("Please enter a valid Null Hypothesis Mean");
        return null;
    }
    if (isNaN(alpha) || alpha <= 0 || alpha >= 1) {
        showError("Please enter a valid Alpha value (must be between 0 and 1, e.g., 0.05)");
        return null;
    }

    return { sampleMean, sampleSize, popStdDev, nullMean, alpha };
}

function calculate() {
    clearError();

    const testMethod = testSelector.value;
    
    if (testMethod === 'z-test') {
        calculateZTest();
    } else {
        calculateTTest();
    }
}

function calculateZTest() {
    const inputs = validateInputs();
    if (!inputs) return;

    const { sampleMean, sampleSize, popStdDev, nullMean, alpha } = inputs;
    const testType = getTestType();

    const standardError = popStdDev / Math.sqrt(sampleSize);
    const zStatistic = (sampleMean - nullMean) / standardError;

    let criticalZ;
    if (testType === "two-tailed") {
        criticalZ = inverseNormalCDF(1 - alpha / 2);
    } else {
        const tailDirection = getTailDirection();
        const criticalZabs = inverseNormalCDF(1 - alpha);
        criticalZ = tailDirection === "left" ? -criticalZabs : criticalZabs;
    }

    let pValue;
    if (testType === "two-tailed") {
        pValue = 2 * (1 - normalCDF(Math.abs(zStatistic)));
    } else {
        if (zStatistic > 0) {
            pValue = 1 - normalCDF(zStatistic);
        } else {
            pValue = normalCDF(zStatistic);
        }
    }

    let rejectNull = false;
    if (testType === "two-tailed") {
        rejectNull = Math.abs(zStatistic) > criticalZ;
    } else {
        const tailDirection = getTailDirection();
        if (tailDirection === "left") {
            rejectNull = zStatistic < criticalZ;
        } else {
            rejectNull = zStatistic > criticalZ;
        }
    }

    const zInterpretation = "Your calculated Z-value is " + zStatistic.toFixed(4) + ". This tells us how many standard errors your sample mean is away from the hypothesized mean. " + (zStatistic > 0 ? "Your sample mean is higher" : "Your sample mean is lower") + " than the hypothesized value.";

    let pValueInterpretation = "The P-value is " + pValue.toFixed(6) + ". This is the probability of getting a result this extreme (or more extreme) if the null hypothesis is true. ";
    if (pValue < 0.001) {
        pValueInterpretation += "This is extremely unlikely.";
    } else if (pValue < alpha) {
        pValueInterpretation += "This is less than your significance level (alpha = " + alpha + "), suggesting strong evidence against the null hypothesis.";
    } else {
        pValueInterpretation += "This is greater than your significance level (alpha = " + alpha + "), so we don't have strong evidence against the null hypothesis.";
    }

    lastCalculationResults = {
        zStatistic: zStatistic,
        criticalZ: criticalZ,
        testType: testType,
        tailDirection: testType === "one-tailed" ? getTailDirection() : null,
        pValue: pValue,
        alpha: alpha,
        sampleMean: sampleMean,
        nullMean: nullMean,
        rejectNull: rejectNull,
        testMethod: 'z'
    };
    
    degreesOfFreedomItem.style.display = "none";
    standardErrorDisplay.textContent = standardError.toFixed(4);
    zStatisticDisplay.textContent = zStatistic.toFixed(4);
    zInterpretationDisplay.textContent = zInterpretation;
    criticalZDisplay.textContent = testType === "two-tailed" ? "±" + Math.abs(criticalZ).toFixed(4) : criticalZ.toFixed(4);
    pValueDisplay.textContent = pValue.toFixed(6);
    pValueInterpretationDisplay.textContent = pValueInterpretation;
    testStatisticLabel.textContent = "Test Statistic (Z-value)";
    criticalValueLabel.textContent = "Critical Z-Value(s)";
    
    conclusionDisplay.innerHTML = "";
    conclusionDisplay.style.display = "none";
    conclusionItem.style.display = "none";

    const tailDir = testType === "one-tailed" ? getTailDirection() : null;
    drawDistributionChart(zStatistic, criticalZ, testType, tailDir, nullMean, standardError, sampleMean, 'z', null, alpha);

    resultsDiv.classList.add("show");
}

function validateTTestInputs() {
    const sampleSize = parseFloat(sampleSizeInput.value);
    const sampleStdDev = parseFloat(sampleStdDevInput.value);
    const sampleMean = parseFloat(sampleMeanInput.value);
    const nullMean = parseFloat(nullMeanInput.value);
    const alpha = parseFloat(alphaInput.value);

    if (isNaN(sampleSize) || sampleSize < 2 || !Number.isInteger(sampleSize)) {
        showError("Please enter a valid Sample Size (must be a whole number of at least 2)");
        return null;
    }
    if (isNaN(sampleStdDev) || sampleStdDev <= 0) {
        showError("Please enter a valid Sample Standard Deviation (must be positive)");
        return null;
    }
    if (isNaN(sampleMean)) {
        showError("Please enter a valid Sample Mean");
        return null;
    }
    if (isNaN(nullMean)) {
        showError("Please enter a valid Null Hypothesis Mean");
        return null;
    }
    if (isNaN(alpha) || alpha <= 0 || alpha >= 1) {
        showError("Please enter a valid Alpha value (must be between 0 and 1, e.g., 0.05)");
        return null;
    }

    return { sampleMean, sampleSize, sampleStdDev, nullMean, alpha };
}

function calculateTTest() {
    const inputs = validateTTestInputs();
    if (!inputs) return;

    const { sampleMean, sampleSize, sampleStdDev, nullMean, alpha } = inputs;
    const testType = getTestType();
    const df = sampleSize - 1;

    const standardError = sampleStdDev / Math.sqrt(sampleSize);
    const tStatistic = (sampleMean - nullMean) / standardError;

    let criticalT;
    if (testType === "two-tailed") {
        criticalT = inverseTCDF(1 - alpha / 2, df);
    } else {
        const tailDirection = getTailDirection();
        const criticalTabs = inverseTCDF(1 - alpha, df);
        criticalT = tailDirection === "left" ? -criticalTabs : criticalTabs;
    }

    let pValue;
    if (testType === "two-tailed") {
        pValue = 2 * (1 - tCDF(Math.abs(tStatistic), df));
    } else {
        if (tStatistic > 0) {
            pValue = 1 - tCDF(tStatistic, df);
        } else {
            pValue = tCDF(tStatistic, df);
        }
    }

    let rejectNull = false;
    if (testType === "two-tailed") {
        rejectNull = Math.abs(tStatistic) > criticalT;
    } else {
        const tailDirection = getTailDirection();
        if (tailDirection === "left") {
            rejectNull = tStatistic < criticalT;
        } else {
            rejectNull = tStatistic > criticalT;
        }
    }

    const tInterpretation = "Your calculated T-value is " + tStatistic.toFixed(4) + " with " + df + " degrees of freedom. This tells us how many standard errors your sample mean is away from the hypothesized mean, adjusted for the fact that you estimated the standard deviation from your sample. " + (tStatistic > 0 ? "Your sample mean is higher" : "Your sample mean is lower") + " than the hypothesized value.";

    let pValueInterpretation = "The P-value is " + pValue.toFixed(6) + ". This is the probability of getting a result this extreme (or more extreme) if the null hypothesis is true. ";
    if (pValue < 0.001) {
        pValueInterpretation += "This is extremely unlikely.";
    } else if (pValue < alpha) {
        pValueInterpretation += "This is less than your significance level (alpha = " + alpha + "), suggesting strong evidence against the null hypothesis.";
    } else {
        pValueInterpretation += "This is greater than your significance level (alpha = " + alpha + "), so we don't have strong evidence against the null hypothesis.";
    }

    lastCalculationResults = {
        zStatistic: tStatistic,
        criticalZ: criticalT,
        testType: testType,
        tailDirection: testType === "one-tailed" ? getTailDirection() : null,
        pValue: pValue,
        alpha: alpha,
        sampleMean: sampleMean,
        nullMean: nullMean,
        rejectNull: rejectNull,
        testMethod: 't',
        df: df
    };
    
    degreesOfFreedomItem.style.display = "block";
    degreesOfFreedomDisplay.textContent = df;
    standardErrorDisplay.textContent = standardError.toFixed(4);
    zStatisticDisplay.textContent = tStatistic.toFixed(4);
    zInterpretationDisplay.textContent = tInterpretation;
    criticalZDisplay.textContent = testType === "two-tailed" ? "±" + Math.abs(criticalT).toFixed(4) : criticalT.toFixed(4);
    pValueDisplay.textContent = pValue.toFixed(6);
    pValueInterpretationDisplay.textContent = pValueInterpretation;
    testStatisticLabel.textContent = "Test Statistic (T-value)";
    criticalValueLabel.textContent = "Critical T-Value(s)";
    
    conclusionDisplay.innerHTML = "";
    conclusionDisplay.style.display = "none";
    conclusionItem.style.display = "none";

    const tailDir = testType === "one-tailed" ? getTailDirection() : null;
    drawDistributionChart(tStatistic, criticalT, testType, tailDir, nullMean, standardError, sampleMean, 't', df, alpha, { tDensity: tPDF });

    resultsDiv.classList.add("show");
}

function clear() {
    sampleMeanInput.value = "";
    sampleSizeInput.value = "";
    popStdDevInput.value = "";
    sampleStdDevInput.value = "";
    nullMeanInput.value = "";
    alphaInput.value = "";
    document.getElementById("twoTailed").checked = true;
    clearError();
    resetResults();
}

function resetResults() {
    resultsDiv.classList.remove("show");
    decisionFeedback.style.display = "none";
    decisionFeedback.innerHTML = "";
    lastCalculationResults = null;
    
    document.querySelectorAll(".decision-btn").forEach(btn => {
        btn.classList.remove("selected");
    });
}

document.addEventListener("DOMContentLoaded", function() {
    // Initialize DOM element references
    sampleMeanInput = document.getElementById("sampleMean");
    sampleSizeInput = document.getElementById("sampleSize");
    popStdDevInput = document.getElementById("popStdDev");
    popStdDevGroup = document.getElementById("popStdDevGroup");
    sampleStdDevInput = document.getElementById("sampleStdDev");
    nullMeanInput = document.getElementById("nullMean");
    alphaInput = document.getElementById("alpha");
    calculateBtn = document.getElementById("calculateBtn");
    clearBtn = document.getElementById("clearBtn");
    errorMessage = document.getElementById("errorMessage");
    resultsDiv = document.getElementById("results");
    tailDirectionGroup = document.getElementById("tailDirectionGroup");
    degreesOfFreedomItem = document.getElementById("degreesOfFreedomItem");
    degreesOfFreedomDisplay = document.getElementById("degreesOfFreedom");
    testSelector = document.getElementById("testSelector");
    testSubtitle = document.getElementById("testSubtitle");
    testInfo = document.getElementById("testInfo");
    testTypeRadios = document.querySelectorAll("input[name=\"testType\"]");
    zStatisticDisplay = document.getElementById("zStatistic");
    zInterpretationDisplay = document.getElementById("zInterpretation");
    standardErrorDisplay = document.getElementById("standardError");
    criticalZDisplay = document.getElementById("criticalZ");
    pValueDisplay = document.getElementById("pValue");
    pValueInterpretationDisplay = document.getElementById("pValueInterpretation");
    conclusionDisplay = document.getElementById("conclusion");
    conclusionItem = document.getElementById("conclusionItem");
    checkDecisionBtn = document.getElementById("checkDecisionBtn");
    decisionFeedback = document.getElementById("decisionFeedback");
    sampleStdDevGroup = document.getElementById("sampleStdDevGroup");
    testStatisticLabel = document.getElementById("testStatisticLabel");
    criticalValueLabel = document.getElementById("criticalValueLabel");

    const requestedTest = new URLSearchParams(window.location.search).get("test");
    if (requestedTest === "z-test" || requestedTest === "t-test") {
        testSelector.value = requestedTest;
    }

    // Initialize the test mode display
    updateTestSelection();

    // Event Listeners
    calculateBtn.addEventListener("click", calculate);
    clearBtn.addEventListener("click", clear);

    testTypeRadios.forEach(radio => {
        radio.addEventListener("change", updateTailDirectionVisibility);
    });

    testSelector.addEventListener("change", () => {
        if (testSelector.value === 'z-test' || testSelector.value === 't-test') {
            resetResults();
            clearError();
        }
        updateTestSelection();
    });

    document.querySelectorAll(".decision-btn").forEach(btn => {
        btn.addEventListener("click", function() {
            document.querySelectorAll(".decision-btn").forEach(b => b.classList.remove("selected"));
            this.classList.add("selected");
        });
    });

    checkDecisionBtn.addEventListener("click", () => {
        if (lastCalculationResults) {
            const userDecision = getUserDecision();
            if (!userDecision) {
                alert("Please select a decision before checking your answer.");
                return;
            }
            
            const feedback = checkDecision(
                lastCalculationResults.zStatistic,
                lastCalculationResults.criticalZ,
                lastCalculationResults.testType,
                lastCalculationResults.tailDirection,
                lastCalculationResults.pValue,
                lastCalculationResults.alpha,
                lastCalculationResults.sampleMean,
                lastCalculationResults.nullMean,
                lastCalculationResults.rejectNull
            );
            decisionFeedback.innerHTML = feedback;
            decisionFeedback.style.display = "block";
            
            conclusionItem.style.display = "block";
        }
    });
});

