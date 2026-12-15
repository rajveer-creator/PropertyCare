import { FeaturesSection } from '../components/landing/FeaturesSection';
import { FinalCtaSection } from '../components/landing/FinalCtaSection';
import { HeroSection } from '../components/landing/HeroSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { ProblemSolutionSection } from '../components/landing/ProblemSolutionSection';
import { RolesSection } from '../components/landing/RolesSection';

/**
 * Primary SaaS landing page composing alternating midnight-navy and warm stone bands.
 */
export function HomePage() {
  return (
    <>
      <HeroSection />
      <ProblemSolutionSection />
      <HowItWorksSection />
      <RolesSection />
      <FeaturesSection />
      <FinalCtaSection />
    </>
  );
}
