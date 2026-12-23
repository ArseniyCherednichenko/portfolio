import { motion, useReducedMotion } from 'framer-motion'
import { Reveal } from '../components/Reveal'
import { Eyebrow } from '../components/Eyebrow'
import { GradientText } from '../components/GradientText'
import { ChannelList } from '../components/ChannelList'
import { Particles } from '../components/Particles'
import { Orb } from '../components/Orb'
import { BorderBeam } from '../components/BorderBeam'
import { ContactForm } from '../components/ContactForm'
import { SpotlightCard } from '../components/SpotlightCard'
import { SplitFlap } from '../components/SplitFlap'
import { Clock } from '../components/Clock'
import { ScratchReveal } from '../components/ScratchReveal'
import { PinCard } from '../components/PinCard'
import { CallingCard } from '../components/CallingCard'
import { Seo } from '../components/Seo'
import { useBerlinTime } from '../hooks/useBerlinTime'

const EASE = [0.16, 1, 0.3, 1] as const

// Honest list of the kinds of conversations I actually welcome. Not a service
// menu, not fabricated clients — just what I'm into right now.
const OPEN_TO: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: 'Products with real craft',
    body: 'Teams who care how the thing feels, not just whether it works. Frontend, motion, and the details in between.',
  },
  {
    title: 'AI in education',
    body: 'I co-founded Guided, a Socratic AI tutor. I am always up for talking about where this is going.',
  },
  {
    title: 'Just talking shop',
    body: 'Interface design, animation, the stack. Reach out even if there is nothing on the table yet.',
  },
]

