'use client';

import React from 'react';
import Link from 'next/link';
import { Vortex } from '@/components/ui/Vortex';
import { ShimmerButton } from '@/components/ui/ShimmerButton';

const CallToActionSection = () => {
  return (
    <section className="relative w-full overflow-hidden bg-neutral-950">
      <Vortex
        backgroundColor="transparent" // Use page background
        particleCount={1200}
        baseHue={270} // Purple/Pinkish hue range (270-370)
        rangeY={400} // Increased from 350
        baseSpeed={0.2} // Increased from 0.1
        rangeSpeed={1.5} // Increased from 0.5
        baseRadius={1}
        rangeRadius={1.5}
        containerClassName="min-h-[60vh] md:min-h-[50vh]"
      >
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 py-20 md:py-32">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 md:mb-8 max-w-3xl [text-shadow:_0_2px_4px_rgba(0,0,0,0.5)]">
            Ready to transform your video editing workflow?
          </h2>
          <p className="text-lg md:text-xl text-gray-200 dark:text-gray-300 mb-10 md:mb-12 max-w-2xl [text-shadow:_0_1px_3px_rgba(0,0,0,0.5)]">
            Join our platform today and connect with the perfect match for your video editing needs.
          </p>
          <Link href="/signup" passHref legacyBehavior>
            <ShimmerButton
              shimmerColor="#f472b6" // Pink shimmer
              className="px-8 py-4 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl dark:text-white bg-gradient-to-r from-purple-600 to-pink-500"
              borderRadius="8px"
            >
              Get Started
            </ShimmerButton>
          </Link>
        </div>
      </Vortex>
    </section>
  );
};

export default CallToActionSection; 