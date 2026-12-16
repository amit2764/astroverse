// The AstroVerse mark, drawn as one inline SVG so it stays crisp at any size and
// prints on Paper and Night alike. Single colour, no gradient, no raster.
//
// Two levels of detail from the same drawing. At 30px and up it is the full
// engraving: the astrolabe ring with its degree ticks, the broken orbit arcs
// with their small bodies, and the faceted star. Below that the finest marks
// would only grey together, so the same crescent, ring and star are drawn with
// the ticks and orbits removed and a heavier line.

const INK = "#7A4E24";

const FULL_TICKS = (
    <g stroke={INK} strokeWidth="0.7" strokeLinecap="round">
<line x1="91.24" y1="53.61" x2="93.83" y2="53.83" />
        <line x1="90.77" y1="57.19" x2="93.33" y2="57.64" />
        <line x1="89.99" y1="60.72" x2="92.5" y2="61.39" />
        <line x1="88.9" y1="64.16" x2="91.35" y2="65.05" />
        <line x1="87.52" y1="67.5" x2="89.88" y2="68.6" />
        <line x1="83.91" y1="73.75" x2="86.04" y2="75.24" />
        <line x1="81.71" y1="76.61" x2="83.71" y2="78.28" />
        <line x1="79.27" y1="79.27" x2="81.11" y2="81.11" />
        <line x1="76.61" y1="81.71" x2="78.28" y2="83.71" />
        <line x1="73.75" y1="83.91" x2="75.24" y2="86.04" />
        <line x1="67.5" y1="87.52" x2="68.6" y2="89.88" />
        <line x1="64.16" y1="88.9" x2="65.05" y2="91.35" />
        <line x1="60.72" y1="89.99" x2="61.39" y2="92.5" />
        <line x1="57.19" y1="90.77" x2="57.64" y2="93.33" />
        <line x1="53.61" y1="91.24" x2="53.83" y2="93.83" />
        <line x1="46.39" y1="91.24" x2="46.17" y2="93.83" />
        <line x1="42.81" y1="90.77" x2="42.36" y2="93.33" />
        <line x1="39.28" y1="89.99" x2="38.61" y2="92.5" />
        <line x1="35.84" y1="88.9" x2="34.95" y2="91.35" />
        <line x1="32.5" y1="87.52" x2="31.4" y2="89.88" />
        <line x1="26.25" y1="83.91" x2="24.76" y2="86.04" />
        <line x1="23.39" y1="81.71" x2="21.72" y2="83.71" />
        <line x1="20.73" y1="79.27" x2="18.89" y2="81.11" />
        <line x1="18.29" y1="76.61" x2="16.29" y2="78.28" />
        <line x1="16.09" y1="73.75" x2="13.96" y2="75.24" />
        <line x1="12.48" y1="67.5" x2="10.12" y2="68.6" />
        <line x1="11.1" y1="64.16" x2="8.65" y2="65.05" />
        <line x1="10.01" y1="60.72" x2="7.5" y2="61.39" />
        <line x1="9.23" y1="57.19" x2="6.67" y2="57.64" />
        <line x1="8.76" y1="53.61" x2="6.17" y2="53.83" />
        <line x1="8.76" y1="46.39" x2="6.17" y2="46.17" />
        <line x1="9.23" y1="42.81" x2="6.67" y2="42.36" />
        <line x1="10.01" y1="39.28" x2="7.5" y2="38.61" />
        <line x1="11.1" y1="35.84" x2="8.65" y2="34.95" />
        <line x1="12.48" y1="32.5" x2="10.12" y2="31.4" />
        <line x1="16.09" y1="26.25" x2="13.96" y2="24.76" />
        <line x1="18.29" y1="23.39" x2="16.29" y2="21.72" />
        <line x1="20.73" y1="20.73" x2="18.89" y2="18.89" />
        <line x1="23.39" y1="18.29" x2="21.72" y2="16.29" />
        <line x1="26.25" y1="16.09" x2="24.76" y2="13.96" />
        <line x1="32.5" y1="12.48" x2="31.4" y2="10.12" />
        <line x1="35.84" y1="11.1" x2="34.95" y2="8.65" />
        <line x1="39.28" y1="10.01" x2="38.61" y2="7.5" />
        <line x1="42.81" y1="9.23" x2="42.36" y2="6.67" />
        <line x1="46.39" y1="8.76" x2="46.17" y2="6.17" />
        <line x1="53.61" y1="8.76" x2="53.83" y2="6.17" />
        <line x1="57.19" y1="9.23" x2="57.64" y2="6.67" />
        <line x1="60.72" y1="10.01" x2="61.39" y2="7.5" />
        <line x1="64.16" y1="11.1" x2="65.05" y2="8.65" />
        <line x1="67.5" y1="12.48" x2="68.6" y2="10.12" />
        <line x1="73.75" y1="16.09" x2="75.24" y2="13.96" />
        <line x1="76.61" y1="18.29" x2="78.28" y2="16.29" />
        <line x1="79.27" y1="20.73" x2="81.11" y2="18.89" />
        <line x1="81.71" y1="23.39" x2="83.71" y2="21.72" />
        <line x1="83.91" y1="26.25" x2="86.04" y2="24.76" />
        <line x1="87.52" y1="32.5" x2="89.88" y2="31.4" />
        <line x1="88.9" y1="35.84" x2="91.35" y2="34.95" />
        <line x1="89.99" y1="39.28" x2="92.5" y2="38.61" />
        <line x1="90.77" y1="42.81" x2="93.33" y2="42.36" />
        <line x1="91.24" y1="46.39" x2="93.83" y2="46.17" />
    </g>
);

