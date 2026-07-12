import LandingHeader from "@/components/landing/landing-header";
import LandingHero from "@/components/landing/landing-hero";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mirenta",
  description:
    "Mirenta builds AI agents that stay with your customers from first hello to final yes — answering questions, sending reminders, and closing the loop until the job is actually done.",
};

export default function Home() {
  return (
    <>
      <LandingHeader />
      <LandingHero
        title={"Care that doesn't stop after one message."}
        subtitle={
          "Agents that stay with your customers from first hello to final yes (answering questions, sending reminders, closing the loop) so nothing falls through the cracks."
        }
        buttonTitle="Get Started"
        href="/sign-up"
      />
    </>
  );
}
