# The KES 0 path

*Same idea, resequenced for no budget. Every number below is a real 2026 Kenyan market range, not a hope.*

---

## The one thing that changes

With money, you'd build the product first and buy distribution later. **With no money, that order is fatal** — you'd spend three months building something nobody has heard of, pay for APIs you can't afford, and quit.

So flip it:

| With money | With no money |
|---|---|
| Build the studio, then find an audience | **Build the audience, then build the studio they ask for** |
| Pay for voices, actors, renders | **Your mouth, free TTS, free tiers** |
| Sell a subscription | **Sell the output first — clips, voiceovers, promos** |
| Measure MRR | **Measure M-Pesa receipts** |

The cast, the formats, the Sheng, the four characters — none of that changes. You are still building Comedy Hall. You're just getting paid for the *show* before you sell the *machine that makes the show*.

---

## What you actually own, priced honestly

| Asset | Worth |
|---|---|
| Your voice + your Sheng | A KES 2,500–6,000-per-video skill today. Free TTS can't do what your mouth does. |
| The four characters + formats | The IP. Costs nothing to write, compounds forever. |
| A phone, a laptop, a quiet room | Enough. A shower curtain + a duvet makes a vocal booth. |
| Time (assume 2 hrs/day) | The only capital you're spending. |
| Free-tier internet | Vercel + Supabase + free TTS + ffmpeg = a working studio at KES 0. |
| Being in Meru | Cheaper to live than Nairobi, and *nobody is making Meru comedy*. That's a gap, not a disadvantage. |

What you don't own: a render budget, actors, a writers' room, a GPU. Fine. **None of those are needed to prove the show is funny.**

---

## The rule

> **Never build a feature before someone has paid you for its output by hand.**

If nobody will pay KES 2,000 for a 40-second funny clip of your cast, they will not pay KES 1,000/month for a website that makes them. Do it manually first. Every manual job teaches you what to automate.

---

## The earning ladder (climb it in this order)

| Rung | What you sell | Real 2026 range | How you get it |
|---|---|---|---|
| **1. Now** | A 30–60s comedy clip or voiceover for one small business | **KES 1,500–5,000** per piece (freelance short-form edit/voice sits at KES 2,500–6,000/video; small-business promos 15k–60k at agency level) | Walk into 10 shops in Meru with 3 clips on your phone. Salons, boutiques, boda stages, hardware, schools, churches, hotels |
| **2. Week 3–6** | A monthly content pack (4 clips) for 3–5 businesses | **KES 3,000–8,000/month each** = KES 10k–40k recurring | Deliver early, deliver funny, ask for the retainer |
| **3. Month 2–3** | Your own show, daily, on TikTok/Shorts/WhatsApp | KES 0 — but it's your shop window | Cast IP, 3 clips/day |
| **4. Once you have 1k–10k followers** | Brand videos as a nano/micro creator | **KES 3,000–15,000 per post** (nano), **15,000–80,000** (micro 10k–100k) | Brands come to *you* because the clips work |
| **5. Month 4+** | The tool, to the people who keep asking "how do you make these?" | KES 500–1,500/month, or KES 100–250 per exported minute | Only after 20+ people ask. Not before |

**Stop at rung 1 until you've been paid three times.** That's the whole strategy. Three paid jobs = proof + cash + a portfolio. No investor, no loan, no domain purchase required.

**Where the first three clients are, specifically:** businesses that already pay for content but get bad content — salons with ugly flyers, boutiques posting blurry photos, boda/business associations, church media teams, school events, real-estate agents, miraa/agri traders who want TikTok reach, and MCs who need promo clips. Your pitch is not "AI". It's: *"I make funny 30-second clips that people actually watch. KES 1,500 for the first one. If you don't like it, don't pay."*

---

## The stack that costs nothing

