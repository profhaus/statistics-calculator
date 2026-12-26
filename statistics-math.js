"use strict";

function normalUpperTail(z) {
    if (z === 0) return 0.5;
    const absZ = Math.abs(z);
    const t = 1 / (1 + 0.2316419 * absZ);
    // Correct the approximation's small offset at zero while keeping it continuous.
    const centerOffset = 0.39894228 * (0.319381530 - 0.356563782 + 1.781477937 - 1.821255978 + 1.330274429) - 0.5;
    const tail = Math.exp(-absZ * absZ / 2) * (0.39894228 * t *
        (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))) - centerOffset);
    return z > 0 ? tail : 1 - tail;
}

function normalCDF(z) {
    return normalUpperTail(-z);
}

function inverseNormalCDF(p) {
    if (p < 0 || p > 1) {
        throw new Error("Probability must be between 0 and 1");
    }
    if (p === 0.5) return 0;
    if (p === 0) return -10;
    if (p === 1) return 10;
    let low = -10;
    let high = 10;
    for (let i = 0; i < 100; i++) {
        const mid = (low + high) / 2;
        const cdfMid = normalCDF(mid);
        if (Math.abs(cdfMid - p) < 1e-10) {
            break;
        }
        if (cdfMid < p) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return (low + high) / 2;
}

function inverseNormalUpperTail(probability) {
    if (probability === 0.5) return 0;
    let low = -40;
    let high = 40;
    for (let i = 0; i < 120; i++) {
        const mid = (low + high) / 2;
        if (normalUpperTail(mid) > probability) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

function lnGamma(x) {
    if (x < 0.5) {
        return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * x)) - lnGamma(1 - x);
    }

    x -= 1;
    const c = [
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.9843695780195716e-6,
        1.5056327351493116e-7
    ];

    let z = c[0];
    for (let i = 1; i < c.length; i++) {
        z += c[i] / (x + i);
    }

    const t = x + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(z);
}

function betaFraction(a, b, x) {
    const tiny = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - qab * x / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let result = d;

    for (let m = 1; m <= 500; m++) {
        const twice = 2 * m;
        let term = m * (b - m) * x / ((qam + twice) * (a + twice));
        d = 1 + term * d;
        if (Math.abs(d) < tiny) d = tiny;
        c = 1 + term / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        result *= d * c;

        term = -(a + m) * (qab + m) * x / ((a + twice) * (qap + twice));
        d = 1 + term * d;
        if (Math.abs(d) < tiny) d = tiny;
        c = 1 + term / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        const change = d * c;
        result *= change;
        if (Math.abs(change - 1) < 1e-14) return result;
    }
    return NaN;
}

function betaProbability(x, a, b) {
    if (x === 0) return 0;
    if (x === 1) return 1;
    const factor = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) +
        a * Math.log(x) + b * Math.log1p(-x));
    if (x < (a + 1) / (a + b + 2)) {
        return factor * betaFraction(a, b, x) / a;
    }
    return 1 - factor * betaFraction(b, a, 1 - x) / b;
}
