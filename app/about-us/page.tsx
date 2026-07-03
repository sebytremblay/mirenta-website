import type { Metadata } from "next"
import LandingHeader from "@/components/landing/landing-header"
import FeaturesGrid from "@/components/landing/features-grid"
import MissionStatement from "@/components/landing/mission-statement"

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Mirenta runs autonomous AI agents that reactivate overdue veterinary patients over text and phone, on a pay-per-kept-appointment model — if we don't fill chairs, we don't get paid.",
}

const AboutUs = () => {
  return (
    <>
      <LandingHeader />
      <MissionStatement
        heading="Every clinic has a recall list that only grows. We built agents that actually work it."
        description="Every veterinary clinic keeps a recall list — patients overdue for wellness exams, vaccines, dental cleanings — and that list only grows. Practice management software can fire off a reminder text or email, but a reminder isn't a conversation, and pet owners routinely let it go unanswered — clinics typically see 20–40% of overdue patients simply lapse. Mirenta replaces the reminder with a persistent AI agent assigned to every overdue patient. It texts and calls on a personalized cadence, remembers the full conversation across weeks, handles rescheduling, and keeps working the case until the appointment is booked and kept. There's no software to install and no subscription — clinics pay Mirenta a flat fee only when a kept appointment lands on the schedule."
        imageSrc="/pngs/about-preview.png"
        imageAlt="Mirenta platform preview"
      />
      <FeaturesGrid
        title="What We Believe"
        subtitle="The principles behind every product decision we make"
        features={[
          {
            image: "",
            title: "Follow-Up Is a Relationship, Not a Blast",
            description:
              "A single automated reminder text isn't follow-up — it's a checkbox. Mirenta assigns every overdue patient its own agent that remembers prior conversations, adapts its tone and timing, and keeps working the relationship over weeks, not one blast and done.",
          },
          {
            image: "",
            title: "The Clinic Should Do Nothing",
            description:
              "No new dashboard to learn, no staff workflow to change, no integration project. Mirenta plugs into the clinic's existing patient list and runs entirely in the background — the front desk sees booked appointments show up, not more work to do.",
          },
          {
            image: "",
            title: "We Only Win When You Win",
            description:
              "No subscription, no per-seat fee, no upfront cost. Mirenta only gets paid when an overdue patient shows up for a kept appointment — so our incentives are the clinic's incentives, always.",
          },
          {
            image: "",
            title: "Idle Costs Nothing, So Scale Costs Nothing",
            description:
              "Mirenta's agents run on an event-driven architecture that only spins up compute when a conversation actually needs a response, so monitoring thousands of dormant patients costs next to nothing — and that's what makes a flat per-appointment fee possible instead of a subscription.",
          },
          {
            image: "",
            title: "Trust Is Non-Negotiable",
            description:
              "Every message an agent sends respects the pet owner and the clinic: no medical details disclosed over text, a clear and instant opt-out on every message, and full TCPA-compliant consent handling. Trust is the product, not an afterthought.",
          },
          {
            image: "",
            title: "Veterinary Is the Beachhead, Not the Ceiling",
            description:
              "Veterinary recall isn't bound by HIPAA the way human healthcare is, which makes it the fastest place to prove the model. The same reactivation-agent architecture extends naturally to dental and medical practices next.",
          },
        ]}
        className="w-[90vw] lg:w-[60vw]"
      />
    </>
  )
}

export default AboutUs