export default function Contact() {
  const reduce = useReducedMotion()
  const { time, awake } = useBerlinTime()

  return (
    <>
      <Seo
        title="Contact"
        description="Get in touch with Arseniy Cherednichenko — email, GitHub, and the kinds of conversations he is open to. Based in Berlin."
      />
      {/* HEADER */}
      <header className="relative isolate mx-auto w-full max-w-4xl overflow-hidden px-6 pb-12 pt-36 sm:pt-44">
        {/* Ambient constellation, radial-masked to the top-right so the drifting
            web frames the title without fighting the left-aligned copy. This
            page had no ambient motion of its own. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(120%_80%_at_78%_14%,#000_0%,transparent_68%)]"
        >
          <Particles className="h-full w-full" maxCount={70} speed={0.16} />
        </div>
        <div className="grid items-center gap-y-12 lg:grid-cols-[1fr_auto] lg:gap-x-14">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <Eyebrow>Contact</Eyebrow>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
              className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
            >
              Let us build something <GradientText>that feels right.</GradientText>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
              className="mt-8 max-w-xl text-lg leading-relaxed text-white/60"
            >
              Whether it is a product to build, a collaboration, or just a conversation about craft
              and AI, I would love to hear from you. Email is the fastest way to reach me.
            </motion.p>
          </div>

          {/* A glowing presence — the orb leans and lights toward the cursor as
              it moves anywhere across the header, so the page reads as "someone
              is home" before a word is exchanged. The constellation above webs
              around it. */}
          <motion.div
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
            className="order-first justify-self-center lg:order-none lg:justify-self-end"
          >
            <Orb size={248} listen="window" />
          </motion.div>
        </div>
      </header>

      {/* CHANNELS + AVAILABILITY */}
      <section className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-5 px-6 py-8 md:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <SpotlightCard className="h-full">
            <div className="p-6 sm:p-7">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                Reach me
              </span>
              <div className="mt-5">
                <ChannelList />
              </div>
            </div>
            {/* A slow lap of light frames the primary way to reach me. */}
            <BorderBeam duration={7} />
          </SpotlightCard>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="flex h-full flex-col gap-5">
            <SpotlightCard className="flex-1">
              <div className="flex h-full flex-col justify-between p-6 sm:p-7">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/35">
                    Local time
                  </span>
                  <div className="mt-4 flex items-center gap-5">
                    <Clock size={92} label="Berlin" />
                    <div>
                      <SplitFlap
                        value={time}
                        height={46}
                        width={32}
                        gap={4}
                        aria-label={`Local time in Berlin, ${time}`}
                      />
                      <p className="mt-2 text-sm text-white/40">Berlin · CET</p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    {!reduce && awake && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DCF87C]/70" />
                    )}
                    <span
                      className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                        awake ? 'bg-[#DCF87C]' : 'bg-white/30'
                      }`}
                    />
                  </span>
                  <span className="text-sm text-white/60">
                    {awake ? 'Likely around and replying' : 'Probably asleep, will reply soon'}
                  </span>
                </div>
              </div>
            </SpotlightCard>
            <SpotlightCard>
              <div className="p-6 sm:p-7">
                <p className="text-sm leading-relaxed text-white/55">
                  Prefer to just write? There is a short note form below. It opens a pre-filled draft
                  in your own mail app — no funnel, nothing stored.
                </p>
              </div>
            </SpotlightCard>
          </div>
        </Reveal>
      </section>

      {/* TAKE MY CARD — the physical business card the site never had, made
          interactive and genuinely useful: it saves a real .vcf to the reader's
          address book. Personal, not project-led. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-12">
        <div className="grid items-center gap-y-10 lg:grid-cols-[1fr_auto] lg:gap-x-16">
          <div>
            <Reveal>
              <Eyebrow>Take my card</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                One tap, <GradientText>and I am in your contacts.</GradientText>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/55">
                A proper calling card, not a form. Lean on it with the cursor, then save it — it
                writes a standard contact file your phone or laptop reads straight into its address
                book. Nothing is stored on my end.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="justify-self-center lg:justify-self-end">
            <CallingCard />
          </Reveal>
        </div>
      </section>

      {/* WRITE A NOTE */}
      <section className="mx-auto w-full max-w-4xl px-6 py-8">
        <Reveal>
          <SpotlightCard>
            <div className="p-6 sm:p-8">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                Write a note
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Skip the blank email.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/50">
                Jot it down here and I will pre-fill a draft in your mail app, addressed and ready —
                you stay in control of when it sends.
              </p>
              <div className="mt-7">
                <ContactForm />
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </section>

      {/* OPEN TO */}
      <section className="mx-auto w-full max-w-4xl px-6 py-16">
        <Reveal>
          <Eyebrow>What I am open to</Eyebrow>
        </Reveal>
        <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] sm:grid-cols-3">
          {OPEN_TO.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.06}>
              <div className="h-full bg-[#0A0A0A] p-7 transition-colors hover:bg-white/[0.02]">
                <span className="text-sm font-semibold text-white/30">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/55">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* A SMALL P.S. — a scratch-off note, just for the people who wander this
          far. Nothing important is hidden here; the email is everywhere on the
          page. It is only a bit of warmth you have to earn. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-8">
        <Reveal>
          <div className="mx-auto max-w-xl">
            <ScratchReveal
              className="border border-white/10 bg-white/[0.02]"
              hint="A note for you"
              subhint="Scratch this off"
            >
              <div className="flex min-h-[150px] flex-col items-center justify-center px-8 py-10 text-center">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">P.S.</span>
                <p className="mt-3 font-display text-xl font-semibold leading-snug text-white/90 sm:text-2xl">
                  I read everything that lands in my inbox, and I actually reply.
                </p>
                <p className="mt-2 text-sm text-white/45">Even the ones that just say hello.</p>
              </div>
            </ScratchReveal>
          </div>
        </Reveal>
      </section>

      {/* CLOSING — two pinned doorways out, so the last thing on the contact
          page points to the breadth of the work rather than a single project.
          Each lifts its pin on hover or focus and leads somewhere real. */}
      <section className="mx-auto w-full max-w-4xl px-6 py-20">
        <Reveal>
          <p className="text-center font-display text-2xl font-medium leading-snug text-white/80 sm:text-3xl">
            Prefer to look around first?
          </p>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-2xl gap-6 sm:grid-cols-2">
          <Reveal>
            <PinCard title="Every project, up close" to="/work" className="h-full">
              <div className="flex min-h-[176px] w-full flex-col justify-between p-7">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                  The work
                </span>
                <div>
                  <p className="font-display text-2xl font-bold leading-tight">See the work</p>
                  <p className="mt-2 text-sm text-white/50">
                    The ledger of what I have built, each with its own case study.
                  </p>
                </div>
              </div>
            </PinCard>
          </Reveal>
          <Reveal delay={0.08}>
            <PinCard title="Motion you can poke at" to="/playground" className="h-full">
              <div className="flex min-h-[176px] w-full flex-col justify-between p-7">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DCF87C]">
                  The playground
                </span>
                <div>
                  <p className="font-display text-2xl font-bold leading-tight">Wander the playground</p>
                  <p className="mt-2 text-sm text-white/50">
                    A live gallery of hand-built motion, every piece interactive.
                  </p>
                </div>
              </div>
            </PinCard>
          </Reveal>
        </div>
      </section>
    </>
  )
}
