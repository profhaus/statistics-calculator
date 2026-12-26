"use strict";

const dataInput = document.getElementById("dataInput");
const hasHeaders = document.getElementById("hasHeaders");
const error = document.getElementById("error");
const preview = document.getElementById("preview");
const dataRows = document.getElementById("dataRows");
const dataDialog = document.getElementById("dataDialog");
const scatterplot = document.getElementById("scatterplot");
const regressionResult = document.getElementById("regressionResult");
const regressionDetails = document.getElementById("regressionDetails");
const workFile = document.getElementById("workFile");
const workStatus = document.getElementById("workStatus");
const significanceAlpha = document.getElementById("significanceAlpha");
const significanceResult = document.getElementById("significanceResult");
const significanceError = document.getElementById("significanceError");
const significanceChart = document.getElementById("significanceChart");
const significanceFeedback = document.getElementById("significanceFeedback");
let importedData = null;
let regressionModel = null;
let significanceTestResult = null;
let selectedSignificanceDecision = null;
let significanceDecisionChecked = false;

function resetSignificance() {
    significanceResult.hidden = true;
    significanceError.hidden = true;
    significanceError.textContent = "";
    significanceChart.replaceChildren();
    significanceTestResult = null;
    selectedSignificanceDecision = null;
    significanceDecisionChecked = false;
    significanceFeedback.hidden = true;
    significanceFeedback.replaceChildren();
    significanceFeedback.className = "";
    document.querySelectorAll(".decision-btn").forEach(button => {
        button.classList.remove("selected");
        button.setAttribute("aria-pressed", "false");
    });
}

function resetPreview() {
    if (dataDialog.open) dataDialog.close();
    importedData = null;
    preview.hidden = true;
    error.hidden = true;
    error.textContent = "";
    regressionResult.hidden = true;
    regressionResult.textContent = "";
    regressionDetails.hidden = true;
    regressionModel = null;
    resetSignificance();
    dataRows.replaceChildren();
    scatterplot.replaceChildren();
}

function showError(message) {
    error.textContent = message;
    error.hidden = false;
}

function formatNumber(value, precision = 7) {
    const text = (precision === null ? value : Number(value.toPrecision(precision))).toString();
    return text.replace(/^(-?\d+)(?=\.|e|$)/, integer => integer.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}

function summarize(values) {
    const [originX, originY] = values[0];
    let meanOffsetX = 0;
    let meanOffsetY = 0;
    let sumXX = 0;
    let sumYY = 0;
    let sumXY = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    values.forEach(([x, y], index) => {
        const offsetX = x - originX;
        const offsetY = y - originY;
        const dx = offsetX - meanOffsetX;
        const dy = offsetY - meanOffsetY;
        meanOffsetX += dx / (index + 1);
        meanOffsetY += dy / (index + 1);
        sumXX += dx * (offsetX - meanOffsetX);
        sumYY += dy * (offsetY - meanOffsetY);
        sumXY += dx * (offsetY - meanOffsetY);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    });
    return {
        originX, originY, meanOffsetX, meanOffsetY,
        meanX: originX + meanOffsetX, meanY: originY + meanOffsetY,
        sumXX, sumYY, sumXY, minX, maxX, minY, maxY
    };
}

function svgElement(name, attributes, text) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    return element;
}

