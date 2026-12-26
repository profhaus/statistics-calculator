// DRAWING FUNCTIONS
function drawDistributionChart(statistic, criticalValue, testType, tailDirection, nullMean, stdError, sampleMean, testMethod = 'z', df = null, alpha = null, options = {}) {
    const chartContainer = document.getElementById("distributionChart");
    chartContainer.innerHTML = "";

    const width = 600;
    const height = 320;
    const margin = { top: 30, right: 20, bottom: 100, left: 50 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("style", "background-color: #fafafa; border: 1px solid #ddd; border-radius: 4px;");
    if (options.ariaLabel) {
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", options.ariaLabel);
    }

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", "translate(" + margin.left + "," + margin.top + ")");
    svg.appendChild(g);

    const zMax = options.range || 4;
    const zMin = -zMax;
    const zRange = zMax - zMin;

    function xScale(z) {
        return ((z - zMin) / zRange) * plotWidth;
    }

    function yFromZ(z) {
        if (testMethod === 'z') {
            const pdf = (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-z * z / 2);
            return plotHeight - (pdf * plotHeight * 2.5);
        } else {
            const pdf = options.tDensity(z, df);
            return plotHeight - (pdf * plotHeight * 2.5);
        }
    }

    // Draw normal distribution curve
    let pathData = "M " + xScale(zMin) + " " + yFromZ(zMin);
    for (let z = zMin; z <= zMax; z += 0.05) {
        pathData += " L " + xScale(z) + " " + yFromZ(z);
    }

    const curve = document.createElementNS("http://www.w3.org/2000/svg", "path");
    curve.setAttribute("d", pathData);
    curve.setAttribute("stroke", "#1976d2");
    curve.setAttribute("stroke-width", "2");
    curve.setAttribute("fill", "none");
    g.appendChild(curve);

    function shadeRegion(start, end) {
        start = Math.max(zMin, start);
        end = Math.min(zMax, end);
        if (start >= end) return;
        let region = `M ${xScale(start)} ${plotHeight} L ${xScale(start)} ${yFromZ(start)}`;
        for (let z = start + 0.05; z < end; z += 0.05) {
            region += ` L ${xScale(z)} ${yFromZ(z)}`;
        }
        region += ` L ${xScale(end)} ${yFromZ(end)} L ${xScale(end)} ${plotHeight} Z`;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", region);
        path.setAttribute("fill", "#ffcccc");
        path.setAttribute("opacity", "0.5");
        g.appendChild(path);
    }

    if (testType === "two-tailed") {
        shadeRegion(zMin, -Math.abs(criticalValue));
        shadeRegion(Math.abs(criticalValue), zMax);
    } else if (tailDirection === "left") {
        shadeRegion(zMin, criticalValue);
    } else {
        shadeRegion(criticalValue, zMax);
    }

    // Draw critical value line(s)
    if (testType === "two-tailed") {
        const leftLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        leftLine.setAttribute("x1", xScale(-Math.abs(criticalValue)));
        leftLine.setAttribute("y1", yFromZ(-Math.abs(criticalValue)));
        leftLine.setAttribute("x2", xScale(-Math.abs(criticalValue)));
        leftLine.setAttribute("y2", plotHeight);
        leftLine.setAttribute("stroke", "#ff0000");
        leftLine.setAttribute("stroke-width", "2");
        leftLine.setAttribute("stroke-dasharray", "5,5");
        g.appendChild(leftLine);

        const rightLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        rightLine.setAttribute("x1", xScale(Math.abs(criticalValue)));
        rightLine.setAttribute("y1", yFromZ(Math.abs(criticalValue)));
        rightLine.setAttribute("x2", xScale(Math.abs(criticalValue)));
        rightLine.setAttribute("y2", plotHeight);
        rightLine.setAttribute("stroke", "#ff0000");
        rightLine.setAttribute("stroke-width", "2");
        rightLine.setAttribute("stroke-dasharray", "5,5");
        g.appendChild(rightLine);
    } else {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", xScale(criticalValue));
        line.setAttribute("y1", yFromZ(criticalValue));
        line.setAttribute("x2", xScale(criticalValue));
        line.setAttribute("y2", plotHeight);
        line.setAttribute("stroke", "#ff0000");
        line.setAttribute("stroke-width", "2");
        line.setAttribute("stroke-dasharray", "5,5");
        g.appendChild(line);
    }

    // Draw test statistic line (drawn last so it's on top)
    if (options.markOffscale && Math.abs(statistic) > zMax) {
        const x = statistic < zMin ? 0 : plotWidth;
        const direction = statistic < zMin ? 1 : -1;
        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
        arrow.setAttribute("d", `M ${x} 12 l ${direction * 12} -8 v 16 Z`);
        arrow.setAttribute("fill", "#4caf50");
        g.appendChild(arrow);
    } else {
        const testStatX = xScale(statistic);
        const testStatLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        testStatLine.setAttribute("x1", testStatX);
        testStatLine.setAttribute("y1", 0);
        testStatLine.setAttribute("x2", testStatX);
        testStatLine.setAttribute("y2", plotHeight);
        testStatLine.setAttribute("stroke", "#4caf50");
        testStatLine.setAttribute("stroke-width", "3");
        testStatLine.setAttribute("pointer-events", "none");
        testStatLine.setAttribute("opacity", "0.9");
        g.appendChild(testStatLine);
    }

    // All axis labels are now below the chart

    // Z-score axis label (Z-Scores or T-Values depending on test method)
    const zScoresAxisLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    zScoresAxisLabel.setAttribute("x", plotWidth / 2);
    zScoresAxisLabel.setAttribute("y", plotHeight + 16);
    zScoresAxisLabel.setAttribute("text-anchor", "middle");
    zScoresAxisLabel.setAttribute("font-size", "12");
    zScoresAxisLabel.setAttribute("font-weight", "bold");
    zScoresAxisLabel.setAttribute("fill", "#555");
    zScoresAxisLabel.textContent = testMethod === 'z' ? "Z-Scores" : "T-Values";
    g.appendChild(zScoresAxisLabel);

    // Z-score numbers (-4, -2, 0, +2, +4)
    const topAxisY = plotHeight + 30;
    const labelPositions = [zMin, zMin / 2, 0, zMax / 2, zMax];
    const labels = labelPositions.map(value => (value > 0 ? "+" : "") + Number(value.toPrecision(3)));

    labels.forEach((label, index) => {
        const x = xScale(labelPositions[index]);
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", topAxisY);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-size", "11");
        text.setAttribute("fill", "#666");
        text.textContent = label;
        g.appendChild(text);
    });

    // Sample Means axis label
    const sampleMeansLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    sampleMeansLabel.setAttribute("x", plotWidth / 2);
    sampleMeansLabel.setAttribute("y", plotHeight + 51);
    sampleMeansLabel.setAttribute("text-anchor", "middle");
    sampleMeansLabel.setAttribute("font-size", "12");
    sampleMeansLabel.setAttribute("font-weight", "bold");
    sampleMeansLabel.setAttribute("fill", "#555");
    sampleMeansLabel.textContent = options.sampleAxisLabel || "Sample Means";
    g.appendChild(sampleMeansLabel);

    // Sample mean values (actual values)
    const bottomAxisY = plotHeight + 64;
    for (const z of labelPositions) {
        const x = xScale(z);
        const value = nullMean + (z * stdError);
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", bottomAxisY);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-size", "11");
        text.setAttribute("fill", "#666");
        text.textContent = options.formatSampleValue
            ? options.formatSampleValue(value)
            : value.toFixed(options.samplePrecision === undefined ? 1 : options.samplePrecision);
        g.appendChild(text);
    }

    // Draw axes
    const xAxisLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    xAxisLine.setAttribute("x1", "0");
    xAxisLine.setAttribute("y1", plotHeight);
    xAxisLine.setAttribute("x2", plotWidth);
    xAxisLine.setAttribute("y2", plotHeight);
    xAxisLine.setAttribute("stroke", "#333");
    xAxisLine.setAttribute("stroke-width", "1");
    g.appendChild(xAxisLine);

    const yAxisLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    yAxisLine.setAttribute("x1", "0");
    yAxisLine.setAttribute("y1", "0");
    yAxisLine.setAttribute("x2", "0");
    yAxisLine.setAttribute("y2", plotHeight);
    yAxisLine.setAttribute("stroke", "#333");
    yAxisLine.setAttribute("stroke-width", "1");
    g.appendChild(yAxisLine);

    // Draw vertical gridlines for integer Z-scores
    for (let i = 0; i <= 8; i++) {
        const z = zMin + zRange * i / 8;
        const x = xScale(z);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", x);
        line.setAttribute("y1", 0);
        line.setAttribute("x2", x);
        line.setAttribute("y2", plotHeight);
        line.setAttribute("stroke", "#ddd");
        line.setAttribute("stroke-width", "1.5");
        g.appendChild(line);
    }

    // Legend - positioned to the right of the plot area
    const legendBaseY = 20;
    const legendBaseX = plotWidth - 190;

    const criticalLegendLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    criticalLegendLine.setAttribute("x1", legendBaseX);
    criticalLegendLine.setAttribute("y1", legendBaseY);
    criticalLegendLine.setAttribute("x2", legendBaseX + 20);
    criticalLegendLine.setAttribute("y2", legendBaseY);
    criticalLegendLine.setAttribute("stroke", "#ff0000");
    criticalLegendLine.setAttribute("stroke-width", "2");
    criticalLegendLine.setAttribute("stroke-dasharray", "5,5");
    g.appendChild(criticalLegendLine);

    const criticalLegendText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    criticalLegendText.setAttribute("x", legendBaseX + 25);
    criticalLegendText.setAttribute("y", legendBaseY + 4);
    criticalLegendText.setAttribute("font-size", "13");
    criticalLegendText.setAttribute("fill", "#333");
    criticalLegendText.textContent = "Critical Value";
    g.appendChild(criticalLegendText);

    const tailAlpha = testType === "two-tailed" ? alpha / 2 : alpha;
    const alphaValue = tailAlpha === 0 ? alpha + " / 2" : tailAlpha;
    const alphaLabel = testType === "two-tailed"
        ? "α/2 = " + alphaValue + " (each tail)"
        : "α = " + alphaValue;
    const alphaLegendText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    alphaLegendText.setAttribute("x", legendBaseX + 25);
    alphaLegendText.setAttribute("y", legendBaseY + 19);
    alphaLegendText.setAttribute("font-size", "12");
    alphaLegendText.setAttribute("fill", "#333");
    if (alphaLabel.length > 25) {
        alphaLegendText.setAttribute("textLength", "155");
        alphaLegendText.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    alphaLegendText.textContent = alphaLabel;
    g.appendChild(alphaLegendText);

    const statisticLegendOffset = 37;
    const testStatLegendLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    testStatLegendLine.setAttribute("x1", legendBaseX);
    testStatLegendLine.setAttribute("y1", legendBaseY + statisticLegendOffset);
    testStatLegendLine.setAttribute("x2", legendBaseX + 20);
    testStatLegendLine.setAttribute("y2", legendBaseY + statisticLegendOffset);
    testStatLegendLine.setAttribute("stroke", "#4caf50");
    testStatLegendLine.setAttribute("stroke-width", "3");
    g.appendChild(testStatLegendLine);

    const testStatLegendText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    testStatLegendText.setAttribute("x", legendBaseX + 25);
    testStatLegendText.setAttribute("y", legendBaseY + statisticLegendOffset + 4);
    testStatLegendText.setAttribute("font-size", "13");
    testStatLegendText.setAttribute("fill", "#333");
    testStatLegendText.textContent = testMethod === 'z' ? "Your Z-Statistic" : "Your T-Statistic";
    g.appendChild(testStatLegendText);

    chartContainer.appendChild(svg);
}
