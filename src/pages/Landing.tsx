import { Navbar } from '@/sections/Navbar';
import { HeroSection } from '@/sections/HeroSection';
import { StatsSection } from '@/sections/StatsSection';
import { SolutionSection } from '@/sections/SolutionSection';
import { HowItWorks } from '@/sections/HowItWorks';
import { DestinationsSection } from '@/sections/DestinationsSection';
import { BenefitsSection } from '@/sections/BenefitsSection';
import { FAQSection } from '@/sections/FAQSection';
import { Footer } from '@/sections/Footer';
import FullPageBackground from '@/components/FullPageBackground';
import { Scroll3DSection } from '@/components/Scroll3DEffects';

export function Landing() {
  return (
    <div className="min-h-screen">
      {/* Fixed full-page background slideshow */}
      <FullPageBackground />

      <Navbar />
      <HeroSection />

      <Scroll3DSection>
        <StatsSection />
      </Scroll3DSection>

      <Scroll3DSection rotateXAmount={2} zAmount={45}>
        <SolutionSection />
      </Scroll3DSection>

      <Scroll3DSection rotateXAmount={3} zAmount={55}>
        <HowItWorks />
      </Scroll3DSection>

      <Scroll3DSection rotateXAmount={2} zAmount={40}>
        <DestinationsSection />
      </Scroll3DSection>

      <Scroll3DSection rotateXAmount={2} zAmount={45}>
        <BenefitsSection />
      </Scroll3DSection>

      <Scroll3DSection rotateXAmount={1.5} zAmount={35}>
        <FAQSection />
      </Scroll3DSection>

      <Footer />
    </div>
  );
}