function drawScatterplot(data, line) {
    const { values, summary, xLabel, yLabel } = data;
    const { minX, maxX, minY, maxY } = summary;
    const left = Math.max(80, 35 + 8 * Math.max(formatNumber(minY).length, formatNumber(maxY).length));
    const right = 610, top = 25, bottom = 330;
    const xPosition = x => minX === maxX ? (left + right) / 2 : left + (x - minX) / (maxX - minX) * (right - left);
    const yPosition = y => minY === maxY ? (top + bottom) / 2 : bottom - (y - minY) / (maxY - minY) * (bottom - top);
    scatterplot.replaceChildren();
    scatterplot.setAttribute("aria-label", `Scatterplot of ${yLabel} against ${xLabel} with ${formatNumber(values.length, null)} data pairs${line ? " and a least-squares line" : ""}.`);
    const defs = svgElement("defs", {});
    const clip = svgElement("clipPath", { id: "plotClip" });
    clip.appendChild(svgElement("rect", { x: left, y: top, width: right - left, height: bottom - top }));
    defs.appendChild(clip);
    scatterplot.appendChild(defs);
    scatterplot.appendChild(svgElement("line", { x1: left, y1: bottom, x2: right, y2: bottom, stroke: "#333" }));
    scatterplot.appendChild(svgElement("line", { x1: left, y1: top, x2: left, y2: bottom, stroke: "#333" }));
    const textStyle = { fill: "#333", "font-size": "13" };
    scatterplot.appendChild(svgElement("text", { ...textStyle, x: xPosition(minX), y: bottom + 20, "text-anchor": minX === maxX ? "middle" : "start" }, formatNumber(minX)));
    if (minX !== maxX) scatterplot.appendChild(svgElement("text", { ...textStyle, x: right, y: bottom + 20, "text-anchor": "end" }, formatNumber(maxX)));
    scatterplot.appendChild(svgElement("text", { ...textStyle, x: left - 8, y: yPosition(minY), "text-anchor": "end" }, formatNumber(minY)));
    if (minY !== maxY) scatterplot.appendChild(svgElement("text", { ...textStyle, x: left - 8, y: top + 5, "text-anchor": "end" }, formatNumber(maxY)));
    scatterplot.appendChild(svgElement("text", { ...textStyle, x: (left + right) / 2, y: 385, "text-anchor": "middle" }, xLabel));
    scatterplot.appendChild(svgElement("text", { ...textStyle, transform: "translate(16 178) rotate(-90)", "text-anchor": "middle" }, yLabel));
    if (line) {
        scatterplot.appendChild(svgElement("line", {
            x1: xPosition(minX), y1: yPosition(line.start),
            x2: xPosition(maxX), y2: yPosition(line.end),
            stroke: "#d32f2f", "stroke-width": "2", "clip-path": "url(#plotClip)"
        }));
    }
    values.forEach(([x, y]) => {
        const point = svgElement("circle", { cx: xPosition(x), cy: yPosition(y), r: "4", fill: "#1976d2" });
        point.appendChild(svgElement("title", {}, `X: ${formatNumber(x)}, Y: ${formatNumber(y)}`));
        scatterplot.appendChild(point);
    });
}

function parseData(text, includesHeaders) {
    const lines = text.split(/\r\n|\n|\r/);
    if (lines[lines.length - 1] === "") lines.pop();

    if (lines.length === 0) {
        return { error: "Paste two columns of data before importing." };
    }

    const rows = lines.map(line => line.split("\t"));
    for (let i = 0; i < rows.length; i++) {
        if (rows[i].length !== 2) {
            return { error: `Row ${formatNumber(i + 1, null)} must have exactly two columns. Copy two adjacent columns from your spreadsheet.` };
        }
    }

    const firstDataRow = includesHeaders ? 1 : 0;
    if (rows.length === firstDataRow) {
        return { error: "Add at least one row of numeric data below the headings." };
    }

    const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
    const values = [];
    for (let i = firstDataRow; i < rows.length; i++) {
        const pair = rows[i].map(value => value.trim());
        if (pair.some(value => !numberPattern.test(value) || !Number.isFinite(Number(value)))) {
            return { error: `Row ${formatNumber(i + 1, null)} must contain a number in both columns. Check for blank cells, text, or number formatting such as commas.` };
        }
        values.push(pair.map(Number));
    }

    const summary = summarize(values);
    if (Object.values(summary).some(value => !Number.isFinite(value)) ||
        !Number.isFinite(summary.maxX - summary.minX) || !Number.isFinite(summary.maxY - summary.minY) ||
        (summary.minX !== summary.maxX && summary.sumXX === 0) ||
        (summary.minY !== summary.maxY && summary.sumYY === 0)) {
        return { error: "These values cannot be used to calculate the statistics reliably. Please use values with a smaller range or rescale the data." };
    }
    const xLabel = includesHeaders ? `${rows[0][0].trim() || "X"} (X)` : "X";
    const yName = includesHeaders ? rows[0][1].trim() : "";
    const yLabel = yName ? `${yName} (Y)` : "Y";
    return { data: { values, summary, xLabel, yLabel } };
}

