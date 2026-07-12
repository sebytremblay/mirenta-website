import type { Metadata } from "next"
import LandingHeader from "@/components/landing/landing-header"
import FeaturesGrid from "@/components/landing/features-grid"
import MissionStatement from "@/components/landing/mission-statement"

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Mirenta builds AI agents that stay with your customers from first hello to final yes — answering questions, sending reminders, and closing the loop until the job is actually done.",
}

const AboutUs = () => {
  return (
    <>
      <LandingHeader />
      <MissionStatement
        heading="Every business has people who fell through the cracks. We built agents that bring them back."
        description="Leads go quiet. Customers stall halfway through signing up. Someone means to book, reply, or follow through — and just never does. Usually the only thing standing between you and that person is a single follow-up nobody had time to send. Mirenta gives every one of those people their own agent: it texts and calls, remembers the whole conversation, answers their questions, and keeps at it until they actually follow through. You don't install anything or manage a new tool — you just start seeing more people show up, reply, and finish what they started. And you only pay when that happens."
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
              "A single automated reminder isn't follow-up — it's a checkbox, and your customers can tell the difference. Mirenta gives every customer an agent that remembers what was already said, adjusts its tone and timing, and stays in the conversation for weeks, not one message and done.",
          },
          {
            image: "",
            title: "You Should Have to Do Nothing",
            description:
              "No new dashboard to learn, no workflow to change, no one on your team chasing a list. Mirenta works your existing customers in the background — all you see is more people showing up and following through.",
          },
          {
            image: "",
            title: "We Only Win When You Win",
            description:
              "No subscription, no per-seat fee, no upfront cost. We only get paid when a customer actually follows through — so we're only ever motivated to get you real results, not busywork.",
          },
          {
            image: "",
            title: "Every Customer Gets Followed Up With",
            description:
              "Most businesses have to pick and choose who's worth chasing down, because follow-up takes time and people. Mirenta means nobody gets skipped — every customer gets the same attentive follow-up, whether that's 10 people or 10,000.",
          },
          {
            image: "",
            title: "Trust Is Non-Negotiable",
            description:
              "Your customers are treated with respect on every message: a clear, instant way to opt out, nothing shared that shouldn't be, and full compliance with texting and calling regulations. Trust is the product, not an afterthought.",
          },
          {
            image: "",
            title: "Built to Work for Any Business",
            description:
              "Whether you're chasing a stalled signup, an unbooked appointment, or a lead that's gone cold, the same agent knows how to pick up the conversation and carry it to a real outcome — whatever your business needed to happen.",
          },
        ]}
        className="w-[90vw] lg:w-[60vw]"
      />
    </>
  )
}

export default AboutUs
