/**
 * Safely renders **bold** and *italic* inline segments as React nodes
 * without dangerouslySetInnerHTML.
 */
export default function RichText({ text = "", printMode = false }) {
    const segments = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
        <>
            {segments.map((seg, i) => {
                if (seg.startsWith("**") && seg.endsWith("**")) {
                    return (
                        <strong
                            key={i}
                            className={printMode ? "font-semibold text-[#141418]" : "font-semibold text-[#EFECE6]"}
                        >
                            {seg.slice(2, -2)}
                        </strong>
                    );
                }
                if (seg.startsWith("*") && seg.endsWith("*")) {
                    return (
                        <em
                            key={i}
                            className={printMode ? "italic text-[#4A4D58]" : "italic text-[#B5BAC7]"}
                        >
                            {seg.slice(1, -1)}
                        </em>
                    );
                }
                return <span key={i}>{seg}</span>;
            })}
        </>
    );
}