const FULL_MAJOR = (
    <g stroke={INK} strokeWidth="1.2" strokeLinecap="round">
<line x1="88.2" y1="50" x2="94" y2="50" />
        <line x1="83.08" y1="69.1" x2="88.11" y2="72" />
        <line x1="69.1" y1="83.08" x2="72" y2="88.11" />
        <line x1="50" y1="88.2" x2="50" y2="94" />
        <line x1="30.9" y1="83.08" x2="28" y2="88.11" />
        <line x1="16.92" y1="69.1" x2="11.89" y2="72" />
        <line x1="11.8" y1="50" x2="6" y2="50" />
        <line x1="16.92" y1="30.9" x2="11.89" y2="28" />
        <line x1="30.9" y1="16.92" x2="28" y2="11.89" />
        <line x1="50" y1="11.8" x2="50" y2="6" />
        <line x1="69.1" y1="16.92" x2="72" y2="11.89" />
        <line x1="83.08" y1="30.9" x2="88.11" y2="28" />
    </g>
);

const FULL_ORBITS = (
    <g stroke={INK} strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M 70.87 7.22 A 47.6 47.6 0 0 1 95.27 64.71" strokeDasharray="4 5" />
        <path d="M 45.02 97.34 A 47.6 47.6 0 0 1 7.97 72.35" strokeDasharray="4 5" />
        <path d="M 4.24 36.88 A 47.6 47.6 0 0 1 48.34 2.43" strokeDasharray="4 5" />
    </g>
);

const FULL_DOTS = (
    <g stroke={INK} strokeWidth="1.3" fill="none">
<circle cx="97.48" cy="53.32" r="2.3" />
        <circle cx="18.15" cy="85.37" r="2.3" />
        <circle cx="26.2" cy="8.78" r="2.3" />
        <circle cx="10.54" cy="23.38" r="2.3" />
    </g>
);

const FULL_CROSS = (
    <g stroke={INK} strokeWidth="1" strokeLinecap="round" opacity="0.9">
<line x1="74.15" y1="71.75" x2="86.79" y2="83.12" />
        <line x1="29.99" y1="75.61" x2="19.52" y2="89.01" />
        <line x1="29.99" y1="24.39" x2="19.52" y2="10.99" />
        <line x1="75.61" y1="29.99" x2="89.01" y2="19.52" />
    </g>
);

const SIMPLE_TICKS = (
    <g stroke={INK} strokeWidth="3" strokeLinecap="round">
<line x1="85.6" y1="50" x2="94" y2="50" />
        <line x1="50" y1="85.6" x2="50" y2="94" />
        <line x1="14.4" y1="50" x2="6" y2="50" />
        <line x1="50" y1="14.4" x2="50" y2="6" />
    </g>
);

const CRESCENT = "M 61.6 18.04 A 34 34 0 1 0 61.6 81.96 A 32 32 0 0 1 61.6 18.04 Z";
const STAR = "50,32.4 52.14,44.83 62.45,37.55 55.17,47.86 67.6,50 55.17,52.14 62.45,62.45 52.14,55.17 50,67.6 47.86,55.17 37.55,62.45 44.83,52.14 32.4,50 44.83,47.86 37.55,37.55 47.86,44.83";

const FULL_SPOKES = (
    <g stroke={INK} strokeWidth="0.9" strokeLinecap="round">
<line x1="50" y1="46.4" x2="50" y2="33" />
        <line x1="52.55" y1="47.45" x2="62.02" y2="37.98" />
        <line x1="53.6" y1="50" x2="67" y2="50" />
        <line x1="52.55" y1="52.55" x2="62.02" y2="62.02" />
        <line x1="50" y1="53.6" x2="50" y2="67" />
        <line x1="47.45" y1="52.55" x2="37.98" y2="62.02" />
        <line x1="46.4" y1="50" x2="33" y2="50" />
        <line x1="47.45" y1="47.45" x2="37.98" y2="37.98" />
    </g>
);

export default function AstroLogo({
    size = 32,
    detail = "auto",
    className = "",
    title,
}: {
    size?: number;
    detail?: "auto" | "full" | "simple";
    className?: string;
    title?: string;
}) {
    const simple = detail === "simple" || (detail === "auto" && size <= 30);
    return (
        <svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            role={title ? "img" : "presentation"}
            aria-label={title}
            aria-hidden={title ? undefined : true}
            focusable="false"
            className={className}
        >
            {simple ? (
                <>
                    {SIMPLE_TICKS}
                    <circle cx="50" cy="50" r="44" stroke={INK} strokeWidth="3.4" fill="none" />
                    <path d={CRESCENT} fill={INK} />
                    <polygon points={STAR} fill={INK} />
                </>
            ) : (
                <>
                    {FULL_ORBITS}
                    {FULL_DOTS}
                    {FULL_CROSS}
                    <circle cx="50" cy="50" r="44" stroke={INK} strokeWidth="1.5" fill="none" />
                    {FULL_TICKS}
                    {FULL_MAJOR}
                    <circle cx="50" cy="50" r="30" stroke={INK} strokeWidth="1.1" fill="none" />
                    <path d={CRESCENT} fill={INK} />
                    <polygon points={STAR} fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
                    {FULL_SPOKES}
                    <circle cx="50" cy="50" r="2.6" stroke={INK} strokeWidth="1.3" fill="none" />
                </>
            )}
        </svg>
    );
}
