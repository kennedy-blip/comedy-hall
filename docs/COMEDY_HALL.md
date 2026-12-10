# Comedy Hall — the honest build plan

*Working strategy note. Figures are list prices checked Dec 2026 and are for reasoning, not quotes. KES converted at ~130/USD.*

---

## 1. The verdict, in one paragraph

Your instinct is right and your scope is wrong. **Four recurring characters speaking Sheng is a real, defensible product. "One prompt → 25-minute video" is not.** The comedy lives in the writing and the voices — which cost almost nothing to produce — and dies in the rendering, which is where the money, the latency, the retakes and the uncanny valley all live. So build the show as an **audio-first performance engine** and treat video as a *packaging layer* that is generated from a fixed bank of reusable shots. That single architectural choice turns an unbuildable $1,000-per-episode idea into a $3–20-per-episode product, and it lets you ship in weeks instead of quarters.

Three numbers make the case, and everything else in this document follows from them:

| | Cost per 25-min episode |
|---|---|
| Fully generative video (Veo-class, 1,500 s, 1.8× retakes) | **≈ $1,080** |
| Script + voice + lip-sync on close-ups only, vendor TTS, budget model | **≈ $19** |
| Same, with your own fine-tuned Sheng voices and a shared shot bank | **≈ $10** |
| Audio episode only (the actual jokes) | **≈ $1.80**, or **≈ $0.05** with your own model |

Nobody at a Kenyan consumer price point can sell the first row. Everybody can sell the third.

---

## 2. Reframe: you are not building a video generator

You are building **a show factory**. The unit of value is not "a video", it is *"another episode of a show I already like, by characters I know."* That's why sitcoms, radio shows and podcasts work and why one-off AI skits don't.

That changes what you protect:

| Layer | What it is | Defensible? |
|---|---|---|
| Cast & character bible | 4 fictional people with drives, flaws, catchphrases, relationships | **Yes — this is the IP** |
| Voice performance | Accent, rhythm, Sheng register, laughter, timing | **Yes — own the model** |
| Formats | Repeatable engines that generate conflict without a joke writer | **Partly** |
| Shot bank | Reusable studio plates, angles, reactions | No — but it's a cost moat |
| Video generation | Vendor API | **No — commodity, repriceable monthly** |
| Clips + publishing | Distribution | Somewhat — local workflow, M-Pesa, WhatsApp |

If in two years a competitor can call the same three APIs and clone your product in a month, then the APIs were never the product. Your product is **Zawadi, Kim, Shanice and Dmitri** — and specifically the fact that they sound like Nairobi and not like a Lagos accent reading a translation.

**Strategic recommendation, and I'd push hard on this:** build the show *before* you build the tool. Produce 8–10 episodes by hand using this pipeline, publish them, and watch whether anyone sends one to a friend. If the show doesn't work, the tool won't either, because the tool's only job is to make more of the show. If it does work, you will have the single best sales asset a creator tool can have: proof that the output is funny. Cost of that experiment: a few hundred dollars and six weeks.

---

## 3. The cast is the architecture

Four characters is already the hard part, and most "AI podcast" products fail here not because the voices are bad but because the people have no *reason to talk*. Comedy is friction. Give each host a **drive** and a **flaw**, then let the drives collide.

| | Drive (what they want in every scene) | Flaw | Voice texture | Comic job |
|---|---|---|---|---|
| **Zawadi Mwangi**, 27 — producer | To be *correct* and *prepared* | Can't tell the difference between being right and being interesting | Precise English that collapses into deep Sheng when she's flustered | The straight man who loses |
| **Kim Karanja**, 34 — ex-radio | To be *respected* as a legend | Nostalgia as a personality; his London trip was three weeks | Broadcast baritone, 2009 slang, occasional borrowed British vowels | Pretension |
| **Shanice Achieng'**, 24 | To *leave* | Honest to the point of rudeness; allergic to explanations | Fast, clipped, Gen-Z Sheng, hard consonants | The interruptor and truth-teller |
| **Dmitri Volkov**, 31 — Russian, Nairobi-raised | To *belong* | Says the true thing at the worst moment | Flat Russian cadence over perfect Sheng, deadpan | The outsider who accidentally wins |