function importData() {
    resetPreview();
    const parsed = parseData(dataInput.value, hasHeaders.checked);
    if (parsed.error) {
        showError(parsed.error);
        return;
    }
    importedData = parsed.data;
    const { values, summary, xLabel, yLabel } = importedData;
    document.getElementById("summaryName").textContent = yLabel;
    document.getElementById("variationExplanation").textContent = `Because ${yLabel} is the dependent, or response, variable, we are interested in its variation around the mean. Regression helps us explore how much of that variation is accounted for by its linear relationship with ${xLabel}.`;
    document.getElementById("sstExplanation").textContent = `SST measures the total variation in ${yLabel} around its mean. R² uses SST to find what percentage is accounted for by the linear relationship with ${xLabel}.`;
    document.getElementById("yMean").textContent = formatNumber(summary.meanY);
    const sumSquares = Math.max(0, summary.sumYY);
    const variance = values.length > 1 ? sumSquares / (values.length - 1) : null;
    document.getElementById("ySumSquares").textContent = formatNumber(sumSquares);
    document.getElementById("yVariance").textContent = variance === null ? "Not defined (need at least 2 pairs)" : formatNumber(variance);
    document.getElementById("yStdDev").textContent = variance === null ? "Not defined (need at least 2 pairs)" : formatNumber(Math.sqrt(variance));
    document.getElementById("rowCount").textContent = `${formatNumber(values.length, null)} ${values.length === 1 ? "pair" : "pairs"} imported.`;
    drawScatterplot(importedData);
    preview.hidden = false;
}

