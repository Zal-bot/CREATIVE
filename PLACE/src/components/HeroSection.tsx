"use client";

import { motion } from "framer-motion";
import { Circle } from "lucide-react";
import { cn } from "@/lib/utils";

// ElegantShape: Animated geometric background shape
function ElegantShape({
    className,
    delay = 0,
    width = 400,
    height = 100,
    rotate = 0,
    gradient = "from-white/[0.08]",
}: {
    className?: string;
    delay?: number;
    width?: number;
    height?: number;
    rotate?: number;
    gradient?: string;
}) {
    return (
        <motion.div
            initial={{
                opacity: 0,
                y: -150,
                rotate: rotate - 15,
            }}
            animate={{
                opacity: 1,
                y: 0,
                rotate: rotate,
            }}
            transition={{
                duration: 2.4,
                delay,
                ease: [0.23, 0.86, 0.39, 0.96],
                opacity: { duration: 1.2 },
            }}
            className={cn("absolute", className)}
        >
            <motion.div
                animate={{ y: [0, 15, 0] }}
                transition={{
                    duration: 12,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                }}
                style={{ width, height }}
                className="relative"
            >
                <div
                    className={cn(
                        "absolute inset-0 rounded-full",
                        "bg-gradient-to-r to-transparent",
                        gradient,
                        "backdrop-blur-[2px] border-2 border-white/[0.15] dark:border-white/[0.08]",
                        "shadow-[0_8px_32px_0_rgba(255,255,255,0.1)]",
                        "after:absolute after:inset-0 after:rounded-full",
                        "after:bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.2),transparent_70%)]"
                    )}
                />
            </motion.div>
        </motion.div>
    );
}

// HeroGeometric: Tailored hero section for your landing page
const HeroSection = ({
    badge = "Creative Connect",
    title1 = "Create. Connect. Collaborate.",
    title2 = "Empowering Digital Collaboration",
    description = "The ultimate platform for creators and editors to team up, share projects, and bring ideas to life. Effortlessly post jobs, discover talent, and manage your creative workflow—all in one place.",
}: {
    badge?: string;
    title1?: string;
    title2?: string;
    description?: string;
}) => {
    const fadeUpVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: (i: number) => ({
            opacity: 1,
            y: 0,
            transition: {
                duration: 1,
                delay: 0.5 + i * 0.2,
                ease: [0.25, 0.4, 0.25, 1],
            },
        }),
    };

    return (
        <div className="relative min-h-[80vh] w-full flex items-center justify-center overflow-hidden bg-[#030303] dark:bg-gray-950">
            {/* Subtle background gradients and animated shapes */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/[0.05] via-transparent to-rose-500/[0.05] blur-3xl" />
            <div className="absolute inset-0 overflow-hidden">
                <ElegantShape delay={0.3} width={600} height={140} rotate={12} gradient="from-indigo-500/[0.15]" className="left-[-10%] md:left-[-5%] top-[15%] md:top-[20%]" />
                <ElegantShape delay={0.5} width={500} height={120} rotate={-15} gradient="from-rose-500/[0.15]" className="right-[-5%] md:right-[0%] top-[70%] md:top-[75%]" />
                <ElegantShape delay={0.4} width={300} height={80} rotate={-8} gradient="from-violet-500/[0.15]" className="left-[5%] md:left-[10%] bottom-[5%] md:bottom-[10%]" />
                <ElegantShape delay={0.6} width={200} height={60} rotate={20} gradient="from-amber-500/[0.15]" className="right-[15%] md:right-[20%] top-[10%] md:top-[15%]" />
                <ElegantShape delay={0.7} width={150} height={40} rotate={-25} gradient="from-cyan-500/[0.15]" className="left-[20%] md:left-[25%] top-[5%] md:top-[10%]" />
            </div>

            {/* Main hero content */}
            <div className="relative z-10 w-full px-4 md:px-6 flex flex-col items-center justify-center">
                <div className="max-w-3xl mx-auto text-center">
        {/* Badge */}
                    <motion.div
                        custom={0}
                        variants={fadeUpVariants}
                        initial="hidden"
                        animate="visible"
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] mb-8 md:mb-12"
                    >
                        <Circle className="h-2 w-2 fill-rose-500/80" />
                        <span className="text-sm text-white/60 tracking-wide">
                            {badge}
          </span>
                    </motion.div>

                    {/* Title & Subheadline */}
                    <motion.div
                        custom={1}
                        variants={fadeUpVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        {/* 
                          Main Tagline:
                          - 'uppercase': ensures all letters are uppercase for emphasis and brand consistency
                          - 'text-center': centers the text horizontally
                          - 'text-4xl sm:text-6xl md:text-8xl': responsive font sizes for visual impact
                          - 'font-bold': strong weight for prominence
                          - 'mb-2 md:mb-4': spacing below tagline for separation from subheadline
                          - 'tracking-tight': tight letter spacing for a modern look
                          - 'bg-clip-text text-transparent': enables gradient text
                          - 'bg-gradient-to-r from-purple-500/90 via-pink-400/80 to-pink-500/90': subtle, brand-inspired gradient (matches logout button, but lighter for hero headline)
                          - 'dark:from-purple-400 dark:via-pink-500 dark:to-pink-400': ensures good contrast in dark mode
                          - No <br /> or line breaks: tagline is a single line
                        */}
                        <h1 className="uppercase text-center text-4xl sm:text-6xl md:text-8xl font-bold mb-2 md:mb-4 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-500/90 via-pink-400/80 to-pink-500/90 dark:from-purple-400 dark:via-pink-500 dark:to-pink-400">
                            create connect collaborate
                        </h1>
                        {/*
                          Subheadline:
                          - Placed directly below the tagline
                          - 'text-center': aligns with tagline
                          - 'text-base sm:text-lg md:text-xl': smaller than tagline, but still readable on all devices
                          - 'text-gray-400 dark:text-gray-300': subtle but readable in both modes
                          - 'mb-6 md:mb-8': spacing below for separation from description
                          - Responsive: tested on mobile, tablet, desktop
                        */}
                        <div className="text-center text-base sm:text-lg md:text-xl text-gray-400 dark:text-gray-300 mb-6 md:mb-8">
                            empowering digital collaboration
        </div>
                    </motion.div>

                    {/* Description */}
                    <motion.div
                        custom={2}
                        variants={fadeUpVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        <p className="text-base sm:text-lg md:text-xl text-white/70 dark:text-gray-300 mb-8 leading-relaxed font-light tracking-wide max-w-xl mx-auto px-4">
                            {description}
                        </p>
                    </motion.div>
      </div>
            </div>

            {/* Foreground overlay for subtle fade */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-transparent to-[#030303]/80 dark:from-gray-950 dark:to-gray-950/80 pointer-events-none" />
        </div>
);
};

export default HeroSection; 