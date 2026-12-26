let lastResult = null;

function gamma(x) {
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
    x -= 1;
    const g = 7;
    const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let base = x + g + 0.5;
    let sum = p[0];
    for (let i = 1; i < p.length; i++) sum += p[i] / (x + i);
    return Math.sqrt(2 * Math.PI) * Math.pow(base, x + 0.5) * Math.exp(-base) * sum;
}

function tPDF(t, df) {
    return (gamma((df + 1) / 2) / (Math.sqrt(df * Math.PI) * gamma(df / 2))) * Math.pow(1 + t * t / df, -(df + 1) / 2);
}

function tCDF(t, df) {
    if (t === 0) return 0.5;
    if (df <= 0) return NaN;
    const absT = Math.abs(t);
    const intervals = 200;
    const step = absT / intervals;
    let integral = tPDF(0, df) + tPDF(absT, df);
    for (let i = 1; i < intervals; i++) {
        integral += (i % 2 === 0 ? 2 : 4) * tPDF(i * step, df);
    }
    integral *= step / 3;
    return t > 0 ? 0.5 + integral : 0.5 - integral;
}

function inverseTCDF(p, df) {
    if (p < 0.5) return -inverseTCDF(1 - p, df);
    let low = 0;
    let high = 10;
    while (tCDF(high, df) < p) high *= 2;
    for (let i = 0; i < 100; i++) {
        const mid = (low + high) / 2;
        if (tCDF(mid, df) < p) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

function drawDistributionChart(tStatistic, criticalValue, testType, df, alpha) {
    const chart = document.getElementById("distributionChart");
    chart.innerHTML = "";

    const width = 600;
    const height = 355;
    const margin = { top: 85, right: 20, bottom: 55, left: 50 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const minT = -4;
    const maxT = 4;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("style", "max-width:100%; height:auto; background:#fafafa; border:1px solid #ddd; border-radius:4px;");
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("transform", `translate(${margin.left},${margin.top})`);
    svg.appendChild(group);

    const xScale = value => ((value - minT) / (maxT - minT)) * plotWidth;
    const yScale = value => plotHeight - (value * plotHeight * 2.5);

    let path = "";
    for (let t = minT; t <= maxT; t += 0.05) {
        path += `${path ? " L " : "M "}${xScale(t)} ${yScale(tPDF(t, df))}`;
    }
    const curve = document.createElementNS("http://www.w3.org/2000/svg", "path");
    curve.setAttribute("d", path);
    curve.setAttribute("fill", "none");
    curve.setAttribute("stroke", "#1976d2");
    curve.setAttribute("stroke-width", "2");
    group.appendChild(curve);

    const rejectionLeft = criticalValue < 0 ? criticalValue : null;
    const rejectionRight = testType === "two-tailed" || criticalValue > 0 ? criticalValue : null;

    if (testType === "two-tailed") {
        const left = xScale(-Math.abs(criticalValue));
        const right = xScale(Math.abs(criticalValue));
        const leftRegion = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        leftRegion.setAttribute("x", xScale(minT));
        leftRegion.setAttribute("y", 0);
        leftRegion.setAttribute("width", left - xScale(minT));
        leftRegion.setAttribute("height", plotHeight);
        leftRegion.setAttribute("fill", "#ffcccc");
        leftRegion.setAttribute("opacity", "0.55");
        group.appendChild(leftRegion);
        const rightRegion = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rightRegion.setAttribute("x", right);
        rightRegion.setAttribute("y", 0);
        rightRegion.setAttribute("width", xScale(maxT) - right);
        rightRegion.setAttribute("height", plotHeight);
        rightRegion.setAttribute("fill", "#ffcccc");
        rightRegion.setAttribute("opacity", "0.55");
        group.appendChild(rightRegion);
    } else if (rejectionLeft !== null) {
        const region = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        region.setAttribute("x", xScale(minT));
        region.setAttribute("y", 0);
        region.setAttribute("width", xScale(rejectionLeft) - xScale(minT));
        region.setAttribute("height", plotHeight);
        region.setAttribute("fill", "#ffcccc");
        region.setAttribute("opacity", "0.55");
        group.appendChild(region);
    } else if (rejectionRight !== null) {
        const region = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        region.setAttribute("x", xScale(rejectionRight));
        region.setAttribute("y", 0);
        region.setAttribute("width", xScale(maxT) - xScale(rejectionRight));
        region.setAttribute("height", plotHeight);
        region.setAttribute("fill", "#ffcccc");
        region.setAttribute("opacity", "0.55");
        group.appendChild(region);
    }

    const drawValueLine = (value, color, dash, width) => {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", xScale(value));
        line.setAttribute("x2", xScale(value));
        line.setAttribute("y1", 0);
        line.setAttribute("y2", plotHeight);
        line.setAttribute("stroke", color);
        line.setAttribute("stroke-width", width);
        if (dash) line.setAttribute("stroke-dasharray", dash);
        group.appendChild(line);
    };

    if (testType === "two-tailed") {
        drawValueLine(-Math.abs(criticalValue), "#ff0000", "5,5", "2");
        drawValueLine(Math.abs(criticalValue), "#ff0000", "5,5", "2");
    } else {
        drawValueLine(criticalValue, "#ff0000", "5,5", "2");
    }
    drawValueLine(tStatistic, "#4caf50", null, "3");

    const axis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axis.setAttribute("x1", 0);
    axis.setAttribute("x2", plotWidth);
    axis.setAttribute("y1", plotHeight);
    axis.setAttribute("y2", plotHeight);
    axis.setAttribute("stroke", "#333");
    group.appendChild(axis);

    [-4, -2, 0, 2, 4].forEach(value => {
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", xScale(value));
        text.setAttribute("y", plotHeight + 20);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-size", "11");
        text.textContent = value;
        group.appendChild(text);
    });

    const axisLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    axisLabel.setAttribute("x", plotWidth / 2);
    axisLabel.setAttribute("y", plotHeight + 42);
    axisLabel.setAttribute("text-anchor", "middle");
    axisLabel.setAttribute("font-weight", "bold");
    axisLabel.setAttribute("font-size", "12");
    axisLabel.textContent = "T-Values";
    group.appendChild(axisLabel);

    const legendX = plotWidth - 190;
    const legendLine = (y, color, dashed) => {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", legendX);
        line.setAttribute("x2", legendX + 20);
        line.setAttribute("y1", y);
        line.setAttribute("y2", y);
        line.setAttribute("stroke", color);
        line.setAttribute("stroke-width", dashed ? "2" : "3");
        if (dashed) line.setAttribute("stroke-dasharray", "5,5");
        group.appendChild(line);
    };
    const legendText = (y, content) => {
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", legendX + 25);
        text.setAttribute("y", y);
        text.setAttribute("font-size", "12");
        text.setAttribute("fill", "#333");
        if (content.length > 25) {
            text.setAttribute("textLength", "155");
            text.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
        text.textContent = content;
        group.appendChild(text);
    };
    const tailAlpha = testType === "two-tailed" ? alpha / 2 : alpha;
    const alphaValue = tailAlpha === 0 ? `${alpha} / 2` : tailAlpha;
    legendLine(-65, "#ff0000", true);
    legendText(-61, "Critical Value");
    legendText(-46, testType === "two-tailed" ? `α/2 = ${alphaValue} (each tail)` : `α = ${alphaValue}`);
    legendLine(-28, "#4caf50", false);
    legendText(-24, "Your T-Statistic");

    chart.appendChild(svg);
}

function showError(message) {
    const error = document.getElementById("errorMessage");
    error.textContent = message;
    error.classList.add("show");
}

function clearError() {
    const error = document.getElementById("errorMessage");
    error.textContent = "";
    error.classList.remove("show");
}

function getRadio(name) {
    return document.querySelector(`input[name="${name}"]:checked`).value;
}

function updateTailUI() {
    const oneTailed = getRadio("testType") === "one-tailed";
    document.getElementById("higherSampleGroup").style.display = oneTailed ? "block" : "none";
}

function updateHigherSampleLabels() {
    const name1 = document.getElementById("sample1Name").value.trim() || "Sample 1";
    const name2 = document.getElementById("sample2Name").value.trim() || "Sample 2";
    document.getElementById("higherSample1Label").textContent = name1;
    document.getElementById("higherSample2Label").textContent = name2;
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("testSelector").addEventListener("change", event => {
        if (event.target.value === "home") window.location.href = "index.html";
        if (event.target.value === "z-test") window.location.href = "calculator.html";
        if (event.target.value === "proportion-z") window.location.href = "proportion-z.html";
        if (event.target.value === "t-test") window.location.href = "calculator.html";
        if (event.target.value === "regression") window.location.href = "regression.html";
    });

    document.querySelectorAll('input[name="testType"]').forEach(radio => radio.addEventListener("change", updateTailUI));
    document.getElementById("sample1Name").addEventListener("input", updateHigherSampleLabels);
    document.getElementById("sample2Name").addEventListener("input", updateHigherSampleLabels);
    updateHigherSampleLabels();
    updateTailUI();

    document.querySelectorAll(".decision-btn").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".decision-btn").forEach(item => item.classList.remove("selected"));
            button.classList.add("selected");
        });
    });

    document.getElementById("calculateBtn").addEventListener("click", calculate);
    document.getElementById("clearBtn").addEventListener("click", () => {
        ["n1", "mean1", "sd1", "n2", "mean2", "sd2", "alpha"].forEach(id => document.getElementById(id).value = "");
        document.getElementById("results").classList.remove("show");
        document.querySelectorAll(".decision-btn").forEach(button => button.classList.remove("selected"));
        document.getElementById("decisionFeedback").innerHTML = "";
        clearError();
        lastResult = null;
    });

    document.getElementById("checkDecisionBtn").addEventListener("click", () => {
        if (!lastResult) return;
        const selected = document.querySelector(".decision-btn.selected");
        if (!selected) {
            alert("Please select a decision before checking your answer.");
            return;
        }
        const correct = lastResult.reject ? "reject" : "fail";
        const isCorrect = selected.dataset.decision === correct;
        const feedback = document.getElementById("decisionFeedback");
        feedback.innerHTML = isCorrect
            ? `<div style="padding:12px;border-left:4px solid #4caf50;background:#e8f5e9;"><strong>Correct!</strong><br>${lastResult.explanation}</div>`
            : `<div style="padding:12px;border-left:4px solid #f44336;background:#ffebee;"><strong>Not quite.</strong><br>${lastResult.explanation}</div>`;
    });
});

