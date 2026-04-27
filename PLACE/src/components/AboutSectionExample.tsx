"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useId } from "react";

interface AboutSectionProps {
  tag: string;
  heading: string;
  paragraphs: string[];
  features: string[];
  ctaText: string;
  ctaUrl: string;
  imageSrc: string;
  quote: {
    text: string;
    author?: string;
  };
}

const DotPattern = ({
  width = 24,
  height = 24,
  x = 0,
  y = 0,
  cx = 1,
  cy = 0.5,
  cr = 0.5,
  className,
  ...props
}: {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  cx?: number;
  cy?: number;
  cr?: number;
  className?: string;
  [key: string]: any;
}) => {
  const id = useId();

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full fill-slate-500/50 md:fill-slate-500/70 ${className}`}
      {...props}
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          patternContentUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
          <circle id="pattern-circle" cx={cx} cy={cy} r={cr} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
    </svg>
  );
};

const AboutSection: React.FC<AboutSectionProps> = ({
  tag,
  heading,
  paragraphs,
  features,
  ctaText,
  ctaUrl,
  imageSrc,
  quote,
}) => {
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" } },
  };

  return (
    <section className="w-full py-20 lg:py-40 bg-background dark:bg-gray-950">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {/* Left Column: Content */}
          <motion.div 
            className="flex flex-col gap-6"
            variants={itemVariants}
          >
            <Badge className="w-fit">{tag}</Badge>
            
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tighter text-foreground dark:text-gray-100">
              {heading}
            </h2>
            
            <div className="space-y-4">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="text-muted-foreground text-lg dark:text-gray-300">
                  {paragraph}
                </p>
              ))}
            </div>
            
            <ul className="space-y-3 mt-2">
              {features.map((feature, index) => (
                <li key={index} className="flex items-center gap-3">
                  <div className="flex-shrink-0 h-6 w-6 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                    <Check className="h-4 w-4 text-primary dark:text-primary-300" />
                  </div>
                  <span className="text-foreground dark:text-gray-100">{feature}</span>
                </li>
              ))}
            </ul>
            
            <div className="mt-4">
              <Button className="px-6">
                <a href={ctaUrl} className="w-full h-full block">{ctaText}</a>
              </Button>
            </div>
          </motion.div>
          
          {/* Right Column: Image with Quote */}
          <motion.div 
            className="relative"
            variants={itemVariants}
          >
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-indigo-500 to-blue-500 dark:from-indigo-900 dark:to-blue-900 p-1">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden">
                <img 
                  src={imageSrc} 
                  alt="About us" 
                  className="object-cover w-full h-full"
                />
              </div>
              
              {/* Quote Box */}
              <div className="absolute -bottom-10 -right-10 md:-bottom-12 md:-right-12 max-w-[280px] md:max-w-[320px] bg-background dark:bg-gray-900 border border-border dark:border-gray-700 rounded-lg p-6 shadow-lg">
                <div className="relative">
                  <DotPattern width={5} height={5} className="opacity-20" />
                  
                  <div className="relative z-10">
                    <p className="text-foreground dark:text-gray-100 font-medium italic mb-4">"{quote.text}"</p>
                    {quote.author && (
                      <p className="text-muted-foreground text-sm dark:text-gray-400">{quote.author}</p>
                    )}
                  </div>
                  
                  <div className="absolute -left-1.5 -top-1.5 h-3 w-3 bg-primary dark:bg-primary-700" />
                  <div className="absolute -bottom-1.5 -left-1.5 h-3 w-3 bg-primary dark:bg-primary-700" />
                  <div className="absolute -right-1.5 -top-1.5 h-3 w-3 bg-primary dark:bg-primary-700" />
                  <div className="absolute -bottom-1.5 -right-1.5 h-3 w-3 bg-primary dark:bg-primary-700" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

// Example usage
const AboutSectionExample = () => {
  const aboutData: AboutSectionProps = {
    tag: "About Us",
    heading: "Building the future of digital experiences",
    paragraphs: [
      "We're a team of passionate designers and developers creating exceptional digital experiences that blend innovation with usability.",
      "Our approach combines cutting-edge technology with human-centered design principles to deliver solutions that truly make a difference."
    ],
    features: [
      "User-centered design approach",
      "Responsive and accessible interfaces",
      "Performance-optimized solutions",
      "Continuous support and maintenance"
    ],
    ctaText: "Get in Touch",
    ctaUrl: "/contact",
    imageSrc: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1470&q=80",
    quote: {
      text: "Design is not just what it looks like and feels like. Design is how it works.",
      author: "Steve Jobs"
    }
  };

  return <AboutSection {...aboutData} />;
};

export default AboutSectionExample; 