function saveWork() {
    workStatus.textContent = "";
    error.hidden = true;
    error.textContent = "";
    if (!dataInput.value.trim()) {
        showError("Enter or paste your data before saving your work.");
        return;
    }
    const work = {
        format: "statistics-calculator-regression",
        version: 1,
        data: dataInput.value,
        hasHeaders: hasHeaders.checked,
        imported: importedData !== null,
        regressionRequested: importedData !== null && !regressionResult.hidden,
        significance: {
            type: document.querySelector('input[name="significanceTest"]:checked').value,
            alpha: significanceAlpha.value,
            requested: !significanceResult.hidden,
            decision: selectedSignificanceDecision,
            checked: significanceDecisionChecked
        }
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(work, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "regression-work.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    workStatus.textContent = "Your download has been started. Check your browser's downloads for regression-work.json.";
}

async function openWork(file) {
    workStatus.textContent = "";
    error.hidden = true;
    error.textContent = "";
    let text;
    try {
        text = await file.text();
    } catch (readError) {
        showError("Could not read the file. Please try selecting it again.");
        return;
    }
    let work;
    try {
        work = JSON.parse(text);
    } catch (parseError) {
        showError("This file is not a valid saved calculator file.");
        return;
    }
    if (!work || typeof work !== "object" || Array.isArray(work) ||
        work.format !== "statistics-calculator-regression" || work.version !== 1 ||
        typeof work.data !== "string" || !work.data.trim() ||
        typeof work.hasHeaders !== "boolean" || typeof work.imported !== "boolean" ||
        typeof work.regressionRequested !== "boolean" || (work.regressionRequested && !work.imported)) {
        showError("This file is not a supported regression work file.");
        return;
    }
    const alphaInput = document.createElement("input");
    alphaInput.type = "number";
    if (work.significance && typeof work.significance.alpha === "string") alphaInput.value = work.significance.alpha;
    if (work.significance !== undefined &&
        (!work.significance || typeof work.significance !== "object" || Array.isArray(work.significance) ||
        !["f", "t"].includes(work.significance.type) ||
        typeof work.significance.alpha !== "string" ||
        typeof work.significance.requested !== "boolean" ||
        (work.significance.alpha !== "" &&
            (alphaInput.value !== work.significance.alpha || !Number.isFinite(Number(work.significance.alpha)))) ||
        (work.significance.requested && (!work.regressionRequested ||
            !(Number(work.significance.alpha) > 0 && Number(work.significance.alpha) < 1))) ||
        (work.significance.decision !== undefined && work.significance.decision !== null &&
            (!["reject", "fail"].includes(work.significance.decision) || !work.significance.requested)) ||
        (work.significance.checked !== undefined && typeof work.significance.checked !== "boolean") ||
        (work.significance.checked && (!work.significance.requested ||
            !["reject", "fail"].includes(work.significance.decision))))) {
        showError("This file contains invalid significance test settings.");
        return;
    }
    if (work.imported) {
        const parsed = parseData(work.data, work.hasHeaders);
        if (parsed.error) {
            showError(`The saved data could not be restored: ${parsed.error}`);
            return;
        }
    }
    if (dataInput.value && !window.confirm("Opening this file will replace the data currently in the calculator. Continue?")) return;
    resetPreview();
    dataInput.value = work.data;
    hasHeaders.checked = work.hasHeaders;
    const savedTest = work.significance || { type: "f", alpha: "0.05", requested: false };
    document.querySelector(`input[name="significanceTest"][value="${savedTest.type}"]`).checked = true;
    significanceAlpha.value = savedTest.alpha;
    if (work.imported) {
        importData();
        if (work.regressionRequested) findRegressionLine();
        if (savedTest.requested) {
            runSignificanceTest();
            if (significanceTestResult && savedTest.decision) {
                selectSignificanceDecision(savedTest.decision);
                if (savedTest.checked) checkSignificanceDecision();
            }
        }
    }
    workStatus.textContent = "Saved work opened.";
}

function viewData() {
    if (!importedData) return;
    const { values, xLabel, yLabel } = importedData;
    document.getElementById("xHeading").textContent = xLabel;
    document.getElementById("yHeading").textContent = yLabel;
    const fragment = document.createDocumentFragment();
    values.forEach((pair, index) => {
        const row = document.createElement("tr");
        [index + 1, ...pair].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = formatNumber(value, null);
            row.appendChild(cell);
        });
        fragment.appendChild(row);
    });
    dataRows.replaceChildren(fragment);
    dataDialog.showModal();
}

