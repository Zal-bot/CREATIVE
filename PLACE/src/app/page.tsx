"use client"; // Mark this page as a Client Component

import InformationalSection from '@/components/InformationalSection';
import Footer from '@/components/Footer';
import { BeamsBackground } from "@/components/ui/BeamsBackground";
import { motion } from "@/lib/motion";
import { Circle } from "lucide-react";
import HowItWorksSection from "@/components/HowItWorksSection";
import CallToActionSection from "@/components/CallToActionSection";

// Default text values extracted from the original HeroSection
const heroBadge = "Creative Connect";
const heroTitle = "Create Connect Collaborate"; // The h1 was uppercase and seemed to derive from "Create. Connect. Collaborate."
const heroSubheadline = "Empowering Digital Collaboration";
const heroDescription = 
    "The ultimate platform for creators and editors to team up, share projects, and bring ideas to life. Effortlessly post jobs, discover talent, and manage your creative workflow—all in one place.";

const fadeUpVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 1,
      delay: 0.5 + i * 0.2, // Base delay for items within BeamsBackground
      ease: [0.25, 0.4, 0.25, 1],
    },
  }),
};

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <BeamsBackground intensity="strong" className="flex-1 w-full flex flex-col">
        <div className="flex flex-col items-center justify-center text-center px-4 py-16 md:py-24 lg:py-32">
          <motion.div
            custom={0}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] mb-8 md:mb-12"
          >
            <Circle className="h-2 w-2 fill-rose-500/80" />
            <span className="text-sm text-white/60 tracking-wide">
              {heroBadge}
            </span>
          </motion.div>

          <motion.h1
            custom={1}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="uppercase text-center text-4xl sm:text-6xl md:text-8xl font-semibold text-white tracking-tighter mb-2 md:mb-4"
          >
            {heroTitle}
          </motion.h1>

          <motion.div
            custom={2}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="text-center text-base sm:text-lg md:text-xl text-white/70 tracking-tighter mb-6 md:mb-8"
          >
            {heroSubheadline}
          </motion.div>

          <motion.p
            custom={3}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="text-base sm:text-lg md:text-xl text-white/70 tracking-tighter max-w-xl mx-auto px-4"
          >
            {heroDescription}
          </motion.p>
        </div>
        
        <InformationalSection />

        <HowItWorksSection />
        
        <div className="mt-auto">
          {/* Footer is inside BeamsBackground currently, consider moving it out if CTA is full width */}
        </div>
      </BeamsBackground>

      {/* Call to Action Section - Added Here, outside of BeamsBackground */}
      <CallToActionSection />

      {/* Footer should ideally be at the very end of the page body */}
      {/* Moving Footer out of BeamsBackground and after CTA */}
      <Footer />
    </div>
  );
} 