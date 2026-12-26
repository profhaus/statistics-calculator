"use strict";

const proportionInputs = ["successes", "sampleSize", "nullProportion", "alpha"]
    .map(id => document.getElementById(id));
const proportionResults = document.getElementById("results");
const proportionError = document.getElementById("errorMessage");
const decisionButtons = document.querySelectorAll(".decision-btn");
const decisionFeedback = document.getElementById("decisionFeedback");
let correctDecision = null;
let selectedDecision = null;

function resetProportionResults() {
    proportionResults.hidden = true;
    proportionError.hidden = true;
    decisionFeedback.hidden = true;
    decisionFeedback.textContent = "";
    correctDecision = null;
    selectedDecision = null;
    decisionButtons.forEach(button => {
        button.classList.remove("selected");
        button.setAttribute("aria-pressed", "false");
    });
}

function showProportionError(message) {
    proportionError.textContent = message;
    proportionError.hidden = false;
}

function formatProportionNumber(value) {
    if (value !== 0 && (Math.abs(value) < 0.0001 || Math.abs(value) >= 1000000)) {
        return value.toExponential(4);
    }
    const rounded = Number(value.toPrecision(10));
    return rounded === 1 && value !== 1 ? value.toString() : rounded.toString();
}

function formatZ(value) {
    return value !== 0 && (Math.abs(value) < 0.00005 || Math.abs(value) >= 1000000)
        ? value.toExponential(4)
        : value.toFixed(4);
}

function formatPValue(value) {
    if (value < 0.000001) return "< 0.000001";
    if (value > 0.999999) return "> 0.999999";
    return value.toFixed(6);
}

function calculateProportionTest() {
    resetProportionResults();
    const [successInput, sizeInput, nullInput, alphaInput] = proportionInputs;
    if (proportionInputs.some(input => input.value.trim() === "")) {
        showProportionError("Enter the number of successes, sample size, hypothesized proportion, and significance level.");
        return;
    }
    const successes = Number(successInput.value);
    const n = Number(sizeInput.value);
    const p0 = Number(nullInput.value);
    const alpha = Number(alphaInput.value);
    if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(successes) || successes < 0 || successes > n) {
        showProportionError("Enter a positive whole-number sample size and a whole number of successes from 0 through the sample size.");
        return;
    }
    if (!Number.isFinite(p0) || p0 <= 0 || p0 >= 1 || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
        showProportionError("The hypothesized proportion and significance level must each be greater than 0 and less than 1.");
        return;
    }

    const alternative = document.querySelector('input[name="alternative"]:checked').value;
    const twoTailed = alternative === "two-tailed";
    const tailProbability = twoTailed ? alpha / 2 : Math.min(alpha, 1 - alpha);
    const standardError = Math.sqrt((p0 / n) * (1 - p0));
    if (tailProbability < 1e-300 || !Number.isFinite(standardError) || standardError === 0) {
        showProportionError("These values are too extreme for the calculator's numerical precision. Enter a less extreme proportion or significance level.");
        return;
    }
    const pHat = successes / n;
    const z = (pHat - p0) / standardError;
    const tailCritical = inverseNormalUpperTail(tailProbability);
    const critical = twoTailed ? tailCritical :
        (alternative === "left" ? -1 : 1) * (alpha <= 0.5 ? tailCritical : -tailCritical);
    if (!Number.isFinite(z) || !Number.isFinite(critical)) {
        showProportionError("These values are too extreme for the calculator's numerical precision. Enter a less extreme proportion or sample size.");
        return;
    }

    const pValue = twoTailed ? Math.min(1, 2 * normalUpperTail(Math.abs(z))) :
        alternative === "left" ? normalCDF(z) : normalUpperTail(z);
    const expectedSuccesses = n * p0;
    const expectedFailures = n * (1 - p0);
    const symbol = twoTailed ? "≠" : alternative === "left" ? "<" : ">";
    document.getElementById("hypotheses").textContent = `H₀: p = ${formatProportionNumber(p0)}; Hₐ: p ${symbol} ${formatProportionNumber(p0)}`;
    document.getElementById("sampleProportion").textContent = `${formatProportionNumber(pHat)} (${successes} / ${n})`;
    document.getElementById("expectedCounts").textContent = `Successes: ${formatProportionNumber(expectedSuccesses)}; failures: ${formatProportionNumber(expectedFailures)}`;
    document.getElementById("approximationWarning").hidden = expectedSuccesses >= 10 - 1e-12 && expectedFailures >= 10 - 1e-12;
    document.getElementById("seProportion1").textContent = p0.toString();
    document.getElementById("seProportion2").textContent = p0.toString();
    document.getElementById("seSampleSize").textContent = n.toString();
    document.getElementById("standardError").textContent = formatProportionNumber(standardError);
    document.getElementById("zSampleProportion").textContent = pHat.toString();
    document.getElementById("zNullProportion").textContent = p0.toString();
    document.getElementById("zStandardError").textContent = formatProportionNumber(standardError);
    document.getElementById("zStatistic").textContent = formatZ(z);
    document.getElementById("criticalValue").textContent = twoTailed ? `±${formatZ(critical)}` : formatZ(critical);
    document.getElementById("pValue").textContent = formatPValue(pValue);

    const range = Math.max(4, Math.abs(critical) * 1.15, Math.min(8, Math.abs(z) * 1.1));
    const samplePrecision = Math.min(12, Math.max(3, Math.ceil(-Math.log10(standardError)) + 2));
    document.getElementById("offscaleNotice").hidden = Math.abs(z) <= range;
    drawDistributionChart(z, critical, twoTailed ? "two-tailed" : "one-tailed",
        twoTailed ? null : alternative, p0, standardError, pHat, "z", null, alpha, {
            range,
            sampleAxisLabel: "Sample Proportions",
            samplePrecision,
            formatSampleValue: Math.abs(p0) < 0.000001 && standardError < 0.00000001
                ? value => value.toExponential(3)
                : null,
            markOffscale: true,
            ariaLabel: `Normal distribution showing the test statistic ${formatZ(z)} and critical ${twoTailed ? "values ±" : "value "}${formatZ(critical)}.`
        });

    const reject = twoTailed ? Math.abs(z) >= critical :
        alternative === "left" ? z <= critical : z >= critical;
    correctDecision = reject ? "reject" : "fail";
    proportionResults.hidden = false;
}