Two rules that turn this into a writing machine instead of a vibe:

1. **Every scene is two drives in collision.** Zawadi wants to be right; Shanice wants to leave. Put them on any topic and the argument writes itself. This is why "let them talk freely" fails and "give them opposing needs" doesn't.
2. **Each character has a signature move** that can be reused forever: Zawadi cites a source nobody asked for, Kim references 2009, Shanice threatens to leave and never leaves, Dmitri compares it to Russia and accidentally lands the punchline. Running jokes are the cheapest laughter you will ever buy.

The audition recordings in `pilot/` are exactly this table performed — not a demo of the technology, but a **casting test**. Listen for whether the four voices are distinguishable *with your eyes closed*. That's the standard. If a listener can't tell who's speaking without the transcript, no amount of lip-sync will save the show.

---

## 4. Audio first, because that's where the comedy is

Strip the video away and you have a 25-minute radio comedy with four funny people. That is a complete product. It is also:

- **~10× cheaper** per finished minute,
- **~50× faster** to iterate on (rewrite a line → 8 seconds, not 8 minutes),
- **publishable** to Spotify/YouTube/WhatsApp today,
- and **judgeable**: if it isn't funny as audio, the video will not make it funny. Video only adds the *delight of seeing them*, which is a real but secondary pleasure.

So the build order is: **script → voices → funny? → then faces.**