function calculate() {
    clearError();
    const n1 = parseFloat(document.getElementById("n1").value);
    const mean1 = parseFloat(document.getElementById("mean1").value);
    const sd1 = parseFloat(document.getElementById("sd1").value);
    const n2 = parseFloat(document.getElementById("n2").value);
    const mean2 = parseFloat(document.getElementById("mean2").value);
    const sd2 = parseFloat(document.getElementById("sd2").value);
    const alpha = parseFloat(document.getElementById("alpha").value);

    if (!Number.isInteger(n1) || n1 < 2 || !Number.isInteger(n2) || n2 < 2) return showError("Sample sizes must be whole numbers of at least 2.");
    if ([mean1, mean2, sd1, sd2, alpha].some(value => isNaN(value))) return showError("Please enter valid numbers for both samples and alpha.");
    if (sd1 <= 0 || sd2 <= 0) return showError("Both sample standard deviations must be positive.");
    if (alpha <= 0 || alpha >= 1) return showError("Alpha must be between 0 and 1.");

    const term1 = sd1 * sd1 / n1;
    const term2 = sd2 * sd2 / n2;
    const standardError = Math.sqrt(term1 + term2);
    const tStatistic = (mean1 - mean2) / standardError;
    const df = Math.pow(term1 + term2, 2) / (term1 * term1 / (n1 - 1) + term2 * term2 / (n2 - 1));
    const testType = getRadio("testType");
    let direction = null;

    let criticalValue;
    let pValue;
    let reject;
    let alternative;

    if (testType === "two-tailed") {
        criticalValue = inverseTCDF(1 - alpha / 2, df);
        pValue = 2 * (1 - tCDF(Math.abs(tStatistic), df));
        reject = Math.abs(tStatistic) > criticalValue;
        alternative = "The alternative hypothesis allows a difference in either direction.";
    } else {
        const higher = getRadio("higherSample");
        direction = higher === "1" ? "right" : "left";
        criticalValue = direction === "left" ? -inverseTCDF(1 - alpha, df) : inverseTCDF(1 - alpha, df);
        if (direction === "left") {
            pValue = tCDF(tStatistic, df);
            reject = tStatistic < criticalValue;
        } else {
            pValue = 1 - tCDF(tStatistic, df);
            reject = tStatistic > criticalValue;
        }
    }

    document.getElementById("standardError").textContent = standardError.toFixed(4);
    document.getElementById("degreesOfFreedom").textContent = df.toFixed(4);
    document.getElementById("tStatistic").textContent = tStatistic.toFixed(4);
    document.getElementById("criticalValue").textContent = testType === "two-tailed" ? `±${criticalValue.toFixed(4)}` : criticalValue.toFixed(4);
    document.getElementById("pValue").textContent = pValue.toFixed(6);
    document.getElementById("tInterpretation").textContent =
        `The T-statistic is ${tStatistic.toFixed(4)}. This measures how many standard errors the observed difference is from the null value of zero.`;
    document.getElementById("pValueInterpretation").textContent =
        `The P-value is ${pValue.toFixed(6)}. ${pValue < alpha ? "It is less than" : "It is not less than"} the significance level (${alpha}), so the evidence ${reject ? "supports rejecting" : "does not support rejecting"} the null hypothesis.`;
    drawDistributionChart(tStatistic, criticalValue, testType, df, alpha);
    document.getElementById("results").classList.add("show");

    const name1 = document.getElementById("sample1Name").value.trim() || "Sample 1";
    const name2 = document.getElementById("sample2Name").value.trim() || "Sample 2";
    const testDescription = testType === "two-tailed"
        ? `${alternative} H₀: μ₁ = μ₂.`
        : `The alternative hypothesis is ${directionDescription(direction, name1, name2)}.`;
    const decisionText = reject ? "reject the null hypothesis" : "fail to reject the null hypothesis";
    const explanation = `Because the P-value (${pValue.toFixed(6)}) ${pValue < alpha ? "is less than" : "is not less than"} alpha (${alpha}), you should ${decisionText}. ${testDescription}`;

    lastResult = { reject, explanation };
    document.querySelectorAll(".decision-btn").forEach(button => button.classList.remove("selected"));
    document.getElementById("decisionFeedback").innerHTML = "";
}

function directionDescription(direction, name1, name2) {
    return direction === "left" ? `μ for ${name1} is less than μ for ${name2}` : `μ for ${name1} is greater than μ for ${name2}`;
}
