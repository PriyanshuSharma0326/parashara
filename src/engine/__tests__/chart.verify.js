import assert from "node:assert/strict";
import { calculateLahiriAyanamsa, formatDms } from "../ayanamsa.js";
import { calculateCoreChart } from "../chartCore.js";

const benchmarks = [
    {
        label: "Indira Gandhi (19 Nov 1917, 23:11 IST, Allahabad)",
        input: {
            name: "Indira Gandhi",
            date: "1917-11-19",
            time: "23:11",
            cityName: "Prayagraj (Allahabad)",
            lat: 25.4358,
            lng: 81.8463,
            timezone: "Asia/Kolkata",
        },
        expected: {
            lagnaSign: "Cancer",
            sunSign: "Scorpio",
            sunNakshatra: "Anuradha",
            moonSign: "Capricorn",
            moonNakshatra: "Uttara Ashadha",
        },
    },
    {
        label: "Mahatma Gandhi (02 Oct 1869, 07:11 LMT, Porbandar)",
        input: {
            name: "Mahatma Gandhi",
            date: "1869-10-02",
            time: "07:11",
            cityName: "Porbandar",
            lat: 21.6417,
            lng: 69.6293,
            timezone: "+04:39",
        },
        expected: {
            lagnaSign: "Libra",
            sunSign: "Virgo",
            sunNakshatra: "Hasta",
            moonSign: "Cancer",
            moonNakshatra: "Ashlesha",
        },
    },
    {
        label: "Swami Vivekananda (12 Jan 1863, 06:33 LMT, Kolkata)",
        input: {
            name: "Swami Vivekananda",
            date: "1863-01-12",
            time: "06:33",
            cityName: "Kolkata",
            lat: 22.5726,
            lng: 88.3639,
            timezone: "+05:53",
        },
        expected: {
            lagnaSign: "Sagittarius",
            sunSign: "Sagittarius",
            sunNakshatra: "Uttara Ashadha",
            moonSign: "Virgo",
            moonNakshatra: "Hasta",
        },
    },
];

console.log("=== Parashara Pure JS Vedic Calculation Engine Verification ===\n");

const aya1956 = calculateLahiriAyanamsa(new Date("1956-03-21T00:00:00Z"));
const aya2000 = calculateLahiriAyanamsa(new Date("2000-01-01T12:00:00Z"));
const aya2025 = calculateLahiriAyanamsa(new Date("2025-01-01T00:00:00Z"));
console.log(`Ayanamsa 1956-03-21 00:00 UTC: ${formatDms(aya1956).formatted} (${aya1956.toFixed(5)}°)`);
console.log(`Ayanamsa 2000-01-01 12:00 UTC: ${formatDms(aya2000).formatted} (${aya2000.toFixed(5)}°)`);
console.log(`Ayanamsa 2025-01-01 00:00 UTC: ${formatDms(aya2025).formatted} (${aya2025.toFixed(5)}°)\n`);

let passed = 0;
for (const b of benchmarks) {
    const chart = calculateCoreChart(b.input, new Date("2026-12-19T00:00:00Z"));
    const sun = chart.planets.Sun;
    const moon = chart.planets.Moon;

    console.log(`Chart: ${b.label}`);
    console.log(`    UTC: ${chart.utcDate.toISOString()} (${chart.timezoneOffsetFormatted})`);
    console.log(`    Lahiri Ayanamsa: ${chart.ayanamsaFormatted}`);
    console.log(`    Lagna: ${chart.ascendant.rashi.name} ${chart.ascendant.dms.formatted} | ${chart.ascendant.nakshatra.name} P${chart.ascendant.pada} | D9: ${chart.ascendant.d9Rashi.name}`);
    console.log(`    Sun:   ${sun.rashi.name} ${sun.dms.formatted} | ${sun.nakshatra.name} P${sun.pada} | H${sun.house} | D9: ${sun.d9Rashi.name}`);
    console.log(`    Moon:  ${moon.rashi.name} ${moon.dms.formatted} | ${moon.nakshatra.name} P${moon.pada} | H${moon.house} | D9: ${moon.d9Rashi.name}`);
    console.log(`    Birth Dasha Lord: ${chart.dasha.startingLord} (balance ${chart.dasha.balanceYearsAtBirth.toFixed(2)} yrs)`);

    assert.equal(chart.ascendant.rashi.name, b.expected.lagnaSign, `${b.label} Lagna mismatch`);
    assert.equal(sun.rashi.name, b.expected.sunSign, `${b.label} Sun sign mismatch`);
    assert.equal(sun.nakshatra.name, b.expected.sunNakshatra, `${b.label} Sun nakshatra mismatch`);
    assert.equal(moon.rashi.name, b.expected.moonSign, `${b.label} Moon sign mismatch`);
    assert.equal(moon.nakshatra.name, b.expected.moonNakshatra, `${b.label} Moon nakshatra mismatch`);
    console.log("    STATUS: PASS\n");
    passed++;
}

console.log(`All ${passed}/${benchmarks.length} benchmark charts verified successfully!`);
