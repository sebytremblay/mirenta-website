import LandingHeader from "@/components/landing/landing-header";
import LandingHero from "@/components/landing/landing-hero";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mirenta",
  description:
    "Mirenta runs autonomous AI agents that reactivate overdue veterinary patients over text and phone — on a pay-per-kept-appointment model. If we don't fill chairs, we don't get paid.",
};

export default function Home() {
  return (
    <>
      <LandingHeader />
      <LandingHero
        title={"AI Agents That Bring Overdue Patients Back to the Vet"}
        subtitle={
          "Autonomous AI agents that text and call every overdue patient until the appointment is booked and kept — so your clinic doesn't have to. Flat fee per kept appointment, nothing more."
        }
        buttonTitle="Book a Demo"
        href="https://tally.so/r/WOjVDa"
      />
    </>
  );
}
