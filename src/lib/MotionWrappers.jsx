import { motion, useReducedMotion } from "motion/react";

export function SectionWrapper({ children, className = "", delay = 0, duration = 0.5 }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            className={className}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : duration, ease: "easeOut", delay }}
        >
            {children}
        </motion.div>
    );
}

export function CardWrapper({ children, className = "", delay = 0, duration = 0.35 }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            className={className}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : duration, ease: "easeOut", delay }}
            viewport={{ once: true, amount: 0.05 }}
        >
            {children}
        </motion.div>
    );
}

export function TabPanelWrapper({ children, panelKey, className = "" }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            key={panelKey}
            className={className}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: "easeOut" }}
        >
            {children}
        </motion.div>
    );
}
