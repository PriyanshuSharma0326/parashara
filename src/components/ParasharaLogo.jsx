export default function ParasharaLogo({ className = "h-8 w-8" }) {
    return (
        <img
            src="/parashara-logo.png"
            alt="Parashara"
            className={`inline-block shrink-0 object-contain select-none ${className}`}
            draggable={false}
        />
    );
}
