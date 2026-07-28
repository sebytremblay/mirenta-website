import LandingHero from "@/components/landing/landing-hero";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mirenta",
  description:
    "Meet Mirenta, the AI Chief Sales Officer. The only AI you need for all outbound sales.",
};

export default function Home() {
  return <LandingHero />;
}