function findRegressionLine() {
    if (!importedData) return;
    regressionModel = null;
    resetSignificance();
    const { values, summary, xLabel, yLabel } = importedData;
    regressionResult.hidden = false;
    regressionDetails.hidden = true;
    if (values.length < 2 || summary.sumXX <= 0) {
        regressionResult.textContent = "A least-squares line requires at least two pairs with different X values.";
        return;
    }
    const slope = summary.sumXY / summary.sumXX;
    const intercept = summary.meanY - slope * summary.meanX;
    const start = summary.originY + (summary.meanOffsetY + slope * ((summary.minX - summary.originX) - summary.meanOffsetX));
    const end = summary.originY + (summary.meanOffsetY + slope * ((summary.maxX - summary.originX) - summary.meanOffsetX));
    if (![slope, intercept, start, end, start - summary.minY, end - summary.minY].every(Number.isFinite)) {
        regressionResult.textContent = "The least-squares line cannot be calculated reliably for these values.";
        return;
    }
    let sse = 0;
    let ssr = 0;
    values.forEach(([x, y]) => {
        const fittedDeviation = slope * ((x - summary.originX) - summary.meanOffsetX);
        const residual = ((y - summary.originY) - summary.meanOffsetY) - fittedDeviation;
        sse += residual * residual;
        ssr += fittedDeviation * fittedDeviation;
    });
    const sst = Math.max(0, summary.sumYY);
    if (![sse, ssr].every(Number.isFinite) ||
        (sst > 0 && Math.abs(sse / sst + ssr / sst - 1) > 1e-10)) {
        regressionResult.textContent = "The regression statistics cannot be calculated reliably for these values. Please rescale the data.";
        return;
    }
    regressionResult.textContent = `Least-squares line: ŷ = ${formatNumber(intercept)} ${slope < 0 ? "-" : "+"} ${formatNumber(Math.abs(slope))} X`;
    document.getElementById("sse").textContent = formatNumber(sse);
    document.getElementById("ssr").textContent = formatNumber(ssr);
    if (sst === 0) {
        document.getElementById("rSquared").textContent = "Not defined (SST is zero)";
        document.getElementById("regressionConclusion").textContent = `R² is undefined because ${yLabel} has no variation.`;
    } else {
        const rSquared = Math.max(0, Math.min(1, ssr / sst));
        document.getElementById("rSquared").textContent = formatNumber(rSquared);
        document.getElementById("regressionConclusion").textContent = `In these data, ${(rSquared * 100).toFixed(1)}% of the variation in ${yLabel} is accounted for by the linear regression relationship with ${xLabel}.`;
    }
    regressionModel = { slope, sse, ssr, sst, sumXX: summary.sumXX, n: values.length };
    document.getElementById("slopeTestName").textContent = xLabel;
    regressionDetails.hidden = false;
    drawScatterplot(importedData, { start, end });
}

function twoSidedTProbability(value, df) {
    const ratio = Math.abs(value) / Math.sqrt(df);
    if (ratio <= 1) {
        const square = ratio * ratio;
        return 1 - betaProbability(square / (1 + square), 0.5, df / 2);
    }
    const inverse = 1 / ratio;
    return betaProbability(inverse * inverse / (1 + inverse * inverse), df / 2, 0.5);
}

function criticalTValue(alpha, df) {
    const belowCritical = value => {
        if (alpha <= 0.5) return twoSidedTProbability(value, df) > alpha;
        const ratio = value / Math.sqrt(df);
        const square = ratio * ratio;
        const central = ratio <= 1
            ? betaProbability(square / (1 + square), 0.5, df / 2)
            : 1 - twoSidedTProbability(value, df);
        return central < 1 - alpha;
    };
    let low = 0;
    let high = 1;
    while (belowCritical(high)) {
        high *= 2;
        if (!Number.isFinite(high)) return NaN;
    }
    for (let i = 0; i < 150; i++) {
        const mid = low + (high - low) / 2;
        const probability = twoSidedTProbability(mid, df);
        if (!Number.isFinite(probability)) return NaN;
        if (belowCritical(mid)) low = mid;
        else high = mid;
    }
    return low + (high - low) / 2;
}

