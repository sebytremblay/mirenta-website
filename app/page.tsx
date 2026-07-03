import LandingHeader from "@/components/landing/landing-header";
import LandingHero from "@/components/landing/landing-hero";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mirenta",
  description:
    "Easily create high performing ChatGPT paid ads with Mirenta",
};

export default function Home() {
  return (
    <>
      <LandingHeader />
      <LandingHero
        title={"Make your cold emails unique & unforgettable"}
        subtitle={
          "The first automated outreach email platform that builds a custom site for every prospect"
        }
        buttonTitle="Get Started"
        href="/sign-up"
      />
    </>
  );
}
