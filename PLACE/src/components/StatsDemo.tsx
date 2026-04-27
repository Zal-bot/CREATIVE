"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useSpring, useTransform, SpringOptions } from "framer-motion";
import { cn } from "@/lib/utils";
import { Users, Briefcase, Award, Globe } from "lucide-react";

interface AnimatedNumberProps {
  value: number;
  className?: string;
  springOptions?: SpringOptions;
}

function AnimatedNumber({
  value,
  className,
  springOptions,
}: AnimatedNumberProps) {
  const spring = useSpring(value, springOptions);
  const display = useTransform(spring, (current) =>
    Math.round(current).toLocaleString()
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.span className={cn("tabular-nums", className)}>
      {display}
    </motion.span>
  );
}

interface StatItemProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  delay?: number;
}

function StatItem({ icon, label, value, delay = 0 }: StatItemProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  
  useEffect(() => {
    if (isInView) {
      // Add a small delay for staggered animation
      const timeout = setTimeout(() => {
        setAnimatedValue(value);
      }, delay);
      
      return () => clearTimeout(timeout);
    }
  }, [isInView, value, delay]);

  return (
    <div 
      ref={ref}
      className="flex flex-col items-center justify-center p-4 text-center bg-white dark:bg-gray-900 rounded-xl shadow border border-transparent dark:border-gray-800"
    >
      <div className="mb-2 rounded-full bg-primary/10 dark:bg-primary/20 p-3 text-primary dark:text-primary-300">
        {icon}
      </div>
      <AnimatedNumber
        value={animatedValue}
        className="text-3xl font-bold text-foreground md:text-4xl dark:text-gray-100"
        springOptions={{
          bounce: 0,
          duration: 2000,
        }}
      />
      <p className="mt-1 text-sm text-muted-foreground md:text-base dark:text-gray-400">{label}</p>
    </div>
  );
}

interface StatsProps {
  className?: string;
}

function Stats({ className }: StatsProps) {
  const stats = [
    { 
      icon: <Users className="h-6 w-6" />, 
      label: "Active Users", 
      value: 15000,
      delay: 0 
    },
    { 
      icon: <Briefcase className="h-6 w-6" />, 
      label: "Projects Completed", 
      value: 2500,
      delay: 200 
    },
    { 
      icon: <Award className="h-6 w-6" />, 
      label: "Awards Won", 
      value: 150,
      delay: 400 
    },
    { 
      icon: <Globe className="h-6 w-6" />, 
      label: "Countries Reached", 
      value: 90,
      delay: 600 
    },
  ];

  return (
    <section className={cn("py-12 md:py-16 bg-gray-50 dark:bg-gray-950", className)}>
      <div className="container">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <StatItem
              key={index}
              icon={stat.icon}
              label={stat.label}
              value={stat.value}
              delay={stat.delay}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatsDemo() {
  return (
    <div className="bg-background text-foreground">
      <Stats />
    </div>
  );
}

export default StatsDemo; 