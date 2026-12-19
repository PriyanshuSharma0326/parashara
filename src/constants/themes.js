export const THEME_MODES = [
    { id: "auto", label: "Auto" },
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" },
];

export const APP_COLOR_FAMILIES = [
    {
        family: "Gold",
        swatches: [
            { id: "gold-light", label: "Champagne", primary: "#DFC07A", light: "#F5E2B3", dark: "#A9843B", textOnAccent: "#0B0C10" },
            { id: "gold", label: "Antique Gold", primary: "#C9A45C", light: "#E6CB8E", dark: "#967432", textOnAccent: "#0B0C10" },
            { id: "gold-deep", label: "Bronze", primary: "#A8813D", light: "#CCA664", dark: "#7A5B22", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Blue",
        swatches: [
            { id: "blue-sky", label: "Sky", primary: "#60A5FA", light: "#93C5FD", dark: "#2563EB", textOnAccent: "#0B0C10" },
            { id: "blue", label: "Cobalt", primary: "#3B82F6", light: "#7DB0FA", dark: "#1D4ED8", textOnAccent: "#FFFFFF" },
            { id: "blue-deep", label: "Indigo", primary: "#4F6BD5", light: "#8197E5", dark: "#3249A8", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Green",
        swatches: [
            { id: "green-mint", label: "Sage", primary: "#5FC296", light: "#90DAB8", dark: "#388E68", textOnAccent: "#0B0C10" },
            { id: "green", label: "Emerald", primary: "#3E9B70", light: "#6BC49A", dark: "#266B4C", textOnAccent: "#FFFFFF" },
            { id: "green-deep", label: "Forest", primary: "#2E7A5A", light: "#56A684", dark: "#1C523B", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Purple",
        swatches: [
            { id: "purple-soft", label: "Lavender", primary: "#A78BFA", light: "#C4B5FD", dark: "#7C3AED", textOnAccent: "#0B0C10" },
            { id: "purple", label: "Amethyst", primary: "#8B6CD9", light: "#B19CEB", dark: "#6346AD", textOnAccent: "#FFFFFF" },
            { id: "purple-deep", label: "Plum", primary: "#6F50A8", light: "#987BC9", dark: "#4E347C", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Red",
        swatches: [
            { id: "red-soft", label: "Coral", primary: "#E57A74", light: "#F2AAA6", dark: "#BA4C46", textOnAccent: "#0B0C10" },
            { id: "red", label: "Crimson", primary: "#CF5852", light: "#E68A85", dark: "#9B3631", textOnAccent: "#FFFFFF" },
            { id: "red-deep", label: "Garnet", primary: "#A33E42", light: "#C96A6E", dark: "#752629", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Pink",
        swatches: [
            { id: "pink-soft", label: "Blush", primary: "#E99AC2", light: "#F4C2DC", dark: "#BF6794", textOnAccent: "#0B0C10" },
            { id: "pink", label: "Rose", primary: "#D470A2", light: "#E8A0C4", dark: "#A34574", textOnAccent: "#FFFFFF" },
            { id: "pink-deep", label: "Berry", primary: "#A64B7A", light: "#CB78A3", dark: "#772E54", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Orange",
        swatches: [
            { id: "orange-soft", label: "Apricot", primary: "#F0A868", light: "#F7C89E", dark: "#C27939", textOnAccent: "#0B0C10" },
            { id: "orange", label: "Saffron", primary: "#DE863C", light: "#EEAF78", dark: "#A85B1C", textOnAccent: "#0B0C10" },
            { id: "orange-deep", label: "Terracotta", primary: "#B8602D", light: "#DA8A5A", dark: "#844019", textOnAccent: "#FFFFFF" },
        ],
    },
    {
        family: "Brown",
        swatches: [
            { id: "brown-soft", label: "Sand", primary: "#C8AA8C", light: "#DFCBB7", dark: "#96785C", textOnAccent: "#0B0C10" },
            { id: "brown", label: "Walnut", primary: "#A58160", light: "#C8AA8C", dark: "#75553B", textOnAccent: "#FFFFFF" },
            { id: "brown-deep", label: "Espresso", primary: "#7D5D43", light: "#A6866C", dark: "#543B27", textOnAccent: "#FFFFFF" },
        ],
    },
];

export const DEFAULT_THEME_SETTINGS = {
    mode: "dark",
    accentId: "gold",
};

export function findAccentSwatch(accentId) {
    for (const group of APP_COLOR_FAMILIES) {
        const match = group.swatches.find((s) => s.id === accentId);
        if (match) return { ...match, family: group.family };
    }
    return { ...APP_COLOR_FAMILIES[0].swatches[1], family: "Gold" };
}

export function resolveEffectiveMode(mode) {
    if (mode === "light" || mode === "dark") return mode;
    if (typeof window !== "undefined" && window.matchMedia) {
        return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    return "dark";
}

export function applyThemeToDocument(themeSettings) {
    if (typeof document === "undefined") return;
    const settings = themeSettings ?? DEFAULT_THEME_SETTINGS;
    const effective = resolveEffectiveMode(settings.mode);
    const swatch = findAccentSwatch(settings.accentId);
    const root = document.documentElement;

    root.dataset.theme = effective;
    root.classList.toggle("dark", effective === "dark");
    root.classList.toggle("light", effective === "light");

    root.style.setProperty("--accent", swatch.primary);
    root.style.setProperty("--accent-light", swatch.light);
    root.style.setProperty("--accent-dark", swatch.dark);
    root.style.setProperty("--accent-contrast", swatch.textOnAccent);
    root.style.setProperty("--accent-soft", `${swatch.primary}20`);
    root.style.setProperty("--accent-soft-strong", `${swatch.primary}30`);
    root.style.setProperty("--accent-border", `${swatch.primary}66`);
}
