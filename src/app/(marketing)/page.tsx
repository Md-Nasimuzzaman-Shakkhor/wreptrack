import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartSpline,
  History,
  Images,
  ShieldCheck,
  Trophy,
  Users,
  EyeOff,
  Lock,
} from "lucide-react";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { PhonePreview } from "@/components/marketing/phone-preview";
import { buttonVariants } from "@/components/ui/button";
import { BRAND } from "@/content/motivation";

const loop = [
  ["Select workout", "Back + Biceps, Legs, your own split. Whatever today is."],
  ["Select exercise", "Tap the illustrated card. No typing, no searching mid-set."],
  ["Enter highest weight", "One number: the heaviest you lifted today."],
  ["Save", "Instantly see the difference from your last session."],
  ["See progress", "Every lift lands on your strength graph."],
] as const;

const features = [
  {
    icon: History,
    title: "Previous-lift memory",
    body: "Walk up to the rack knowing exactly what you pulled last time, and when.",
  },
  {
    icon: Images,
    title: "Illustrated library",
    body: "72 exercises across six muscle groups, each with its own steel-cut illustration.",
  },
  {
    icon: ChartSpline,
    title: "Strength graphs",
    body: "Real history only: every session, every personal best, the dips included.",
  },
  {
    icon: CalendarDays,
    title: "Training calendar",
    body: "A month at a glance. Set your own weekly target, and nobody else's.",
  },
  {
    icon: Users,
    title: "Gym friends",
    body: "See when your crew trains, and compare the same lift side by side.",
  },
  {
    icon: Trophy,
    title: "Consistency board",
    body: "Ranked on showing up against your own goal, not on who lifts the most.",
  },
] as const;

const leftOut = ["Set counting", "Rep counting", "Rest timers", "Calorie maths"];

export default function LandingPage() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 steel-grid [mask-image:radial-gradient(70%_60%_at_30%_30%,black,transparent)]"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-16 sm:px-8 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
          <div className="animate-in duration-700 fade-in slide-in-from-bottom-3">
            <SignatureTechLockup />
            <h1 className="mt-5 text-metal font-display text-[3.5rem] sm:text-7xl lg:text-[6.25rem]">
              Built under
              <br />
              pressure.
            </h1>
            <p className="mt-5 font-heading text-2xl tracking-[0.08em] text-titanium sm:text-3xl">
              {BRAND.tagline}
            </p>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-steel sm:text-lg">
              WRepTrack remembers the heaviest weight you lift on every exercise, so you walk into every
              session knowing exactly what to beat.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={buttonVariants({ size: "xl" })}>
                Start tracking <ArrowRight aria-hidden />
              </Link>
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "xl" })}>
                I have an account
              </Link>
            </div>
            <p className="mt-6 label-caps">No sets · No reps · No clutter</p>
          </div>
          <div className="animate-in delay-150 duration-700 fill-mode-both fade-in slide-in-from-bottom-4">
            <PhonePreview />
          </div>
        </div>
      </section>

      {/* ── THE LOOP ── */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-gunmetal/70 bg-carbon/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 md:py-24">
          <p className="label-caps">How it works</p>
          <h2 className="mt-3 font-heading text-4xl text-platinum sm:text-5xl">
            Five taps between the rack and your record.
          </h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-sm border border-gunmetal bg-gunmetal sm:grid-cols-2 lg:grid-cols-5">
            {loop.map(([title, body], i) => (
              <li key={title} className="relative bg-obsidian p-6">
                <span className="font-numeric text-6xl text-gunmetal" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-heading text-2xl text-platinum">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 md:py-24">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="label-caps">Features</p>
              <h2 className="mt-3 font-heading text-4xl text-platinum sm:text-5xl">
                Everything that matters. Nothing that doesn&apos;t.
              </h2>
            </div>
            <p className="max-w-sm text-sm text-steel">
              Designed to be used between sets, one-handed, on a phone, under gym lighting.
            </p>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <li key={title} className="steel-panel steel-brackets p-6">
                <Icon className="size-7 text-titanium" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-4 font-heading text-2xl text-platinum">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── WHAT WE LEAVE OUT ── */}
      <section className="border-y border-gunmetal/70 bg-carbon/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <p className="label-caps">The philosophy</p>
            <h2 className="mt-3 text-metal font-display text-5xl sm:text-6xl">
              One number.
              <br />
              The heaviest one.
            </h2>
            <p className="mt-5 max-w-md text-steel">
              Most trackers turn training into paperwork. WRepTrack keeps the one figure that tells you
              whether you&apos;re getting stronger.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {leftOut.map((item) => (
              <li
                key={item}
                className="flex min-h-20 items-center justify-center rounded-sm border border-dashed border-gunmetal px-3 text-center"
              >
                <span className="font-heading text-xl text-steel line-through decoration-titanium decoration-2">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── PRIVACY ── */}
      <section id="privacy" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 md:py-24">
          <p className="label-caps">Privacy</p>
          <h2 className="mt-3 font-heading text-4xl text-platinum sm:text-5xl">Your numbers. Your call.</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: "Private by default",
                body: "Your weights and graphs stay yours until you choose to share them.",
              },
              {
                icon: EyeOff,
                title: "Phone stays hidden",
                body: "Your number verifies your account. It is never shown on your profile or in search.",
              },
              {
                icon: ShieldCheck,
                title: "Enforced in the database",
                body: "Privacy rules are checked by the database itself, not just hidden in the app.",
              },
            ].map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 border-l border-gunmetal pl-5">
                <Icon className="mt-1 size-6 shrink-0 text-titanium" strokeWidth={1.5} aria-hidden />
                <div>
                  <h3 className="font-heading text-2xl text-platinum">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-steel">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="relative overflow-hidden border-t border-gunmetal/70">
        <div
          className="pointer-events-none absolute inset-0 steel-grid [mask-image:linear-gradient(to_bottom,black,transparent)]"
          aria-hidden
        />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-8 px-4 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-metal font-display text-5xl sm:text-6xl">
              Strength is earned,
              <br className="hidden sm:block" /> not given.
            </h2>
            <p className="mt-4 font-heading text-xl tracking-[0.1em] text-steel">
              Your only competition is your previous self.
            </p>
          </div>
          <Link href="/register" className={buttonVariants({ size: "xl", className: "w-full sm:w-auto" })}>
            Create your account <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