This also protects you commercially. If a video vendor triples its price or shuts down (Veo 3 was already shut down on the Gemini API in June 2026 and Veo 3.1 pulled from it in October — [CloudZero](https://www.cloudzero.com/blog/veo-3-pricing/), [predis.ai](https://predis.ai/resources/veo-3-pricing/)), your catalogue and your workflow survive. If your product *is* the vendor's API, a roadmap update is an extinction event.

---

## 5. The Sheng problem — this is the moat, and it is not solved by buying an API

Vendor TTS handles Swahili as a *language*. It does not handle Sheng as a *register*, and the difference is where your show lives.

Real evidence from the last year of East African speech work:

- **Sheng is hard for every ASR model tested.** A Kenyan project that benchmarked **42 ASR systems** on Sheng-narrated film audio got 12.2% CER / 34.0% WER *after* fine-tuning on hand-corrected data, and notes "Sheng and Kikuyu are hard for every ASR model we tried" ([dj-afro-tts](https://github.com/mutaician/dj-afro-tts)). If machines struggle to *hear* Sheng, off-the-shelf models will struggle to *say* it.
- **Fine-tuning works, and it's small.** The same project fine-tuned Chatterbox Multilingual with 5.5 hours of one narrator and reached voice similarity 0.73 (real clips score 0.72) on a single 8 GB laptop GPU. A separate walkthrough fine-tuned only the 0.5B T3 stage on **21 minutes** of a Kenyan speaker and got audible Sheng out of it ([chatterbox-finetune](https://github.com/lyle-mlengineer/chatterbox-finetune)).
- **The data exists.** Mozilla's Data Collective published a free-form **Sheng / Swahili / English code-switching** corpus: 51 speakers, mobile-mic recordings, 1 hour public now with a **50-hour** corpus announced ([Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmt7e4pfp004nnz08j3shtpcx)). And Kenyan labs are building here — MsingiAI in Nairobi ships Swahili-first ASR/TTS releases; the *Sauti Halisi* paper documents a 60-hour colloquial Swahili corpus and shows direct speech-to-text translation beats cascades on code-switched speech (BLEU 14.2 → 25.8) ([paper](https://raw.githubusercontent.com/mlresearch/v314/main/assets/o-brian26a/o-brian26a.pdf)).

**What this means for you, concretely:**

1. **Record your four actors.** 45–60 minutes each, in-character, covering the Sheng your show uses. Consent + buyout in writing. Budget maybe KES 80k–150k for four performers, a quiet room and a day of direction. That is the entire moat, and it is cheaper than three months of a mid-tier TTS subscription.
2. **Fine-tune four voices** (Chatterbox or CosyVoice class models). You don't need a data centre. You need one GPU for a weekend, and a listening panel that says "that's not how a Nairobi 24-year-old says *mbogi*."
3. **Keep the vendor API as a fallback** for languages and accents you don't own yet — but never as the primary voice of the show.
4. **Ship an accent layer, not accent jokes.** British, Russian, Chinese etc. should be *motivated* by who the character is (Dmitri is Russian-Kenyan; a new character can be a British-Kenyan cousin). Casting a real accent from a real actor is both funnier and safer than prompting a stereotype. Kenyan's 2025 Code of Media Practice specifically raises harmful stereotypes and consent around voice/likeness ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/ln/2025/88/eng@2025-08-01)).
5. **Maintain a living Sheng lexicon** — a reviewed table of terms with *meaning, example line, region, who says it, date added, date it dies*. Sheng decays in roughly 6–18 months. A big lab will never curate this. A Nairobi team can. This table is also your best onboarding doc for new writers, and eventually a licensable asset.

**The pronunciation override layer is not optional.** Every line needs a place to write `mbogi → mboh-gi` and re-render 4 seconds of audio, not the episode. Writers, not engineers, should be able to fix it.

---

## 6. Where the money actually goes

Real list prices, Dec 2026:

- **Voice**: ElevenLabs v3/v4 at **$0.08 per 1,000 characters**, Turbo/Flash at $0.04 ([ElevenLabs](https://elevenlabs.io/pricing/api), [Cartesia's teardown](https://www.cartesia.ai/learn/elevenlabs-pricing)). 25 minutes of dialogue ≈ 3,750 words ≈ 22,500 characters ≈ **$1.80 per episode**.
- **Lip-sync**: wildly tiered. Kling LipSync audio-to-video at **$0.014 per input second** (~$0.84/min); sync `lipsync-2-pro` ~$0.067–0.083/s; `sync-3` $0.107–0.133/s; HeyGen Precision $0.10/s ([fal](https://fal.ai/learn/tools/ai-lip-sync-generators), [sync. billing](https://sync.so/docs/product/billing), [HeyGen](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-explained)).
- **Generative video**: Veo 3.1 Standard $0.40/s at 720p/1080p with audio, Fast $0.10–0.12/s, Lite $0.05–0.08/s; Gemini Omni Flash ~$0.07/s at 720p for up to 15 s clips ([CloudZero](https://www.cloudzero.com/blog/veo-3-pricing/), [CamClo](https://camclo3d.com/blog/veo-3-pricing)). Every model caps a single generation at 8–15 seconds.

Now the consequence, for a 25-minute episode with 40% talking-head coverage (600 s of moving mouths) and an honest **1.8× retake factor**:

| Line item | Budget config | Premium config |
|---|---|---|
| Voice (vendor TTS) | $1.80 | $1.80 |
| Lip-sync, 600 s | 600 × $0.014 = $8.40 | 600 × $0.12 = $72.00 |
| Base plates (40 shots × 8 s, amortised over 40 episodes) | $0.56 | $0.96 |
| Composite / captions / encode (worker) | $0.15 | $0.30 |
| Storage + egress (3 exports + clip downloads) | $0.20 | $0.40 |
| Subtotal | $11.11 | $75.46 |
| **× 1.8 for retakes** | **≈ $20** | **≈ $136** |
| **Per finished minute** | **$0.80** | **$5.44** |
| Fully generative comparison | 1,500 s × $0.40 × 1.8 = **$1,080** | |

Three conclusions you can take to the bank:

1. **Lip-sync tier is the whole cost model.** Decide per shot, not per episode: wide/two-shots get the cheap model, hero close-ups get the premium one. A single default is either ugly or bankrupt.
2. **Voice cost is fine at low volume and fatal at Kenyan ARPU.** At $1.80/episode, a user making 10 episodes a month costs you $18 in voice alone. A KES 1,500/month plan is ~$11.50. **You cannot sell unlimited audio at Kenyan consumer prices with vendor TTS.** Your own fine-tuned model (~$0.05/episode in compute) is not a quality upgrade — it is the business model.
3. **Price per finished minute, not per month.** Metered credits (`KES 120–250 per exported minute`, with lip-sync minutes costing 2–3×) is the only structure that survives users who iterate. If you sell "unlimited", you have sold a short position on GPU prices.

### The mobile-data line nobody thinks about

A 25-minute 1080p MP4 is roughly 250–450 MB. Kenya's PAYG data averages **KES 4.65/MB** ([CA sector statistics via Moses Kemibaro](https://moseskemibaro.substack.com/p/key-trends-and-insights-from-kenyas)) — that's **about KES 1,860 of data to download one episode** if a user is out of bundle. On a bundle (say KES 1,000/8 GB) it's ~KES 50, which is fine. But it means: **default exports at 720p (~120–180 MB), never auto-download on mobile data, and let the creator's *audience* be the ones streaming.** Your users are on 52.3 million smartphones ([CA](https://citizen.digital/article/smartphone-usage-surges-in-kenya-as-connected-devices-reach-523-million-n391282)) with 54 million mobile-money wallets ([CA via Nyongesa Sande](https://www.nyongesasande.com/kenya-mobile-money-accounts-hit-54-million-as-usage-surges/)) — cheap to pay you with, expensive to move bytes with.

---

## 7. Making it look like people (the limits, plainly)

This is where I'd manage your expectations hardest.

**What works today:** one frontal face + one audio track → convincing lip-sync. Providers publish per-second pricing and bill only for the seconds they process, and quality on clean, well-lit, frontal close-ups is genuinely usable.

**What does not work, and will not soon:**

| Limitation | Why it bites | What to do in v1 |
|---|---|---|
| **One mouth at a time** | Lip-sync models re-voice an existing face; they don't animate four people reacting | Cut to the speaker. Others get **reaction loops** (nod, blink, laugh) from a pre-made animation bank |
| **Identity drift** | Free generation re-invents faces, wardrobe and lighting between shots | Fixed **shot bank**: 30–50 plates per episode, generated once, reused forever |
| **Group shots** | Off-axis faces, mics covering mouths, speaker changes — the documented weak spot ([HeyGen](https://www.heygen.com/tool/create-ai-lip-sync-videos)) | Two-shots where only one mouth is prominent; keep the wide shot for laughs and stings |
| **8-second ceiling** | Every model clips at 8–15 s; 25 minutes needs 150–350 cuts | That's *normal* for comedy. A cut every 4–7 s. Automate with a shot grammar, not a timeline |
| **Latency** | A 25-min render is 20–60 min of wall clock; users are on phones, not desks | Queue + push notification + resume. Never a spinner. Deliver 60-second preview first |
| **Uncanny valley** | Photoreal humans with slight errors are worse than stylised humans | **Strong recommendation: don't chase photorealism.** A lightly stylised, "shot-on-video" look absorbs lip-sync error, ages better, is cheaper, and sidesteps a chunk of synthetic-media disclosure risk |
| **Music/room tone** | Silent people in a room feel dead | Bed + laughter + mic bumps are 20% of perceived realism, and nearly free |

The concept stills in `concept/assets/` are deliberately *realistic* so you can see what the ceiling looks like — not a recommendation. My actual recommendation for v1 is a **half-step stylised** look: real proportions, real skin texture, slightly graphic lighting and a fixed camera grammar. It hides the seams, renders cheaper, and gives the show a visual identity the way *BoJack* or *Midnight Gospel* did.

---

## 8. What to build (the MVP I'd actually ship)

One flow, polished, mobile-first. Six screens.

1. **Topic deck.** 30–50 curated prompts, grouped *Local life · Money · Dating · Matatu · Family · Work · Sport · Faith-adjacent-but-careful · Fact or nonsense · Advice nobody should take*. Each suggests a format and a cast pairing. Users can type their own.
2. **Format card.** Choose one of 5 engines: *The Ridiculous Debate · Fact or Nonsense · Advice Nobody Should Take · The Misunderstanding · Audience Prompt*. Each engine prescribes beats (open → escalation 1 → escalation 2 → the turn → the button), not lines.
3. **Outline cards** (~2 minutes of reading). 8–12 beats. This is where the humour is won. Approve, re-roll a beat, or edit.
4. **The table read.** Per-character audio generated line by line. Play it. Tap any line to rewrite and re-render just that line (4 seconds). **The joke test lives here** — if it doesn't land as audio, don't spend a cent rendering faces. Mark favourite lines for the clip engine.
5. **The room.** Pick a set, pick a camera grammar (3 presets: *Podcast Classic · Chaos Cut · Interview*), choose lip-sync tier per angle, then queue.
6. **Exports.** Preview cut first (free, watermarked), then the full episode, the vertical clips, and the BTS cut.

**Deliberately out of scope for v1:** direct publishing to TikTok/Instagram (API approvals, review processes, account authorisation — [TikTok's own docs](https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide) show duration depends on the creator's account and posting privilege), multiple sets, guest characters, voice cloning by the user, and anything over 25 minutes. Clean MP4 downloads in the right aspect ratios beat a broken "publish" button by a mile.

**Infrastructure reality check, since you have Vercel + Supabase connected:** Vercel functions max out at **300 s on Hobby, 800 s on Pro, 1,800 s in a beta for specific runtimes** ([Vercel docs](https://vercel.com/docs/functions/configuring-functions/duration)). A 25-minute episode render cannot live inside a request. Use: Vercel for the app and the API → Supabase for Postgres/auth/queue rows → **a separate long-lived worker** (Vercel Workflows/Queues are the native option — [background workers guide](https://vercel.com/kb/guide/background-workers-on-vercel) — or a cheap container) that polls jobs, calls the model APIs, composites with ffmpeg and writes output. Realtime progress over Supabase channels. And put the MP4s in object storage with cheap egress (R2/S3), not in your app database's bucket, or the bill will arrive from the wrong direction.

---

## 9. Exports: give the three cuts three different jobs

Your 25 / 4 / BTS structure is sound, with one correction and one addition.

| Export | Spec | Job | Notes |
|---|---|---|---|
| **Full episode** | ≤25 min, 16:9, 1080p or 720p | YouTube, the "real" show | 720p default; 1080p is a credit upgrade |
| **Preview** | **60–90 s**, 16:9 + 9:16, watermark on free | *Approval* — the creator decides whether to pay for the render | Honestly: 4 minutes is too long for a social teaser. 4 min is a *review cut* for a client or a collaborator. Keep it as an internal artefact, not the marketing one |
| **Social clips ×3–5** | 20–45 s, 9:16, burned captions, <60 MB | TikTok / Reels / Shorts | Auto-proposed from the funniest marked lines, human-approved. This is what actually grows the show |
| **BTS** | 3–8 min, its own edit | Trust + disclosure + a second piece of content | Green-room footage, "how this was made", bloopers, alt takes, a character intro. Not a fragment of the main episode |

Two platform facts to design around: YouTube counts **Shorts up to 3 minutes** as Shorts ([YouTube Help](https://support.google.com/youtube/answer/15424877?hl=en)), and Meta's publishing API caps Reels at **15 minutes** ([Meta docs](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media.md)). More importantly for your users' expectations: YouTube monetisation in Kenya currently needs **1,000 subscribers + 4,000 watch hours** (rising to **8,000 hours for new channels from 1 Feb 2027**) or 10–20M Shorts views ([YouSEO](https://youseo.app/youtube-monetization-kenya), [Backstage](https://www.backstage.com/magazine/article/youtube-monetization-requirements-80800/)). **Never market this as "make money on YouTube."** Market it as *"have a show, and clips worth posting."* Revenue for your users will come from brands, events and M-Pesa tips long before AdSense.

---

## 10. The uncomfortable competitive picture

The category exists and is already cheap:

| Product | Hosts | Output | Price |
|---|---|---|---|
| Gemini Notebook (ex-NotebookLM) | 2, fixed voices | Audio only | Free |
| ElevenLabs GenFM | 1–2 | Audio, editable | from $22/mo |
| Wondercraft / Jellypod | 1–4 | Audio + light video | from ~$25/mo |
| HeyGen | 1–2 | Avatar video, 175+ languages | $29/mo |
| DeepBrain / JoggAI / Revid | 1–2 | Avatar podcast → social | $29–39/mo |

*(compiled from [Backtofrontshow](https://backtofrontshow.com/ai-podcast-generator-with-avatars/), [Sprep](https://www.sprep.ch/blog/posts/7-best-ai-podcast-generators-in-2026-compared/), [Vidwip](https://vidwip.com/blog/wondercraft-alternatives))*

So: the generic feature set is a $25/month commodity and getting cheaper. **You will not win on "AI podcast with avatars".** You win on the three things none of them have: four characters written to collide, voices that sound like Nairobi, and a comedy format library with local specificity. That's a content company wearing a software company's clothes — and that's the good news, because content moats are the only ones left in this category.

**Where the money is, in order of realism:**

1. **B2B sponsored seasons** (brands/agencies paying KES 150k–500k for a recurring funny show with product placement read *in character*). Fewer customers, 10× the ARPU, no GPU-margin problem, and it validates the cast.
2. **Creator subscription in KES via M-Pesa STK push** (card-only checkout will kill conversion in this market). Low ARPU, high volume, needs your own voice model to be viable.
3. **Metered render credits** — the safety valve under everything else.
4. **Character/voice licensing** later: brands rent Zawadi for an ad read; other apps license the Sheng voice pack.

---

## 11. Risk register (what actually kills this)

| Risk | Severity | Mitigation | Kill signal |
|---|---|---|---|
| **It isn't funny** | Fatal | Kenyan writers' room, 3 beats/week, audio-first testing, laugh proxy = "would you send this to a friend?" | <30% of test viewers forward one clip |
| **Sheng sounds fake** | Fatal | Own fine-tuned voices from real actors; native listening panel; pronunciation overrides | Panel can't identify the accent as Nairobi |
| **Unit economics** | Fatal | Own voice model; per-shot lip-sync tiers; metered pricing | Cost per approved minute > 40% of price |
| **Video vendor churn** | High | Shot bank + audio-first + swappable providers | Any single vendor >50% of COGS |
| **Identity/quality drift** | High | Fixed plates, no free generation in production | Users re-roll >3× per episode |
| **Legal: likeness, voice, facts** | High | Written consents; fictional-cast disclosure; AI-disclosure in metadata + BTS; verified-vs-invented split for factual topics; Kenyan counsel before launch; DPA 2019 treats voice as biometric data ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31)) | Any complaint about a real person |
| **Harmful stereotype / political heat** | High | Character bibles with hard no-go lines; human review before export; no real politicians as characters | One viral backlash |
| **Render latency/UX** | Medium | Preview-first, queue, push, resume, 720p defaults | Drop-off during render >50% |
| **Mobile data cost** | Medium | 720p defaults, <60 MB clips, no autoplay downloads | Users complain about data |
| **Platform policy shifts** | Medium | Downloaded MP4s, no dependence on one API | — |

---

## 12. The 8-week plan

| Week | Build | Prove |
|---|---|---|
| 1 | Cast bible + 4 actor auditions + 10 formats + topic deck | Can four writers make you laugh on paper? |
| 2 | Record 4 × 45 min of actors; consent + buyout signed | Voice asset exists, legally clean |
| 3 | Fine-tune 4 voices; build the line-level table-read tool | Sheng passes a 5-person Nairobi listening panel |
| 4 | Shot bank: 30 plates, one set, 3 camera grammars | A 30-second scene with one moving mouth looks alive |
| 5 | Pilot episode end-to-end, one button, queue, preview cut | **Episode 1 is genuinely funny as audio** |
| 6 | Clips engine + captions + 4 exports + BTS template | One episode → 6 publishable assets |
| 7 | M-Pesa credits, metering, watermark, disclosure metadata | A stranger can pay and export unassisted |
| 8 | 5 creators, 2 weeks, instrumented | Time-to-first-episode, retakes, forwards, willingness to pay |

**The three numbers that decide whether this is a company:** *median time to first exported episode* (<20 min?), *retake rate per approved minute* (<2?), and *forward rate* (does anyone share the clip?).

---

## 13. What I'd tell you if you only remembered one thing

Your idea has a real centre of gravity, and it is not the video. It is **four specific Kenyans who are funny in a language the big labs can't be bothered to learn**. Everything expensive and fragile — 25 minutes of photoreal talking heads, four-way lip-sync, direct publishing — is packaging around that. Build the voices and the writers' room first, prove people laugh, then add faces. If you do it in that order, worst case you own a hit comedy show. If you do it in the other order, worst case you own an expensive demo.