proportionInputs.forEach(input => input.addEventListener("input", resetProportionResults));
document.querySelectorAll('input[name="alternative"]').forEach(input => {
    input.addEventListener("change", resetProportionResults);
});
document.getElementById("calculateBtn").addEventListener("click", calculateProportionTest);
document.getElementById("clearBtn").addEventListener("click", () => {
    proportionInputs.forEach(input => { input.value = ""; });
    document.querySelector('input[name="alternative"][value="two-tailed"]').checked = true;
    resetProportionResults();
    proportionInputs[0].focus();
});
decisionButtons.forEach(button => {
    button.addEventListener("click", () => {
        selectedDecision = button.dataset.decision;
        decisionButtons.forEach(item => {
            const selected = item === button;
            item.classList.toggle("selected", selected);
            item.setAttribute("aria-pressed", String(selected));
        });
        decisionFeedback.hidden = true;
    });
});
document.getElementById("checkDecisionBtn").addEventListener("click", () => {
    if (!selectedDecision) {
        decisionFeedback.textContent = "Choose whether to reject or fail to reject H₀ first.";
    } else if (selectedDecision === correctDecision) {
        decisionFeedback.textContent = "Correct! Compare the test statistic with the critical value(s), or compare the unrounded p-value with α.";
    } else {
        decisionFeedback.textContent = `Not quite. The correct decision is to ${correctDecision === "reject" ? "reject" : "fail to reject"} H₀. Compare the test statistic with the critical value(s), or compare the unrounded p-value with α.`;
    }
    decisionFeedback.hidden = false;
});
document.getElementById("testSelector").addEventListener("change", event => {
    const destinations = {
        home: "index.html",
        "z-test": "calculator.html?test=z-test",
        "t-test": "calculator.html?test=t-test",
        "two-sample-t": "two-sample-t.html",
        regression: "regression.html"
    };
    if (destinations[event.target.value]) window.location.href = destinations[event.target.value];
});
