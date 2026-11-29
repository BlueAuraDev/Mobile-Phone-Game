# Clinical, Academic and Commercial Evidence on Video Games for ADHD (therapeutic games, cognitive training, serious games, engagement, risks and ethics)

Research method note: web search worked throughout; direct page fetches (PubMed/PMC, Springer/Nature, Lancet, FTC, ICO, PLOS, Frontiers, JMIR, STAT) were blocked by this session's network allowlist, so numbers below come from search-result excerpts of those primary sources, plus press/regulatory coverage. Where an excerpt could not confirm a detail, it is listed under Gaps rather than asserted. Date of research: 29 Nov 2026.

---

## KQ1. EndeavorRx / EndeavorOTC (Akili): design, effect sizes, criticisms, and commercial fate

### Takeaway
EndeavorRx (AKL-T01) is a closed-loop adaptive dual-task game (navigation + target discrimination) descended from Gazzaley's NeuroRacer; its pivotal RCT (STARS-ADHD, n=348) produced a small but significant gain on an objective computer attention test (TOVA API; roughly d≈0.3 by my estimate) with no significant between-group differences on any clinician/parent-rated symptom or impairment measure. Despite FDA De Novo authorization (2020), OTC adult clearance (2024) and Japanese approval of the Shionogi version (2025), Akili never found payers, revenue peaked at ~$1.7M (2023), and the company sold for ~$34M in 2024 after a ~$1B SPAC valuation — a cautionary tale that regulatory clearance does not create demand for an ADHD game product.

### Cited Findings

