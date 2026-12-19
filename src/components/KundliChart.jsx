import { RASHIS } from "@/constants/constants";

const NORTH_HOUSE_LAYOUT = {
    1: { cx: 200, cy: 100, signX: 200, signY: 162, maxCols: 2 },
    2: { cx: 100, cy: 40, signX: 100, signY: 79, maxCols: 2 },
    3: { cx: 36, cy: 100, signX: 78, signY: 104, maxCols: 1 },
    4: { cx: 100, cy: 200, signX: 162, signY: 204, maxCols: 2 },
    5: { cx: 36, cy: 300, signX: 78, signY: 304, maxCols: 1 },
    6: { cx: 100, cy: 362, signX: 100, signY: 328, maxCols: 2 },
    7: { cx: 200, cy: 302, signX: 200, signY: 244, maxCols: 2 },
    8: { cx: 300, cy: 362, signX: 300, signY: 328, maxCols: 2 },
    9: { cx: 364, cy: 300, signX: 322, signY: 304, maxCols: 1 },
    10: { cx: 300, cy: 200, signX: 238, signY: 204, maxCols: 2 },
    11: { cx: 364, cy: 100, signX: 322, signY: 104, maxCols: 1 },
    12: { cx: 300, cy: 40, signX: 300, signY: 79, maxCols: 2 },
};

const SOUTH_SIGN_CELLS = [
    { signIndex: 11, col: 0, row: 0 },
    { signIndex: 0, col: 1, row: 0 },
    { signIndex: 1, col: 2, row: 0 },
    { signIndex: 2, col: 3, row: 0 },
    { signIndex: 3, col: 3, row: 1 },
    { signIndex: 4, col: 3, row: 2 },
    { signIndex: 5, col: 3, row: 3 },
    { signIndex: 6, col: 2, row: 3 },
    { signIndex: 7, col: 1, row: 3 },
    { signIndex: 8, col: 0, row: 3 },
    { signIndex: 9, col: 0, row: 2 },
    { signIndex: 10, col: 0, row: 1 },
];

function formatToken(item) {
    if (item.id === "Lagna") return "As";
    const flags = [];
    if (item.isRetrograde && item.id !== "Rahu" && item.id !== "Ketu") flags.push("R");
    if (item.isCombust) flags.push("c");
    if (item.isVargottama) flags.push("v");
    return `${item.shortCode}${flags.length > 0 ? `(${flags.join("")})` : ""}`;
}