| Job | Tool | Cost | Limit to know |
|---|---|---|---|
| Script | Any notes app, or an LLM free tier | 0 | You are the writer. This is the product anyway |
| **Kenyan voices** | `edge-tts` (free Python package) → **sw-KE-RafikiNeural** (m), **sw-KE-ZuriNeural** (f), **en-KE-ChilembaNeural** (m), **en-KE-AsiliaNeural** (f) | 0 | 4 voices ≈ your 4 characters. Pitch/rate shifts separate them further. Undocumented endpoint — stable for years, could change |
| Your own voice | Phone recorder → free Audacity | 0 | **Better than any TTS for Sheng.** Four characters, four mic positions, four paces |
| Edit / stitch | ffmpeg (free) — script included in `studio/` | 0 | Runs on any laptop |
| Captions | The same script generates a styled `.ass` file | 0 | Burned in, so they work muted |
| Visuals | Free stock (Pexels), your own photos, or one AI still | 0 | Faceless channel: one image + good captions outsells bad 3D |
| Hosting | Vercel Hobby + Supabase free | 0 | Don't build the app yet anyway |
| Distribution | TikTok, YouTube Shorts, WhatsApp Channel/Status | 0 | WhatsApp is the real Kenyan distribution layer |
| Payments | M-Pesa till / Send Money, then Daraja later | ~0 | Take payment manually until it hurts |

**Total monthly spend: KES 0** plus data. That is the actual budget of a working studio.

---

## The 30 days

**Week 1 — make 10 bad things.** Write 10 scenes of 30–45 seconds using the four characters. Generate or record them with the pipeline. Do not polish. Publish 10 clips (3 on TikTok, 3 on Shorts, 4 on WhatsApp Status). Goal: finish all 10. Nobody watches. That's fine — the point is that you now have a *process*, not an idea.

**Week 2 — find the funny and the clients.** Look at which 2 clips got watched to the end. Make five more of *that*. Simultaneously: list 20 local businesses, walk into 10 with 3 clips on your phone, ask for KES 1,500. Expect 2 no's, 7 maybes, 1 yes. That yes is the whole business.

**Week 3 — deliver, then systematise.** Deliver the paid clip in 48 hours. Ask for a testimonial and a referral *before* you ask for more money. Then cut production time in half: reusable intro, reusable captions, reusable topic deck. Batching beats talent here.

**Week 4 — decide with numbers.** Three numbers: *clips published* (target 20), *paid jobs* (target 3), *average watch-through on your best clip*. If clips are being finished and at least one person paid, you have a business — keep going, raise your price to 2,500. If you published fewer than 8 clips, the problem is not the idea or the money; it's the habit. Fix the habit before anything else.

---

## What this budget forbids (for now)

- **Don't buy a domain or hosting.** Zero customers.
- **Don't subscribe to TTS.** The free Kenyan voices are good enough to prove the concept; your own voice is better.
- **Don't pay actors, writers, or a studio.** You are all four actors this month.
- **Don't build the app.** Not one line of backend. The app is what you sell *after* the audience exists.
- **Don't buy views, followers, or "growth" services.** Ever.
- **Don't chase YouTube monetisation.** Kenyan YPP needs 1,000 subs + 4,000 watch hours (8,000 for new channels from Feb 2027) or 10–20M Shorts views. That is not a 30-day plan. Brands and clients pay first.
- **Don't buy lip-sync or generative video.** At this stage video of *talking heads* is a liability, not an asset. Captions + one strong still + good audio is a complete, watchable clip.

---

## The honest part

**Four free TTS voices will not sound like four Kenyans.** They'll sound like two Microsoft voices in four costumes. That's enough to test formats and to ship clips, and it is *not* enough to build a moat. The moat is you: your mouth, your Sheng, your jokes, your neighbours' jokes. Record yourself doing all four characters, badly at first. Six weeks of doing that will beat any fine-tuned model, because the comedy is in the timing and the timing is yours.

**And the uncomfortable truth about the product:** the studio you want to build is worth maybe KES 500–1,500/month to a Kenyan creator. A single brand deal worth KES 15,000 is worth ten of those subscribers. So build the *show* to get brand deals, and let the studio be the thing you eventually sell to the people who can't do what you do. In that order, with no money, you can start today and be paid within two weeks. In the other order, you'll be building alone in March with nothing to show.