**Origin and design mechanics**
- Akili licensed the technology from Adam Gazzaley's UCSF lab; the NeuroRacer study (Nature) "formed the basis of the patent that Akili's EndeavorRx is based on." NeuroRacer had players discern relevant cues from distracting ones during a driving simulation — [UCSF](https://www.ucsf.edu/news/2020/06/417841/fda-approves-video-game-based-ucsf-brain-research-adhd-therapy-kids)
- The adaptive engine is the "Selective Stimulus Management Engine (SSME)," described in FDA-related documentation as an adaptive algorithm that automatically adjusts game difficulty in a closed-loop system to keep patients within predefined performance bounds, "continuously encouraged to exceed their historic performance." Akili calls it an adaptive "challenge algorithm." Gameplay: steer an airship through levels, avoiding obstacles and collecting tokens (perceptual-discrimination targeting) while navigating (motor task) — two simultaneous tasks "designed to target neural systems ... related to attentional control." Delivered as software-as-a-medical-device on a mobile device at home — [FDA De Novo summary DEN200026 (third-party mirror)](https://fda.innolitics.com/device/DEN200026); [IEEE Spectrum](https://spectrum.ieee.org/amp/video-game-approved-as-prescription-medicine-2650280258); [Akili products page](https://AkiliInteractive.com/products)
- Gazzaley on scope: "there has been much development and many more studies since then – not all of which, including the ADHD research, we did" — [UCSF](https://www.ucsf.edu/news/2020/06/417841/fda-approves-video-game-based-ucsf-brain-research-adhd-therapy-kids)
- Dose: 25 min/day, 5 days/week for 4 weeks in the pivotal trial; "up to 100 missions" in a 4-week treatment in STARS-Adjunct — [Mobihealthnews on STARS-Adjunct](https://mobihealthnews.com/news/full-results-endeavorrx-adjunct-trial-show-longer-benefits-or-without-stimulant-therapy); [Psychiatric Times](https://psychiatrictimes.com/view/new-data-supports-use-of-digital-treatment-for-adhd)
- Pre-FDA the product was called "Project: EVO"; the STARS-ADHD trial compared "Project: EVO therapy with a word-based puzzle game"; Akili also ran EVO in autism (Autism Speaks partnership) and a Pfizer-funded Alzheimer's study — [Mobihealthnews](https://www.mobihealthnews.com/news/study-mobile-gaming-intervention-may-help-children-adhd); [FierceBiotech](https://www.fiercebiotech.com/medical-devices/startup-akili-partners-nonprofit-autism-speaks-to-test-video-game); [IEEE Spectrum](https://spectrum.ieee.org/startup-profile-akili-diagnoses-alzheimers-with-a-game)

**STARS-ADHD pivotal RCT (Kollins et al., Lancet Digital Health 2020; 2:e168–e178)**
- Design: 348 children aged 8–12, off ADHD medication, with baseline TOVA API ≤ −1.8, randomised to AKL-T01 or a digital control (word puzzle game), 4 weeks — [PubMed 33334505](https://pubmed.ncbi.nlm.nih.gov/33334505/); [Lancet Digital Health via DOAJ](https://doaj.org/article/22f93deccb38425aa859a9f4892c3a35)
- Primary outcome (objective, computerised): estimated population median change in TOVA API 0.88 (95% CI 0.24–1.49; p=0.0060) favouring AKL-T01; mean change 0.93 (SD 3.15) vs 0.03 (SD 3.16) — [PubMed 33334505](https://pubmed.ncbi.nlm.nih.gov/33334505/)
- Responder framing used by FDA/UCSF: 47% of EndeavorRx children showed "significant improvement" on TOVA vs 32% on the puzzle game — [UCSF](https://www.ucsf.edu/news/2020/06/417841/fda-approves-video-game-based-ucsf-brain-research-adhd-therapy-kids)
- Secondary outcomes: a Lancet Digital Health commentary states "there were no significant between-group differences in secondary measures (eg, ADHD-RS, CGI-I score, IRS, working memory)"; the FDA-related summary says ADHD-RS Total, ADHD-RS Inattention and IRS only "numerically favored" EndeavorRx. (Rater: the commentary describes ADHD-RS as clinician-rated; FDA summary describes ADHD-RS/IRS as parent/clinician-reported) — [510k.innolitics DEN200026](https://510k.innolitics.com/device/DEN200026); [PMC7861383 commentary](https://pmc.ncbi.nlm.nih.gov/articles/PMC7861383)
- Safety: no serious adverse events or discontinuations — [PubMed 33334505](https://pubmed.ncbi.nlm.nih.gov/33334505/)
- FDA De Novo clearance 15 June 2020, "first digital therapeutic intended to improve symptoms associated with ADHD," based on five clinical studies in >600 children; indicated for ages 8–12, later expanded to 8–17 — [UCSF](https://www.ucsf.edu/news/2020/06/417841/fda-approves-video-game-based-ucsf-brain-research-adhd-therapy-kids); [Managed Healthcare Executive](https://managedhealthcareexecutive.com/view/fda-expands-akili-s-endeavorrx-game-based-digital-therapy-for-adhd-eligibility-to-ages-8-17); [RAPS](https://www.raps.org/resource/first-video-game-based-treatment-gets-go-ahead-fro.html)

**STARS-Adjunct (Kollins et al., npj Digital Medicine 2021) — open-label, with/without stimulants**
- 206 children aged 8–14, 15 sites, 3 months, two 4-week treatment periods separated by a pause. Completion: 195/206 (95%) to Day 28; 186/206 (90%) to Day 56; 179/206 (87%) all 12 weeks. Mean missions played vs a target of up to 100: 135.2 (SD 56.2) on-stimulant cohort; 116.4 (SD 65.7) no-stimulant cohort. IRS, ADHD-RS and CGI-I improved from baseline, were stable during the pause and improved again with the second treatment period. Authors note possible self-selection; no control arm — [Mobihealthnews](https://mobihealthnews.com/news/full-results-endeavorrx-adjunct-trial-show-longer-benefits-or-without-stimulant-therapy); [Psychiatric Times](https://psychiatrictimes.com/view/new-data-supports-use-of-digital-treatment-for-adhd); [Crossref 10.1038/s41746-021-00429-0](https://api.crossref.org/works/10.1038%2FS41746-021-00429-0)

**Adolescent and adult single-arm trials (npj Mental Health Research 2024) and EndeavorOTC**
- Two single-arm trials of AKL-T01 in adolescents and adults; adolescent TOVA Attention Comparison Score gain 2.64, d=0.70 [0.54, 0.87]; the adult TOVA change was described as nearly 7x the change in paediatric trials (different TOVA metric, not directly comparable to STARS-ADHD) — [PubMed 38898133](https://pubmed.ncbi.nlm.nih.gov/38898133/); [npj Mental Health Research](https://link.springer.com/article/10.1038/s44184-024-00075-w)
- STARS-ADHD-Adult (open-label, no control): 221 adults enrolled, 153 completed 6 weeks; significant within-group improvement on ADHD-RS inattention and total (p<0.0001); 32.7% achieved ≥30% ADHD-RS reduction; 72.5% reported some QoL improvement; 5% reported nausea/headache; no serious adverse device events. Company marketing cites "83%" or "85% improvement in ability to focus" depending on the page — [EndeavorOTC research page](https://www.endeavorotc.com/?p=3216); [EndeavorOTC adult study page](https://www.endeavorotc.com/?p=3155); [Managed Healthcare Executive](https://managedhealthcareexecutive.com/view/first-ever-therapeutic-video-game-for-adult-adhd-approved-by-fda); [CNS Spectrums abstract](https://www.cambridge.org/core/journals/cns-spectrums/article/singlearm-pivotal-trial-to-assess-the-efficacy-of-aklt01-a-novel-digital-intervention-for-attention-in-adults-diagnosed-with-attention-deficit-hyperactivity-disorder/46F4D5CEAF7A8025FC3C9640F96DDB1F)
- FDA cleared EndeavorOTC as an over-the-counter DTx for adults with ADHD on 14/18 June 2024 (dates differ by source) — [HMP Global](https://www.hmpgloballearningnetwork.com/site/pcn/news/video-game-treatment-adults-adhd-cleared-fda); [DTx Alliance profile](https://dtxalliance.org/products/endeavorotc/)

**Japan (Shionogi SDT-001 / "ENDEAVORRIDE")**
- Shionogi licensed EndeavorRx for Japan and Taiwan; Phase 3 in 164 children aged 6–17, 25 min/day for 6 weeks, met primary endpoint of ADHD-RS-IV inattention score vs control (note: a clinician/parent-rated endpoint, unlike the US trial's TOVA primary). Japanese manufacturing and marketing approval 13 Feb 2025 (announced 18 Feb 2025) as adjunctive therapy — first therapeutic app in Japan for paediatric ADHD — [Shionogi press release](https://www.shionogi.com/global/en/news/2025/02/20250218.html); [Shionogi PDF](https://www.shionogi.com/content/dam/shionogi/global/news/pdf/2025/2月/E_20250218.pdf); [pharmaphorum](https://pharmaphorum.com/news/shionogi-takes-akilis-adhd-digital-therapy-japan)

**Commercial fate of Akili**
- Akili went public via SPAC in 2022 at ~$1B valuation; revenue 2022: $323,000 (down 40% YoY) — [BioPharma Dive](https://www.biopharmadive.com/news/akili-sell-34m-virtual-therapeutics-digital/717576/); [MedTech Dive 2023](https://www.medtechdive.com/news/akili-cuts-workforce-shift-non-prescription/693545/)
- Core problem: insurers would not cover a software treatment; Akili "failed to gain traction with insurers and other possible customers for the prescription app" — [MedTech Dive](https://www.medtechdive.com/news/akili-cuts-workforce-shift-non-prescription/693545/); [STAT Sept 2023](https://www.statnews.com/2023/09/13/akili-endeavorrx-prescription-business-model-lay-offs/)
- Sept 2023: abandoned the prescription model for direct-to-consumer OTC, laid off ~40% (sales force and market-access teams); EndeavorOTC's first months: >4,000 active subscribers at ~$81.88 average revenue per user — [BioPharma Dive](https://www.biopharmadive.com/news/akili-cuts-workforce-shift-non-prescription/693570/); [MD+DI](https://www.mddionline.com/digital-health/akili-ditches-pdt-otc-cuts-workforce-40); [Behavioral Health Business](https://bhbusiness.com/2023/09/13/akili-bails-on-prescription-digital-therapeutic-route-lays-off-40-of-staff/)
- 2023 revenue: $1.7M total ($1.2M EndeavorOTC, $523K EndeavorRx). April 2024: 46% workforce cut, cuts to promotion of both products, strategic review — [BioPharma Dive](https://www.biopharmadive.com/news/akili-sell-34m-virtual-therapeutics-digital/717576/); [Axios](https://www.axios.com/pro/health-tech-deals/2024/05/01/digital-therapeutics-akili-strategic-options-layoffs); [STAT April 2024](https://www.statnews.com/2024/04/30/akili-interactive-digital-therapeutics-firm-announce-layoffs-restructuring/)
- 29 May 2024: merger agreement with Virtual Therapeutics (a private company making immersive/VR games for mental health): cash tender offer at $0.4340/share, ~4% premium, deal value ~$34M, Akili to become a wholly-owned subsidiary and go private; expected close Q3 2024. Shionogi forgave a $5M debt and paid $10.5M upfront for the Japan version — [Akili 8-K (SEC)](https://www.sec.gov/Archives/edgar/data/0001850266/000114036124027811/ny20030038x1_8k.htm); [STAT](https://www.statnews.com/2024/05/29/virtual-therapeutics-acquire-akili-video-games-adhd/); [MedTech Dive](https://www.medtechdive.com/news/akili-sell-34m-virtual-therapeutics-digital/717570/); [Goodwin](https://goodwinlaw.com/en/news-and-events/news/2024/05/announcements-lifesciences-ma-akili-interactive-to-be-acquired)
- Post-acquisition: a company database lists the acquisition as completed July 2024; EndeavorRx still appears in 2025 payer medical policies (e.g., BCBS TX policy updated through Sept 2025) and the EndeavorRx Prospective Product Registry (NCT05991167, real-world adherence from gameplay data, primary completion Dec 2025) is listed as active-not-recruiting — [CB Insights](https://www.cbinsights.com/company/akili-interactive-labs); [BCBSTX policy PSY301.022](https://medicalpolicy.bcbstx.com/content/dam/bcbs/medicalpolicy/pdf/mental/PSY301.022_2025-12-15.pdf); [Registry listing](https://ctv.veeva.com/study/endeavorrx-r-prospective-product-registry-expedition-endeavorrx)
- Policy tailwind: the CMS 2026 Physician Fee Schedule proposed rule includes a new category for ADHD digital therapeutics, which commentators say could help reimbursement — [HMP Global commentary](https://www.hmpgloballearningnetwork.com/site/pcn/commentary/digital-therapeutics-different-treatment-modality-adhd)

### Inferences
- The pivotal evidence is best described as "improves performance on a computerised attention test" (the kind of near-transfer that brain-training critics predict) rather than "reduces ADHD symptoms as seen by parents or clinicians." The company's symptom claims rest on open-label, uncontrolled studies. My rough effect size from reported means/SDs is d≈0.28 — small; not authoritative.
- The Japanese trial's success on a rated inattention endpoint (vs the US trial's null on ADHD-RS) is the one controlled result suggesting symptom-level transfer, but it is only available via press release; the full paper, blinding of raters, and effect size are not confirmed here.
- Commercially, FDA clearance proved to be a marketing asset but not a reimbursement key; even with OTC pivot and >4,000 paying adult subscribers, ARPU of ~$82 at low volume could not sustain a venture-scale company. For a consumer ADHD game, the lesson is that "clinically validated" positioning is expensive to earn (five trials, De Novo) and did not itself drive adoption.

### Gaps
- Exact Cohen's d / standardized effect sizes for STARS-ADHD secondary outcomes, and the full list of secondary measures with CIs, could not be retrieved (full text blocked).
- No published real-world (post-market) adherence data from the EndeavorRx registry found; trial completion rates (87–95%) are the only adherence figures available.
- Details of the Shionogi Phase 3 (blinding, effect size, publication) not found beyond press summaries.
- Current (2025–26) sales/subscriber figures for EndeavorRx/OTC under Virtual Therapeutics not found.

---

## KQ2. Other ADHD-specific games/apps and their evidence (Mightier, Lumosity/FTC, LumosityRx, CogniFit, Braingame Brian, Plan-It Commander, RECOGNeyes, Antonyms, 2023–2026 entrants)

### Takeaway
Outside Akili, the strongest controlled evidence comes from Dutch academic games (Braingame Brian, Plan-It Commander), which show high compliance and gains on trained skills or unblinded parent ratings but weak or absent blinded symptom transfer; most commercial "brain training" apps (Lumosity pre-2016, CogniFit) have little or no ADHD-specific evidence, and Lumosity's early marketing drew a $2M FTC settlement. The notable new entrant is LumosityRx/Prismira (FDA 510(k), Dec 2025), a sham-controlled adult product whose primary win is again on the TOVA.

### Cited Findings

**Lumosity and the FTC (2016)**
- Jan 2016: Lumos Labs agreed to pay $2M to settle FTC charges of deceptive advertising; a $50M judgment was imposed but suspended due to financial condition; company must notify subscribers and provide easy auto-renewal cancellation — [FTC press release](https://ftc.gov/news-events/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges)
- FTC alleged Lumosity claimed training would improve performance on everyday tasks, at school, work and athletics, and delay age-related decline; "Lumosity simply did not have the science to back up its ads" (Bureau of Consumer Protection director). Described as the first government settlement with a brain-health app maker. Lumos neither admitted nor denied; >13,000 refund checks (~$1.9M) were later sent — [FTC](https://ftc.gov/news-events/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges); [NBC News](https://www.nbcnews.com/business/consumer/lumosity-pay-2m-settle-ftc-charges-over-brain-training-ads-n490571); [Fortune](https://fortune.com/2016/11/16/brain-game-lumosity/)

**LumosityRx / Prismira (Lumos Labs, FDA 510(k) Dec 2025)**
- FDA 510(k) clearance announced 10 Dec 2025 for a prescription digital therapeutic (cleared name Prismira, marketed as LumosityRx) for adults aged 22–55 with primarily inattentive or combined-type ADHD, as part of a wider treatment programme — [BusinessWire](https://www.businesswire.com/news/home/20251210648945/en/Lumosity-Announces-FDA-Clearance-of-LumosityRx-a-Prescription-Digital-Therapeutic-for-Adults-with-ADHD); [Patient Care Online](https://www.patientcareonline.com/view/fda-clears-prescription-digital-therapeutic-lumosityrx-for-adults-with-adhd); [pharmaphorum](https://pharmaphorum.com/news/scoop-lumos-labs-has-fda-nod-adhd-dtx-prismira)
- GAMES Study: randomised, double-blind, sham-controlled; >500 (company says 560) adults, ~15 min/day for 9 weeks, 13 US sites. Primary: TOVA Attention Comparison Score improved 1.1 vs 0.3 for sham (p=0.0149). Secondary: CGI-I superior to control (p=0.0087); 8.7-point QoL gain; ADHD-RS total was secondary — a third-party reproduction of the 510(k) summary reports 30.4% of active subjects had >30% ADHD-RS reduction, but no between-group ADHD-RS difference was found in search results. One outlet notes users "may not show benefits in typical behavioral symptoms" — [Lumosity Rx evidence page](https://www.lumosity.com/en/rx/evidence/); [510k.innolitics K243729](https://510k.innolitics.com/device/K243729); [Yahoo/Medical Device Network](https://www.yahoo.com/news/articles/fda-greenlights-lumos-labs-digital-121817610.html)

**CogniFit**
- CogniFit's ADHD app states it is "for research purposes only" and does not claim to diagnose or treat ADHD; the company's own page says it "does not directly offer a medical diagnosis of ADD/ADHD" — [App Store listing](https://apps.apple.com/us/app/-/id1412022818); [CogniFit ADHD page](https://cognifit.com/adhd)

**Braingame Brian (University of Amsterdam; Dovis et al., PLOS ONE 2015)**
- Double-blind, placebo-controlled RCT; 89 children aged 8–12 with ADHD; three arms — full-active (visuospatial WM + inhibition + cognitive flexibility training), partially-active (WM in placebo mode), full placebo; gamified home-based training, 25 sessions over 5 weeks. Compliance high: only 3% failed compliance criteria — [PMC4386826](https://pmc.ncbi.nlm.nih.gov/articles/PMC4386826); [PubMed 25844638](https://pubmed.ncbi.nlm.nih.gov/25844638/)
- Results: only the full-active group improved on visuospatial short-term and working memory; inhibition/interference control improved in full- and partially-active groups; "transfer to untrained EFs and behaviors was mostly nonspecific." A database summary reports no treatment-by-time interactions for any parent-, teacher- or child-rated ADHD behaviours, EF behaviours, motivational behaviours or problem behaviours (i.e., active did not beat placebo on ratings) — [PubMed 25844638](https://pubmed.ncbi.nlm.nih.gov/25844638/); [Epistemonikos summary](https://www.epistemonikos.org/en/documents/a664c9ed1c796139d1ce410914e65fc977901039)
- Precursor: Prins et al. (2011) RCT showed WM training with game elements vs without produced greater motivation (more time training), better training performance and higher WM scores in children with ADHD; Ninaus et al. 2015 did not replicate in adults — [PubMed 20649448](https://pubmed.ncbi.nlm.nih.gov/20649448/); [JMIR Serious Games 2018 citing](https://games.jmir.org/2018/2/e10/XML)

**Plan-It Commander (Bul et al., JMIR 2016; funded by Johnson & Johnson)**
- 20-week multisite open-label RCT; 170 children aged 8–12 with ADHD; game group n=88 vs treatment-as-usual crossover n=82. At 10 weeks, significantly greater improvement in parent-reported time management (primary; P=.004); other parent-reported secondary gains at P=.04 and P=.02 (social skills / working memory—exact mapping not confirmed from excerpt). Unblinded parents; control group improved after crossing over. Authors: an "effective therapeutic approach as an adjunct intervention" — [JMIR 2016](https://www.jmir.org/2016/2/e26); [PMC4773597](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4773597/); [Bul dissertation](https://repub.eur.nl/pub/95502/Proefschrift-kim-bul-FINAL.pdf)

**RECOGNeyes (University of Nottingham, Wellcome-funded)**
- Eye-tracking-controlled game to train gaze/cognitive control; 2019 study of 28 children with ADHD: 3-week home-based eye-tracking version improved objective impulsivity, fixation control and reaction time, while the same game played with a mouse did not. Small single study; no medication comparison — [Primary Care Companion CNS Disorders 2019](https://www.psychiatrist.com/pcc/eye-tracking-game-for-training-attention-in-adhd/); [PubMed 31274260](https://www.pubmed.gov/31274260/); [Wellcome grant](https://wellcome.org/research-funding/funding-portfolio/funded-grants/recogneyes-remediating-cognitive-control-gaze)

**Antonyms (Italian CNR; Information 2020)**
- Inhibition-training game; proof-of-concept with 16 boys aged 8–11 (8 ADHD, 8 controls): ADHD boys performed worse on both neuropsychological tests and the game; authors call for larger treatment studies. Evidence of discrimination, not treatment — [MDPI Information 2020](https://www.mdpi.com/2078-2489/11/4/230/htm)

**Mightier (Neuromotion; heart-rate biofeedback game platform)**
- Targets emotional dysregulation rather than ADHD core symptoms; child wears HR monitor and learns to lower arousal to keep playing. Registered trials: 183-participant RCT vs treatment-as-usual over 6 months (completed; no results posted); 2,732-participant open-label replication; NCT05260398 8-week waitlist-controlled in-school behaviour study (est. n=43). Company claims support for reducing aggression, oppositional behaviour and parental stress; a retrospective customer-data study relied on parent self-report only; a 2025 systematic review of biofeedback games for youth (incl. Mightier) exists — [ClinicalTrials NCT05260398](https://clinicaltrials.gov/study/NCT05260398); [Veeva registry: Mightier healthcare system RCT](https://ctv.veeva.com/study/a-mightier-healthcare-system); [Open-label registry](https://ctv.veeva.com/study/open-label-mightier-play-in-the-home); [Springer 2025 review](https://link.springer.com/article/10.1007/s10802-025-01387-x)

**Field-level content analysis (2025)**
- A 2025 Frontiers in Psychiatry content analysis of ADHD games: 55% attempt cognitive training (go/no-go, continuous performance, Corsi block paradigms most common); 18% include theta/beta neurofeedback; 27% include novel content (physical exercise, eye-gaze training). Conclusion: "far transfer effects are unconvincing for seminal game elements" and new directions are warranted — [Frontiers in Psychiatry 2025](https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2025.1605744/full)
- A 2025 JMIR Serious Games PRISMA review concludes serious games for children with ADHD "offer benefits for core symptoms while promoting engagement," with reported improvements in attention, hyperactivity-impulsivity, social skills and executive functions (effect sizes and blinding not available from excerpt) — [JMIR Serious Games 2025](https://games.jmir.org/2025/1/e60937)

### Inferences
- A consistent pattern: games win on the task they train (WM span, TOVA, time management as rated by the parent who watched the child play a time-management game) and lose on blinded or distal outcomes. The two products that reached FDA (EndeavorRx, LumosityRx) both chose a computerised attention test as the primary endpoint, which is the endpoint most likely to move.
- Lumos Labs' trajectory (FTC settlement 2016 → sham-controlled RCT → FDA 510(k) 2025) shows the industry's shift from consumer wellness claims to regulated medical claims — but it also means the regulated product's core claim is deliberately narrow ("improves attention functioning as measured by TOVA").

### Gaps
- No peer-reviewed Mightier RCT results located; the Ducharme-authored outcome papers were not surfaced.
- Exact mapping of Plan-It Commander's secondary p-values to outcomes not confirmed.
- No primary-source (FDA 510(k) summary PDF) figures for LumosityRx ADHD-RS between-group results.
- Rapport et al. (2013) meta-analysis details are only known via other papers' descriptions.

---

## KQ3. Commercial games and ADHD outcomes: improvement or just enjoyment?

### Takeaway
There is robust evidence that action video game training improves attentional control in neurotypical young adults (Bavelier/Green), and correlational evidence that child gamers show better visual attention — but no controlled trial of commercial action games, Tetris or Minecraft as an ADHD treatment was found; Minecraft studies are pilots/protocols (one terminated), and ADHD players' documented pattern is higher access and more problematic use, not symptom improvement.

### Cited Findings
- Dye & Bavelier tested children aged 7–17: action-game players showed enhanced performance on all attention aspects tested vs non-gamers, read as possible facilitation of attentional development — but the authors note differences "may reflect pre-existing population differences" (correlational) — [PMC2896828](https://pmc.ncbi.nlm.nih.gov/articles/PMC2896828)
- Causal evidence rests on training studies in young adults: non-gamers trained on first-person action games showed changes in visual attention; reviews in Current Biology (2012) and Neuron (2019) by Bavelier & Green — [PMC2824025](https://pmc.ncbi.nlm.nih.gov/articles/PMC2824025); [UNIGE archive](https://archive-ouverte.unige.ch/unige:128661)
- No Bavelier/Green trial in ADHD samples found; a systematic review on video games as ADHD rehabilitation tools concluded research must still establish whether games can be useful within a neuropsychological rehabilitation programme and examined risk of bias in such evaluations — [PMC4633025](https://pmc.ncbi.nlm.nih.gov/articles/PMC4633025)
- Minecraft: a pilot trial protocol (ADHD medication + Minecraft ≥30 min/day, 5×/week × 4 weeks vs medication alone) reports design only; a Queen's University thesis analysed 26 children aged 8–13 (5 with ADHD) and suggested the stimulating environment "may have narrowed the performance gap" between high and low attention-difficulty children; Spherix's THERAGAME trial (add-on to stimulants) was terminated — [PMC9451009 protocol](https://pmc.ncbi.nlm.nih.gov/articles/PMC9451009); [Queen's thesis](https://queensu.scholaris.ca/items/3567deb8-166a-4406-be2c-b1ac3bee5ea2); [THERAGAME listing](https://ctv.veeva.com/study/therapeutic-gaming-for-the-treatment-of-attention-deficit-hyperactivity-disorder)
- Mazurek & Engelhardt (Pediatrics 2013): 56 boys with ASD, 44 with ADHD, 41 typical (ages 8–18): greater in-room game access and more problematic game use in ASD and ADHD groups; inattentive symptoms predicted problematic use in both clinical groups — [PMC10341796 citing](https://pmc.ncbi.nlm.nih.gov/articles/PMC10341796); [HealthyChildren.org summary](https://www.healthychildren.org/Spanish/News/Paginas/Boys-with-ASD-or-ADHD-are-at-Increased-Risk-for-Problematic-Video-Game-Use.aspx)
- Hyperfocus in adults with ADHD (qualitative, n=7, UK): triggered by task interest, often under time constraint; participants reported minimal control over onset/cessation; adaptive and maladaptive depending on duration/intensity (study did not address gaming) — [Glasgow eprints](https://eprints.gla.ac.uk/392850/)
- Placebo/expectancy in brain-training research: a PNAS study recruited via a "brain training" flyer vs neutral flyer; the former group (n=25) showed a 5–10 point IQ gain after a game, the neutral group none — [STAT 2016](https://www.statnews.com/2016/06/20/brain-training-games-placebo-effect/)

### Inferences
- The "ADHD players enjoy games" evidence is strong and consistent; the "commercial games treat ADHD" evidence is essentially absent. Action-game attention effects have only been demonstrated causally in neurotypical adults, and the attentional subcomponents they improve (visual selective attention, multiple-object tracking) are not the sustained-attention/impulsivity deficits that define ADHD.
- Expectancy effects are large enough (5–10 IQ points) to produce apparent "improvements" in any unblinded ADHD game study — a reason to discount parent-rated, open-label results.

### Gaps
- No Tetris–ADHD study found (search returned nothing).
- No outcome data from Minecraft pilot trials.
- No study of commercial-game effects on ADHD mood outcomes found.

---

## KQ4. Design features driving adherence vs dropout in ADHD game interventions

### Takeaway
ADHD game trials consistently report unusually high adherence (87–97%) when games are home-based, short-session (15–25 min), adaptive, gamified and embedded in a trial with parental/clinical oversight; the only direct experimental test of game elements (Prins 2011) showed they raise time-on-task and training performance in ADHD children. However, no review was found that isolates which specific features (rewards, narrative, adaptive difficulty) drive adherence, and the high trial adherence has not been shown to persist in unsupervised real-world use.

### Cited Findings
- Prins et al. 2011 (RCT, children with ADHD): game-element version of WM training produced more time training, more sequences reproduced with fewer errors, and higher WM scores than the non-game version — [PubMed 20649448](https://pubmed.ncbi.nlm.nih.gov/20649448/)
- Braingame Brian: 25 home sessions over 5 weeks; only 3% failed compliance — [PMC4386826](https://pmc.ncbi.nlm.nih.gov/articles/PMC4386826)
- STARS-Adjunct: 95%/90%/87% retention at 4/8/12 weeks; children played more missions than the protocol target (135 and 116 vs ≤100) — [Mobihealthnews](https://mobihealthnews.com/news/full-results-endeavorrx-adjunct-trial-show-longer-benefits-or-without-stimulant-therapy)
- STARS-ADHD-Adult: 153 of 221 completed (69%) — the lowest completion in the Akili programme, in the unsupervised adult/OTC-style context — [EndeavorOTC research page](https://www.endeavorotc.com/?p=3216)
- EndeavorRx design features cited for engagement: closed-loop difficulty that keeps the player "within predefined performance bounds" so they are "continuously encouraged to exceed their historic performance"; token collection; airship navigation — [FDA DEN200026 mirror](https://fda.innolitics.com/device/DEN200026)
- 2023 systematic review (18 articles) of video-game-based ADHD treatments: interventions "display high adherence to treatment"; the review's PICO asked whether a specific frequency increases adherence and long-term effects — [PMC10636395](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10636395/)
- 2025 JMIR Serious Games review: serious games promote engagement in children with ADHD alongside symptom benefits — [JMIR Serious Games 2025](https://games.jmir.org/2025/1/e60937)
- RECOGNeyes: the input modality mattered — eye-tracking control produced gains while mouse control of the same game did not — [Primary Care Companion 2019](https://www.psychiatrist.com/pcc/eye-tracking-game-for-training-attention-in-adhd/)
- ICO guidance for games (2023) frames engagement mechanics from the other direction: designers should create "natural breaks in play," avoid time-limited offers aimed at children, and consider the impact of "dark nudge technologies used to encourage desired actions from children for commercial benefit" — [ICO 2023](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2023/02/new-guidance-to-industry-issued-for-game-developers-on-protecting-children)

### Inferences
- Features common to the high-adherence trials: fixed short daily dose (15–25 min), finite programme (4–9 weeks), adaptive difficulty that avoids both boredom and failure, immediate performance feedback, collectible tokens/rewards, home delivery on a tablet/phone, and an external accountability structure (trial staff, parents, prescribing clinician). The last factor is confounded with all the others, so trial adherence should not be read as evidence that the game mechanics alone sustain use.
- The drop from ~90% retention (supervised paediatric trials) to ~69% (adult open-label) is consistent with accountability, not game design, carrying much of the adherence.
- Bounded dosing may itself be an adherence feature for ADHD users: an explicit "mission complete, come back tomorrow" structure removes the end-of-session decision that infinite-scroll designs exploit.

### Gaps
- No study found that experimentally compares reward schedules, narrative, or session length for adherence in ADHD players.
- No real-world (non-trial) retention curves for any ADHD game product were located.
- The full text of the 2023 adherence review (frequency recommendations, named games) could not be read.

---

## KQ5. Meta-analytic state of evidence on cognitive-training transfer in ADHD

### Takeaway
Across a decade of European ADHD Guidelines Group meta-analyses the trajectory is unambiguous: large unblinded effects (SMD 0.64, 2013) shrink to small (SMD 0.20, 2015) and then null (SMD 0.12, n.s., 2023) when only probably-blinded raters are counted, while near-transfer to trained working-memory tasks persists; Simons et al. (2016) reached the same conclusion for brain training generally.

### Cited Findings
- Sonuga-Barke et al. 2013 (Am J Psychiatry 170:275–289; EAGG): cognitive training effects on ADHD symptoms with unblinded ratings SMD=0.64 (95% CI 0.33–0.95); concluded better blinded evidence is required before cognitive training can be supported for core symptoms — [PubMed 23360949](https://pubmed.ncbi.nlm.nih.gov/23360949/); [PMC4382075 (Cortese 2015 describing)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4382075)
- Rapport et al. (2013; Florida State CLC) meta-analysis found similar effects over a wider range of outcomes; added only 2 additional peer-reviewed RCTs on core symptoms beyond Sonuga-Barke — [FSU CLC report](https://www.psy.fsu.edu/clc/Publications/CLC_ADHDReport2014.pdf); [PMC4382075](https://pmc.ncbi.nlm.nih.gov/articles/PMC4382075)
- Cortese et al. 2015 (JAACAP; EAGG update, 16 RCTs): despite improving working memory, cognitive training had limited effects on ADHD symptoms by probably-blinded measures (ADHD total SMD=0.20, 95% CI 0.01–0.40); academic effects not significant; suggested multi-process training might optimise transfer — [PMC4382075](https://pmc.ncbi.nlm.nih.gov/articles/PMC4382075)
- Westwood et al. 2023 (Molecular Psychiatry; computerised cognitive training): 36 RCTs, 17 of WM training; probably-blinded outcomes immediately post-treatment showed no effect on ADHD total (SMD=0.12, 95% CI −0.01 to 0.25) or hyperactivity/impulsivity; university summary: "little to no evidence" of benefit — [Molecular Psychiatry 2023](https://link.springer.com/10.1038/s41380-023-02000-7); [Southampton eprints PDF](https://eprints.soton.ac.uk/489024/1/s41380-023-02000-7.pdf); [Southampton news](https://southampton.ac.uk/psychology/news/2023/04/online-cognitive-training.page)
- Simons et al. 2016 (Psychological Science in the Public Interest 17(3)), >130 studies: evidence of benefit beyond trained tasks "inadequate"; conclusion that brain training yields broader cognitive or real-world benefits is "premature at best"; none of the cited studies met all best practices; common flaws were lack of proper control and no objective real-life outcomes; if the goal is the trained task, training may help — [APS](https://www.psychologicalscience.org/publications/brain-training.html); [Illinois news](https://news.illinois.edu/review-finds-little-evidence-that-brain-training-games-yield-real-world-benefits/); [BPS digest](https://www.bps.org.uk/research-digest/brain-training-exercises-just-make-you-better-brain-training-exercises)
- 2025 content analysis of ADHD games: "far transfer effects are unconvincing for seminal game elements" — [Frontiers in Psychiatry 2025](https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2025.1605744/full)

### Inferences
- The blinded-vs-unblinded gap (0.64 → 0.12) is the single most important number for anyone designing or marketing an ADHD game: it quantifies how much apparent benefit is expectancy/observer bias. Any claim resting on parent ratings in an open-label study should be assumed to be inflated by roughly this margin.
- The field's own recommended escape route (Cortese 2015: multi-process training) is what EndeavorRx attempted (dual-task perceptual + motor), and its result was a small objective-test effect without rated-symptom transfer — consistent with Westwood's null.

### Gaps
- Rapport et al. (2013) effect sizes and inclusion details not retrieved directly.
- Westwood 2023 follow-up and academic-outcome SMDs not retrieved (full text blocked).

---

## KQ6. Risks: ADHD and gaming disorder, screen time, and the ethics of ADHD-friendly reward loops

### Takeaway
ADHD is the psychiatric condition most consistently linked to gaming disorder (pooled g≈0.69–0.85 for cross-group differences; one clinical sample found 44% of ADHD youth above the IGD cut-off vs 9.5% of controls), with inattention showing a bidirectional longitudinal relationship and delay aversion/reward sensitivity the proposed mechanisms; longitudinal screen-time studies show modest associations driven by problematic use rather than hours, and there is no peer-reviewed ethics literature specifically on ADHD players and game dark patterns.

### Cited Findings

**Prevalence and association**
- Koncz et al. 2023 (Clinical Psychology Review) meta-analysis: large average difference in gaming-disorder symptom severity between ADHD and non-ADHD individuals (g=0.693) and in ADHD symptom severity between GD and non-GD individuals (g=0.854); authors conclude ADHD screening/treatment among people with GD is necessary — [PubMed 37883910](https://www.pubmed.gov/37883910/); [Edinburgh research portal](https://www.research.ed.ac.uk/en/publications/the-emerging-evidence-on-the-association-between-symptoms-of-adhd/)
- Italian clinical study (Children, 2022): 108 ADHD children/adolescents vs 147 controls, IGDS9-SF: 44% of ADHD group above the IGD cut-off vs 9.5% of controls — [PMC8947564](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8947564/); [MDPI Children](https://www.mdpi.com/2227-9067/9/3/428)
- ICD-11 GD criteria are stricter than DSM-5 IGD: in one study only 20% of children with IGD met GD — so IGD-based rates overstate GD prevalence — [Karger DMJ](https://karger.com/dmj/article/6/4/291/843424/Rate-of-Overlap-between-ICD-11-Gaming-Disorder-and)
- General-population GD prevalence (2021 meta-analysis): 3.05% worldwide, with rates inflated by measurement and sampling issues — [PubMed 33028074](https://pubmed.ncbi.nlm.nih.gov/33028074/)
- Systematic review of adolescents with problematic gaming reports "high prevalence" of ADHD among them — [PubMed 38901145](https://pubmed.ncbi.nlm.nih.gov/38901145/)
- Mazurek & Engelhardt 2013: boys with ADHD had more in-room game access and more problematic use than typically developing boys; inattention predicted problematic use — [PMC10341796](https://pmc.ncbi.nlm.nih.gov/articles/PMC10341796)

**Mechanisms**
- Swiss longitudinal study of young men (Frontiers in Psychiatry 2018; cross-lagged): only the ADHD inattention subscale showed a bidirectional longitudinal relationship with gaming disorder score; "ADHD symptoms may make gaming more attractive, whereas increased gaming may, in turn, exacerbate ADHD symptoms" — [Frontiers in Psychiatry 2018](https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2018.00649/pdf)
- Delay-aversion account: individuals with ADHD prefer smaller immediate rewards to larger delayed ones, and games supply immediate, continuous reward — [CORE paper](https://core.ac.uk/download/162132535.pdf)
- 2025 adolescent dual-systems study: reward sensitivity linearly associated with problematic gaming but curvilinearly with ADHD; inhibitory control correlated with ADHD only — shared and distinct mechanisms — [PsyCh Journal 2025](https://journal.hep.com.cn/psychjournal/EN/10.1002/pchj.70113)
- Emerging-adult study examining inhibitory control deficits, reward sensitivity and temporal processing deficits as pathways from ADHD symptoms to problematic digital media use and gaming — [UvA pure](https://pure.uva.nl/ws/files/298304703/ADHD_symptoms_and_problematic_digital_media_use_in_emerging_adults.pdf)
- ABCD Study analysis: lower bilateral caudate activation during reward anticipation associated longitudinally with video-game addiction symptoms (not ADHD-specific) — [Scientific Reports 2024](https://link.springer.com/10.1038/s41598-024-57041-x)

**Screen time**
- Ra et al. (JAMA 2018): 24-month cohort of LA high-schoolers without baseline ADHD symptoms; OR 1.11 per additional frequent digital media activity for later ADHD symptoms; described as modest and not established as causal — [PMC6553065](https://pmc.ncbi.nlm.nih.gov/articles/PMC6553065)
- 2022 systematic review of longitudinal studies: reciprocal links between digital media and ADHD symptoms; associations more consistent for problematic use than for screen time — [Eur Child Adolesc Psychiatry 2022](https://link.springer.com/article/10.1007/s00787-022-02130-3); [PMC11272698 (2024 review)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11272698)
- Canadian 5-year cohort (~4,000 students): only social media use showed a lagged within-person association with ADHD symptoms, mediated by impulsivity — [Scientific Reports 2023](https://www.nature.com/articles/s41598-023-44105-7)

**Ethics of ADHD-friendly reward loops**
- A 2025 study comparing people with and without ADHD on a mock social-media app found similar recognition of dark patterns, but ADHD participants avoided specific dark patterns more often; "engaging" dark patterns (auto-play, gamification) aim to maintain and increase engagement — [arXiv 2503.05263](https://arxiv.org/html/2503.05263v1)
- Children's-rights analysis (Frontiers Digital Health 2022): children can be "even more susceptible" to manipulative design, though anyone can be — [Frontiers Digital Health 2022](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.822933/pdf)
- Game UX psychologist Celia Hodent questions the popular "dopamine shots" narrative, citing neuroscientist Mark Humphries that "dopamine is released when we receive a reward" is inexact — [Game Developer](https://www.gamedeveloper.com:443/business/ethics-in-the-videogame-industry-a-mythbusting-and-scientific-approach)
- A 2026 study links loot boxes to gaming-addiction outcomes and proposes monetary transparency and value clarity in UI as interventions; a 2026 chapter argues compulsive patterns "necessitate ethical safeguards" and that mechanics create "a culture of constant feedback loops" — [Crossref 10.1145/3744736.3749314](https://api.crossref.org/works/10.1145%2F3744736.3749314); [Springer chapter 2026](https://link.springer.com/chapter/10.1007/978-3-032-12968-0_2)

### Inferences
- ADHD users are simultaneously the population most responsive to game reward structures (hence high trial adherence) and most at risk from them (g≈0.7–0.85; ~4–5x the IGD-positive rate of controls in one clinical sample). The same mechanism — immediate, continuous, variable reward matching delay aversion — explains both; any "ADHD-friendly" design is operating on the exact lever implicated in harm.
- Inattention (not hyperactivity) is the symptom dimension most tied to problematic gaming, which argues for designs that help with task initiation/completion and bounded sessions rather than designs that maximise session length.
- The ethics literature has not yet specifically addressed ADHD players and games; the closest work is on children generally. Designers cannot currently cite an established "ADHD-safe design" standard.

### Gaps
- No meta-analysis pooling the proportion of ADHD individuals meeting ICD-11 GD criteria was found; the 44% figure is IGD (DSM-style), single Italian sample.
- No peer-reviewed study on ADHD players and game-specific dark patterns (as opposed to social media) found.
- No 2024 screen-time/ADHD meta-analysis confirmed.

---

## KQ7. Ethical/regulatory frameworks for vulnerable and neurodivergent players (dark patterns, ICO Children's Code, EU Digital Fairness Act, loot-box actions) and 2024–2026 developments

### Takeaway
The regulatory frame has moved from privacy-centred children's codes (UK ICO Age Appropriate Design Code, 2020; games guidance 2023) toward direct regulation of engagement and monetisation design: the EU Commission's Digital Fairness Act proposal (adopted 11 Nov 2026) would ban pay-to-win/pay-to-progress for minors, require loot-box odds disclosure with an opt-out for all consumers and prohibit loot boxes for minors, and list banned dark patterns in an updatable annex; US FTC enforcement (Epic $245M/$520M, Genshin $20M) targets dark patterns and loot-box purchases by children. None of these frameworks names ADHD or neurodivergence specifically; "vulnerable consumers" is the operative category.

### Cited Findings

**Academic taxonomies**
- Zagal, Björk & Lewis (2013), "Dark Patterns in the Design of Games" (FDG): three categories — temporal (e.g., grinding, playing by appointment), monetary (e.g., pay-to-skip), social capital (e.g., social pyramid schemes) — [DiGRA 2020 paper discussing](https://eprints.whiterose.ac.uk/156460/1/DiGRA_2020_paper_189.pdf); [arXiv 2412.05039](https://arxiv.org/pdf/2412.05039)
- Critique: a DiGRA 2020 paper argues dark game design patterns are "not a productive starting point for the ethical analysis of game design" — [DiGRA 2020](https://eprints.whiterose.ac.uk/156460/1/DiGRA_2020_paper_189.pdf)
- darkpattern.games: user-rated database using Zagal's three categories plus a fourth "psychological" category; binary presence ratings; games sorted "dark" vs "healthy"; began with iOS/Android because "this is where most dark patterns appear"; a 2024 arXiv study used its data (52,111 mobile games as of June 2024); a Hacker News commenter claims the scraper broke and listings are out of date (unverified) — [Deceptive.design article](https://deceptive.design/articles/dark-pattern-games-resource-for-gamers-wanting-to-avoid-dark-patterns/); [arXiv 2412.05039](https://arxiv.org/html/2412.05039v1); [HN thread](https://hn.svelte.dev/item/45947761)
- NYU Stern BHR working group feedback to the EU: the design dynamic "creates strong incentives for game providers to use manipulative and exploitative design strategies, notably 'dark patterns' (Zagal et al., 2013; Hodent, 2019)" — [NYU Stern feedback PDF](https://bhr.stern.nyu.edu/wp-content/uploads/2025/10/Feedback-to-EU-Commission-Digital-Fairness-Act.pdf)

**UK ICO Age Appropriate Design Code ("Children's Code") and 2023 games guidance**
- Code set out Jan 2020 as a statutory code of practice backed by data-protection law (a lawyer quoted by TechCrunch: "just a code of practice") — [TechCrunch 2020](https://techcrunch.com/2020/01/22/uk-watchdog-sets-out-age-appropriate-design-code-for-online-services-to-keep-kids-privacy-safe)
- Standard 13 (nudge techniques): do not use nudges to lead children to provide more data, weaken privacy protections, or misstate their age — [ICO Standard 13](https://ico.org.uk/for-organisations/guide-to-data-protection/ico-codes-of-practice/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques); [ICO audit toolkit](https://ico.org.uk/for-organisations/advice-and-services/audits/data-protection-audit-framework/toolkits/age-appropriate-design/nudge-techniques/)
- Feb 2023 games guidance: identify under-18s with reasonable certainty; ensure games are not harmful to wellbeing, e.g., by "creating natural breaks in play"; behavioural profiling for marketing off by default; assess time-limited offers aimed at children; consider "dark nudge technologies used to encourage desired actions from children for commercial benefit, such as in-game purchases"; disclose loot-box odds before purchase and keep loot-box use to a minimum — [ICO news 2023](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2023/02/new-guidance-to-industry-issued-for-game-developers-on-protecting-children); [ICO top tips for games designers](https://ico.org.uk/for-organisations/childrens-code-hub/top-tips-for-games-designers-how-to-comply-with-the-children-s-code); [Inside Privacy](https://www.insideprivacy.com/childrens-privacy/uk-information-commissioners-office-publishes-guidance-for-video-game-developers-and-designers-to-improve-data-protection-in-their-services/)

**EU Digital Fairness Act (DFA)**
- Public consultation July–Oct 2025 drew >3,300 responses; proposal adopted by the Commission 11 Nov 2026; targets dark patterns, addictive design and overspending practices, with children and vulnerable consumers among protected groups — [Lewis Silkin (Nov 2026)](https://www.lewissilkin.com/insights/2026/11/12/come-on-now-play-fair-what-the-digital-fairness-act-means-for-video-games-102o9e6); [Chambers](https://chambers.com/articles/digital-fairness-act-what-the-public-consultation-tells-the-video-game-industry)
- Game-specific provisions as reported: loot boxes must show odds, cannot be offered to minors, and any consumer can switch them off; Article 15 covers paid variable-reward systems (loot boxes, wheels of fortune, card packs); pay-to-win and pay-to-progress mechanics banned for minors; banned dark patterns listed in an annex the Commission can update; industry bodies (Video Games Europe) strongly opposed — [Korben](https://korben.info/en/europe-digital-fairness-act-dark-patterns-loot-boxes.html); [Pinsent Masons](https://www.pinsentmasons.com/out-law/analysis/digital-fairness-act-proposal-puts-video-game-monetisation-models-in-focus); [80.lv](https://80.lv/articles/what-is-the-eu-s-digital-fairness-act-what-it-means-for-games)
- Researchers' feedback: DSA, DMA, Data Act and AI Act already prohibit some dark patterns; DFA should harmonise and clarify application to games — [NYU Stern feedback](https://bhr.stern.nyu.edu/wp-content/uploads/2025/10/Feedback-to-EU-Commission-Digital-Fairness-Act.pdf)
- Note: sources conflict on whether the final text contains outright bans vs transparency duties; the proposal must still pass Parliament and Council — [80.lv](https://80.lv/articles/what-is-the-eu-s-digital-fairness-act-what-it-means-for-games)

**Loot-box and dark-pattern enforcement**
- FTC v. Epic Games: $520M total (record $275M COPPA penalty plus $245M refunds for dark patterns/unwanted charges), finalised 2023 — [NPR](https://www.npr.org/transcripts/1157279984); [FTC gaming page](https://www.ftc.gov/gaming)
- FTC v. HoYoverse (Genshin Impact): $20M, data deletion, restrictions on children's loot-box purchases via virtual currency — [ESRB Privacy Certified blog](https://esrb.org/privacy-certified-blog/a-kids-privacy-adventure-exploring-the-ftcs-privacy-and-lootbox-case-against-genshin-impact)
- Belgium: Gaming Commission ruled real-money loot boxes are gambling (prohibited unless licensed), regardless of cash-out — [Verdict](https://www.verdict.co.uk/belgium-loot-box-ban/); [GamesRadar](https://gamesradar.com/belgium-deems-loot-boxes-dangerous-to-children-and-society-threatens-publishers-with-prison-and-fines)
- Netherlands: 2019 EA/FIFA fine overturned on appeal; six parties filed a motion for stricter rules/possible ban — [PC Gamer](https://pcgamer.com/the-netherlands-moves-toward-an-outright-loot-box-ban)
- UK: DCMS convened an industry technical working group (self-regulation route); Australia proposed barring loot-box sales to minors (enactment not confirmed) — [Stanford TTLF WP (Xiao)](https://law.stanford.edu/wp-content/uploads/2023/12/TTLF-WP-110-Xiao.pdf); [PC Gamer legal status](https://pcgamer.com/uk/the-legal-status-of-loot-boxes-around-the-world-and-whats-next)

**2024–2026 ADHD DTx developments (summary)**
- June 2024: EndeavorOTC OTC clearance (adults) — [HMP Global](https://www.hmpgloballearningnetwork.com/site/pcn/news/video-game-treatment-adults-adhd-cleared-fda)
- July 2024: Akili acquired by Virtual Therapeutics — [BioPharma Dive](https://www.biopharmadive.com/news/akili-sell-34m-virtual-therapeutics-digital/717576/)
- Feb 2025: Japan approves Shionogi's ENDEAVORRIDE — [Shionogi](https://www.shionogi.com/global/en/news/2025/02/20250218.html)
- Dec 2025: FDA 510(k) for LumosityRx/Prismira (adults 22–55) — [BusinessWire](https://www.businesswire.com/news/home/20251210648945/en/Lumosity-Announces-FDA-Clearance-of-LumosityRx-a-Prescription-Digital-Therapeutic-for-Adults-with-ADHD)
- 2026: CMS proposed PFS category for ADHD digital therapeutics — [HMP Global commentary](https://www.hmpgloballearningnetwork.com/site/pcn/commentary/digital-therapeutics-different-treatment-modality-adhd)
- Nov 2026: EU DFA proposal adopted — [Lewis Silkin](https://www.lewissilkin.com/insights/2026/11/12/come-on-now-play-fair-what-the-digital-fairness-act-means-for-video-games-102o9e6)

### Inferences
- A mobile game marketed as "ADHD-friendly" sits squarely in the DFA's "vulnerable consumer" and ICO "children" categories if it reaches under-18s; the practical compliance floor emerging across jurisdictions is: no loot boxes/variable paid rewards for minors, odds disclosure, no time-limited pressure offers to children, natural session breaks, profiling off by default, no pay-to-win for minors.
- Zagal's taxonomy maps directly onto ADHD vulnerabilities: temporal patterns (appointment mechanics, streak loss) exploit time-blindness and delay aversion; monetary patterns exploit impulsivity; social patterns exploit rejection sensitivity — but this mapping is my inference; no source makes it explicitly.
- None of the regulatory texts reference ADHD, so a developer wishing to claim "ethical for ADHD players" has no standard to certify against; the nearest proxies are the ICO games guidance and the DFA annex.

### Gaps
- Full text of the DFA proposal (article numbers, penalties, timeline) not retrieved; provisions above are from law-firm and press summaries that partly conflict.
- Current UK and Australian loot-box legal status (2024–26) not confirmed.
- No ethical framework specifically for neurodivergent players found in peer-reviewed or regulatory sources.
- No 2026 FDA ADHD DTx clearances beyond LumosityRx were found in search results; FDA databases were not directly queried.