function drawSignificanceChart(type, statistic, critical, df, alpha) {
    const isT = type === "t";
    const halfAlpha = alpha / 2 === 0 ? `${formatNumber(alpha, null)} / 2` : formatNumber(alpha / 2, null);
    const max = Math.max(4, critical * 1.35);
    const min = isT ? -max : 0;
    const left = 50, right = 610, top = 20, bottom = 225;
    const xPosition = value => left + ((value / max - min / max) / (1 - min / max)) * (right - left);
    const logDensityBase = lnGamma((df + 1) / 2) - lnGamma(df / 2) - 0.5 * Math.log(df * Math.PI);
    const density = value => isT
        ? Math.exp(logDensityBase - (df + 1) / 2 * Math.log1p(value * value / df))
        : Math.exp(logDensityBase - 0.5 * Math.log(value) - (df + 1) / 2 * Math.log1p(value / df));
    const fStart = max / 1000;
    const maxDensity = density(isT ? 0 : fStart);
    const yPosition = value => bottom - Math.min(1, density(isT ? value : Math.max(value, fStart)) / maxDensity) * (bottom - top);

    significanceChart.replaceChildren();
    const criticalDescription = isT
        ? `Critical values: plus or minus ${formatNumber(critical)} at α/2 = ${halfAlpha} in each tail with ${df} degrees of freedom`
        : `Critical value: ${formatNumber(critical)} at α = ${formatNumber(alpha, null)} with 1 and ${df} degrees of freedom`;
    significanceChart.setAttribute("aria-label", `${isT ? "Two-tailed t" : "Right-tailed F"} distribution. ${criticalDescription}. Test statistic: ${formatNumber(statistic)}. Shaded regions show where the null hypothesis is rejected.`);
    const region = (start, end) => significanceChart.appendChild(svgElement("rect", {
        x: xPosition(start), y: top, width: xPosition(end) - xPosition(start),
        height: bottom - top, fill: "#ffcccc", opacity: "0.55"
    }));
    if (isT) region(min, -critical);
    region(critical, max);
    let curve = "";
    for (let i = 0; i <= 400; i++) {
        const value = min + (max - min) * i / 400;
        curve += `${i ? " L " : "M "}${xPosition(value)} ${yPosition(value)}`;
    }
    significanceChart.appendChild(svgElement("path", { d: curve, fill: "none", stroke: "#1976d2", "stroke-width": 2 }));
    const marker = (value, color, dashed) => significanceChart.appendChild(svgElement("line", {
        x1: xPosition(value), x2: xPosition(value), y1: top, y2: bottom,
        stroke: color, "stroke-width": 3, ...(dashed ? { "stroke-dasharray": "6,5" } : {})
    }));
    if (isT) marker(-critical, "#d32f2f", true);
    marker(critical, "#d32f2f", true);
    const criticalLabel = (value, firstLine, secondLine, side = "right") => {
        const label = svgElement("text", {
            transform: `translate(${xPosition(value) + (side === "left" ? -16 : 10)} ${bottom - 6}) rotate(-90)`,
            fill: "#a31515", stroke: "#fafafa", "stroke-width": 3,
            "stroke-linejoin": "round", "paint-order": "stroke", "font-size": 10
        });
        const first = svgElement("tspan", { x: 0, dy: 0 }, firstLine);
        const second = svgElement("tspan", { x: 0, dy: 12 }, secondLine);
        if (firstLine.length > 38) {
            first.setAttribute("textLength", bottom - top - 12);
            first.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
        label.append(first, second);
        significanceChart.appendChild(label);
    };
    if (isT) {
        criticalLabel(-critical, `Critical t-value at α/2 = ${halfAlpha}`, `with ${df} d.f.`, "left");
        criticalLabel(critical, `Critical t-value at α/2 = ${halfAlpha}`, `with ${df} d.f.`);
    } else {
        criticalLabel(critical, `Critical F-value at α = ${formatNumber(alpha, null)}`, `with 1 and ${df} d.f.`);
    }
    const offChart = statistic < min || statistic > max;
    if (offChart) {
        const x = xPosition(statistic < min ? min : max);
        const direction = statistic < min ? 1 : -1;
        significanceChart.appendChild(svgElement("path", {
            d: `M ${x} ${top + 12} l ${direction * 12} -8 v 16 Z`, fill: "#2e7d32"
        }));
    } else {
        marker(statistic, "#2e7d32", false);
    }
    significanceChart.appendChild(svgElement("line", { x1: left, y1: bottom, x2: right, y2: bottom, stroke: "#333" }));
    for (let i = 0; i <= 4; i++) {
        const value = min + (max - min) * i / 4;
        significanceChart.appendChild(svgElement("text", {
            x: xPosition(value), y: bottom + 20, "text-anchor": "middle", "font-size": 12, fill: "#333"
        }, formatNumber(value, 3)));
    }
    significanceChart.appendChild(svgElement("text", {
        x: (left + right) / 2, y: 275, "text-anchor": "middle", "font-size": 14, "font-weight": "bold"
    }, isT ? "t values" : "F values"));
    document.getElementById("significanceChartNote").textContent =
        `${offChart ? "The green arrow shows that the test statistic is beyond the edge of the graph. " : ""}${isT ? `The two-tailed test splits α between the tails: α/2 = ${halfAlpha} in each tail.` : "The F curve is clipped near zero."}`;
}

function runSignificanceTest() {
    resetSignificance();
    const showTestError = message => {
        significanceError.textContent = message;
        significanceError.hidden = false;
    };
    if (!regressionModel || !importedData) {
        showTestError("Find the least-squares line before performing a significance test.");
        return;
    }
    const alpha = Number(significanceAlpha.value);
    if (!significanceAlpha.value || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
        showTestError("Enter a significance level greater than 0 and less than 1.");
        return;
    }
    const { slope, sse, ssr, sst, sumXX, n } = regressionModel;
    if (n < 3) {
        showTestError("A significance test requires at least three data pairs.");
        return;
    }
    if (sst === 0) {
        showTestError(`A significance test is not defined because ${importedData.yLabel} has no variation.`);
        return;
    }
    // Residuals at the rounding-error scale cannot support a reliable test.
    if (sse <= sst * Number.EPSILON ** 2 * n * 16) {
        showTestError("The residual variation is zero or too small to calculate a reliable significance test.");
        return;
    }
    const df = n - 2;
    const mse = sse / df;
    const standardError = Math.sqrt(mse / sumXX);
    const t = slope / standardError;
    const f = ssr / mse;
    const criticalT = criticalTValue(alpha, df);
    const type = document.querySelector('input[name="significanceTest"]:checked').value;
    const statistic = type === "t" ? t : f;
    // With one predictor and an intercept, F = t² and both tests have the same p-value.
    const critical = type === "t" ? criticalT : criticalT * criticalT;
    const p = twoSidedTProbability(type === "t" ? t : Math.sqrt(f), df);
    if (!(standardError > 0) || ![mse, standardError, t, f, critical, p].every(Number.isFinite) ||
        critical <= 0 || p < 0 || p > 1 || critical * 1.35 > 1e100) {
        showTestError("The test cannot be calculated reliably for these values. Try rescaling the data or using a less extreme significance level.");
        return;
    }
    const reject = type === "t" ? Math.abs(t) >= critical : f >= critical;
    const { xLabel } = importedData;
    document.getElementById("significanceResultTitle").textContent = type === "t" ? `Two-tailed t-test for the slope of ${xLabel}` : "F-test of the overall relationship";
    document.getElementById("significanceHypotheses").textContent = `H₀: β₁ = 0 (no linear relationship with ${xLabel}); Hₐ: β₁ ≠ 0 (a linear relationship with ${xLabel}).`;
    document.getElementById("significanceDegrees").textContent = type === "t" ? `Degrees of freedom: ${df}` : `Degrees of freedom: 1 (regression), ${df} (error)`;
    document.getElementById("significanceStatistic").textContent = type === "t" ? `t = slope / standard error = ${formatNumber(t)}` : `F = SSR / (SSE / ${df}) = ${formatNumber(f)}`;
    document.getElementById("significanceCritical").textContent = `Critical ${type === "t" ? "t-values: ±" : "F-value: "}${formatNumber(critical)}`;
    document.getElementById("significancePValue").textContent = p === 0 ? "p-value: too small to display" : `p-value: ${formatNumber(p)}`;
    significanceTestResult = { reject, alpha };
    drawSignificanceChart(type, statistic, critical, df, alpha);
    significanceResult.hidden = false;
}

function selectSignificanceDecision(decision) {
    selectedSignificanceDecision = decision;
    significanceDecisionChecked = false;
    significanceFeedback.hidden = true;
    significanceFeedback.replaceChildren();
    document.querySelectorAll(".decision-btn").forEach(button => {
        const selected = button.dataset.decision === decision;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function checkSignificanceDecision() {
    if (!significanceTestResult) return;
    significanceFeedback.replaceChildren();
    significanceFeedback.hidden = false;
    if (!selectedSignificanceDecision) {
        significanceFeedback.className = "";
        significanceFeedback.textContent = "Choose a decision before checking your answer.";
        return;
    }
    significanceDecisionChecked = true;
    const { reject, alpha } = significanceTestResult;
    const correct = (selectedSignificanceDecision === "reject") === reject;
    const { xLabel, yLabel } = importedData;
    significanceFeedback.className = correct ? "correct" : "incorrect";
    const heading = document.createElement("strong");
    heading.textContent = correct ? "Correct!" : "Not quite.";
    const explanation = document.createElement("p");
    explanation.textContent = reject
        ? `The test statistic is in the rejection region or on its boundary, so reject H₀. At α = ${formatNumber(alpha, null)}, there is sufficient evidence of a linear relationship between ${xLabel} and ${yLabel}.`
        : `The test statistic is not in the rejection region, so fail to reject H₀. At α = ${formatNumber(alpha, null)}, there is not sufficient evidence of a linear relationship between ${xLabel} and ${yLabel}.`;
    const rounding = document.createElement("p");
    rounding.textContent = "The decision uses unrounded values.";
    significanceFeedback.append(heading, explanation, rounding);
}

document.getElementById("importBtn").addEventListener("click", importData);
document.getElementById("saveWorkBtn").addEventListener("click", saveWork);
document.getElementById("openWorkBtn").addEventListener("click", () => workFile.click());
workFile.addEventListener("change", () => {
    const file = workFile.files[0];
    workFile.value = "";
    if (file) openWork(file);
});
document.getElementById("viewDataBtn").addEventListener("click", viewData);
document.getElementById("closeDataBtn").addEventListener("click", () => dataDialog.close());
document.getElementById("regressionBtn").addEventListener("click", findRegressionLine);
document.getElementById("runSignificanceBtn").addEventListener("click", runSignificanceTest);
document.querySelectorAll(".decision-btn").forEach(button => {
    button.addEventListener("click", () => selectSignificanceDecision(button.dataset.decision));
});
document.getElementById("checkSignificanceDecision").addEventListener("click", checkSignificanceDecision);
significanceAlpha.addEventListener("input", resetSignificance);
document.querySelectorAll('input[name="significanceTest"]').forEach(input => input.addEventListener("change", resetSignificance));
document.getElementById("clearBtn").addEventListener("click", () => {
    dataInput.value = "";
    hasHeaders.checked = false;
    significanceAlpha.value = "0.05";
    document.querySelector('input[name="significanceTest"][value="f"]').checked = true;
    workStatus.textContent = "";
    resetPreview();
    dataInput.focus();
});
dataInput.addEventListener("input", () => { workStatus.textContent = ""; resetPreview(); });
hasHeaders.addEventListener("change", () => { workStatus.textContent = ""; resetPreview(); });
document.getElementById("testSelector").addEventListener("change", event => {
    const destinations = {
        home: "index.html",
        "z-test": "calculator.html?test=z-test",
        "proportion-z": "proportion-z.html",
        "t-test": "calculator.html?test=t-test",
        "two-sample-t": "two-sample-t.html"
    };
    if (destinations[event.target.value]) window.location.href = destinations[event.target.value];
});