export default function KundliChart({
    placements,
    lagnaSignIndex,
    style = "north",
    chartType = "D1",
    printMode = false,
    className = "",
}) {
    const palette = printMode
        ? {
              bg: "#FFFFFF",
              innerTint: "#FAF7F0",
              border: "#7A5B22",
              line: "#B89D68",
              signText: "#6E582C",
              planetText: "#141418",
              lagnaText: "#7A5B22",
              degText: "#555864",
              centerTitle: "#141418",
              centerSub: "#5A5D68",
              badgeBg: "#F3ECD8",
          }
        : {
              bg: "var(--surface-input)",
              innerTint: "var(--surface-card)",
              border: "var(--accent)",
              line: "var(--accent-border)",
              signText: "var(--accent-dark)",
              planetText: "var(--text-primary)",
              lagnaText: "var(--accent)",
              degText: "var(--text-muted)",
              centerTitle: "var(--text-primary)",
              centerSub: "var(--text-muted)",
              badgeBg: "var(--accent-soft)",
          };

    const title = chartType === "D1" ? "D1 · Rashi" : "D9 · Navamsha";
    const subtitle = `${RASHIS[lagnaSignIndex].name} (${RASHIS[lagnaSignIndex].sanskrit})`;

    if (style === "south") {
        const bySign = {};
        for (const item of placements) {
            if (!bySign[item.rashiIndex]) bySign[item.rashiIndex] = [];
            bySign[item.rashiIndex].push(item);
        }

        return (
            <svg
                viewBox="0 0 400 400"
                className={`w-full h-auto select-none ${className}`}
                role="img"
                aria-label={`${title} South Indian Vedic chart`}
            >
                <rect
                    x="2"
                    y="2"
                    width="396"
                    height="396"
                    rx="6"
                    fill={palette.bg}
                    stroke={palette.border}
                    strokeWidth="2"
                />

                {/* Center info box */}
                <rect
                    x="100"
                    y="100"
                    width="200"
                    height="200"
                    fill={palette.innerTint}
                    stroke={palette.line}
                    strokeWidth="1.2"
                />
                <text
                    x="200"
                    y="186"
                    textAnchor="middle"
                    fill={palette.centerTitle}
                    fontFamily="Cormorant Garamond, Georgia, serif"
                    fontSize="24"
                    fontWeight="600"
                >
                    {title}
                </text>
                <text
                    x="200"
                    y="212"
                    textAnchor="middle"
                    fill={palette.signText}
                    fontFamily="Inter, sans-serif"
                    fontSize="12"
                    fontWeight="500"
                >
                    {subtitle}
                </text>
                <text
                    x="200"
                    y="232"
                    textAnchor="middle"
                    fill={palette.centerSub}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                >
                    South Indian · Lahiri
                </text>

                {SOUTH_SIGN_CELLS.map(({ signIndex, col, row }) => {
                    const x = col * 100;
                    const y = row * 100;
                    const items = bySign[signIndex] ?? [];
                    const isLagna = signIndex === lagnaSignIndex;
                    const houseNum = ((signIndex - lagnaSignIndex + 12) % 12) + 1;

                    return (
                        <g key={signIndex}>
                            <rect
                                x={x}
                                y={y}
                                width="100"
                                height="100"
                                fill={isLagna ? palette.badgeBg : "transparent"}
                                stroke={palette.line}
                                strokeWidth="1.2"
                            />
                            {isLagna && (
                                <line
                                    x1={x}
                                    y1={y + 16}
                                    x2={x + 16}
                                    y2={y}
                                    stroke={palette.border}
                                    strokeWidth="1.5"
                                />
                            )}
                            <text
                                x={isLagna ? x + 15 : x + 8}
                                y={y + 17}
                                fill={palette.signText}
                                fontFamily="JetBrains Mono, monospace"
                                fontSize="9.5"
                                fontWeight="600"
                            >
                                {RASHIS[signIndex].short}
                            </text>
                            <text
                                x={x + 92}
                                y={y + 16}
                                textAnchor="end"
                                fill={palette.degText}
                                fontFamily="JetBrains Mono, monospace"
                                fontSize="9"
                            >
                                H{houseNum}
                            </text>

                            {items.map((item, idx) => {
                                const perRow = 2;
                                const pCol = idx % perRow;
                                const pRow = Math.floor(idx / perRow);
                                const tx = items.length === 1 ? x + 50 : x + 28 + pCol * 44;
                                const ty = y + 40 + pRow * 20;
                                return (
                                    <text
                                        key={item.id}
                                        x={tx}
                                        y={ty}
                                        textAnchor="middle"
                                        fill={item.id === "Lagna" ? palette.lagnaText : palette.planetText}
                                        fontFamily="JetBrains Mono, monospace"
                                        fontSize={items.length > 4 ? "10.5" : "11.5"}
                                        fontWeight={item.id === "Lagna" ? "700" : "500"}
                                    >
                                        {formatToken(item)}
                                    </text>
                                );
                            })}
                        </g>
                    );
                })}
            </svg>
        );
    }

    // North Indian (Diamond) Layout
    const byHouse = {};
    for (const item of placements) {
        if (!byHouse[item.house]) byHouse[item.house] = [];
        byHouse[item.house].push(item);
    }

    return (
        <svg
            viewBox="0 0 400 400"
            className={`w-full h-auto select-none ${className}`}
            role="img"
            aria-label={`${title} North Indian Diamond Vedic chart`}
        >
            <rect
                x="2"
                y="2"
                width="396"
                height="396"
                rx="6"
                fill={palette.bg}
                stroke={palette.border}
                strokeWidth="2"
            />

            {/* House 1 highlight polygon */}
            <polygon
                points="200,2 300,100 200,200 100,100"
                fill={palette.badgeBg}
                stroke="none"
            />

            {/* Diagonals */}
            <line x1="2" y1="2" x2="398" y2="398" stroke={palette.line} strokeWidth="1.25" />
            <line x1="398" y1="2" x2="2" y2="398" stroke={palette.line} strokeWidth="1.25" />

            {/* Inner diamond */}
            <polygon
                points="200,2 398,200 200,398 2,200"
                fill="none"
                stroke={palette.border}
                strokeWidth="1.4"
            />

            {/* Render each house (1..12) */}
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((house) => {
                const layout = NORTH_HOUSE_LAYOUT[house];
                const signIndex = (lagnaSignIndex + house - 1) % 12;
                const signNumber = signIndex + 1;
                const items = byHouse[house] ?? [];
                const cols = items.length <= 1 ? 1 : layout.maxCols;
                const totalRows = Math.ceil(items.length / cols);

                return (
                    <g key={house}>
                        {/* Zodiac sign number (1=Ar .. 12=Pi) */}
                        <text
                            x={layout.signX}
                            y={layout.signY}
                            textAnchor="middle"
                            fill={palette.signText}
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight="600"
                        >
                            {signNumber}
                        </text>

                        {items.map((item, i) => {
                            const r = Math.floor(i / cols);
                            const c = i % cols;
                            const itemsInThisRow = Math.min(cols, items.length - r * cols);
                            const colGap = 40;
                            const rowGap = items.length >= 4 ? 14.5 : 17;
                            const offsetX = (c - (itemsInThisRow - 1) / 2) * colGap;
                            const offsetY = (r - (totalRows - 1) / 2) * rowGap;
                            const token = formatToken(item);

                            return (
                                <text
                                    key={item.id}
                                    x={layout.cx + offsetX}
                                    y={layout.cy + offsetY + 4}
                                    textAnchor="middle"
                                    fill={item.id === "Lagna" ? palette.lagnaText : palette.planetText}
                                    fontFamily="JetBrains Mono, monospace"
                                    fontSize={token.length > 4 ? "10" : items.length >= 4 ? "10.5" : "12"}
                                    fontWeight={item.id === "Lagna" ? "700" : "500"}
                                >
                                    {token}
                                </text>
                            );
                        })}
                    </g>
                );
            })}
        </svg>
    );
}
