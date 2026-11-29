# Neuroscience and Psychology of ADHD as it Relates to Video Game Engagement

Scope note: these notes cover attention, reward processing, dopamine, motivation, hyperfocus, time perception, working memory/executive function, flow, emotional regulation and problematic-gaming risk in ADHD, and map each mechanism onto game design properties. Research tooling constraint: full-text fetches from pmc.ncbi.nlm.nih.gov were blocked by the session's network allowlist, so findings below are drawn from PubMed abstracts, publisher pages, institutional repositories and reputable secondary summaries rather than complete full texts. Where a figure comes from an abstract or secondary summary rather than a verified full text this is flagged. Sample populations (child vs adult) are noted for each study where known.

Reading guide for the report writer: findings are tagged [ESTABLISHED] (replicated / meta-analytic), [EMERGING] (peer-reviewed but few studies or small samples), or [POPULAR / WEAK EVIDENCE] (widely repeated clinical or lay claim without controlled evidence).

---

## Key Question 1: Reward sensitivity and delay discounting in ADHD, and implications for feedback timing in games

### Takeaway
It is one of the most robust findings in ADHD cognitive research that people with ADHD discount delayed rewards more steeply and are more averse to waiting than controls (meta-analytic effect sizes around d/g = 0.43-0.50, moderate), and fMRI meta-analysis shows reduced ventral striatal response during reward *anticipation* (d = 0.48-0.58). The implication for games is that reward must be immediate, frequent and tangible (real rather than hypothetical), because the ADHD deficit is specifically in bridging the gap between a cue/effort and a delayed payoff, which is exactly the gap games collapse.

### Cited Findings

**Delay discounting / delay aversion [ESTABLISHED]**
- A 2016 meta-analysis of case-control studies (Jackson & MacKillop) screened 567 candidate articles, retained 21 independent investigations yielding 25 case-control comparisons (total N = 3,913), and concluded that monetary delay discounting is significantly elevated in individuals with ADHD compared with controls; publication-bias tests were included. — [PubMed 27722208](https://www.pubmed.gov/27722208/); [PMC5049699](https://pmc.ncbi.nlm.nih.gov/articles/PMC5049699)
- Pooled effect size for case-control delay discounting is cited as Cohen's d = 0.43; a separate meta-analysis reported comparable effect sizes for delay of gratification (g = 0.47) and delay discounting (g = 0.50) in ADHD. — [Springer review, Current Addiction Reports 2024](https://link.springer.com/article/10.1007/s40429-024-00558-y); [PMC5468500](https://pmc.ncbi.nlm.nih.gov/articles/PMC5468500)
- Marx et al. (2018, Journal of Attention Disorders) compared two paradigms, the simple choice-delay paradigm (SCP, the classic delay-aversion task) and the temporal discounting paradigm (TDP), across 37 group comparisons (22 SCP; 15 TDP) with 3,763 participants (53% ADHD). A key moderator: offering *real* rewards in the SCP almost doubled the odds ratio for ADHD participants choosing the immediate reward. — [University of Southampton eprint 420008](https://eprints.soton.ac.uk/420008); [core.ac.uk PDF](https://core.ac.uk/download/154836386.pdf)
- Gender moderator: Doidge's meta-analysis (Melbourne) found males with ADHD were more likely to choose larger delayed rewards than females with ADHD (i.e. the delay-aversion effect may be stronger in females). Sample mix across studies was predominantly children/adolescents. — [University of Melbourne repository](https://minerva-access.unimelb.edu.au/server/api/core/bitstreams/7b5a0986-9c2d-593e-9899-c9aa3f0bc927/content)

**Striatal reward anticipation [ESTABLISHED, medium effect]**
- Meta-analysis of fMRI reward-anticipation studies in ADHD (Plichta & Scheres, Neurosci Biobehav Rev 2014) found a significant medium effect size (Cohen's d = 0.48-0.58) for ventral-striatal hyporesponsiveness during reward anticipation in ADHD. — [PMC3989497](https://pmc.ncbi.nlm.nih.gov/articles/PMC3989497)
- Nuance: one study reported reward anticipation elicited decreased ventral-striatal responsiveness in *adults* but *not* in children with ADHD combined type, suggesting the anticipation deficit may be developmentally emergent or more prominent in adults. — [PMC3989497](https://pmc.ncbi.nlm.nih.gov/articles/PMC3989497)
- Furukawa et al. (2014, PLoS ONE; children) found increased BOLD responses in right ventral and left dorsal striatum to reward anticipation in controls but not in the ADHD group, consistent with a hypodopaminergic anticipation signal. — [OIST repository PDF](https://oist.repo.nii.ac.jp/record/1555/files/Furukawa-2014-Abnormal%20striatal%20BOLD%20responses.pdf); [PMC3935853](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3935853/)
- Caveat: the literature on striatal activation is described as inconsistent across studies. — [PMC3989497](https://pmc.ncbi.nlm.nih.gov/articles/PMC3989497)

**Dopamine Transfer Deficit (DTD) theory [FOUNDATIONAL THEORY; human evidence mixed]**
- Tripp & Wickens (2008, J Child Psychol Psychiatry) proposed that in children with ADHD there is diminished *anticipatory* dopamine cell firing: normally the phasic dopamine response transfers from the reward itself to the cues that predict it; in ADHD this transfer is impaired, so behaviour is only reinforced when reward is actually delivered, close in time to the behaviour. — [PubMed 18081766](https://pubmed.ncbi.nlm.nih.gov/18081766/); [Tripp & Wickens 2009 PDF](https://einsteinmed.edu/uploadedFiles/departments/neurology/Divisions/Child_Neurology/Child_Neurology_References/Executive_Fnc/Tripp.ADHD.pdf); [Tripp & Wickens 2012, Neurotherapeutics](https://pmc.ncbi.nlm.nih.gov/articles/PMC3441939)
- Supporting evidence is largely from the spontaneously hypertensive rat (SHR) model, which shows a dopamine transfer deficit and preference for immediate over delayed reward; the authors suggest methylphenidate may compensate for the deficit. — [Behavioral and Brain Functions 2009](https://behavioralandbrainfunctions.biomedcentral.com/track/pdf/10.1186/1744-9081-5-7)
- Hulsbosch, Tripp et al. (2021 systematic review of ADHD and instrumental learning) found very few and highly heterogeneous human studies with inconsistent findings, so the DTD remains a theory with indirect rather than direct human support. — [KU Leuven Lirias](https://lirias.kuleuven.be/retrieve/619035)

**Is ADHD a "dopamine deficit"? [CONTESTED]**
- Volkow et al. PET studies in medication-naive adults found reduced dopamine transporter (DAT) and D2/D3 receptor availability in the nucleus accumbens, caudate and midbrain, and argued that a *motivation* deficit may contribute as much as an attention deficit to ADHD symptoms. — [PMC2958516](https://pmc.ncbi.nlm.nih.gov/articles/PMC2958516); [JAMA 2009](https://jamanetwork.com/journals/jama/article-abstract/184547); [OSTI](https://www.osti.gov/biblio/987793)
- Volkow's own team concluded DAT levels alone cannot account for severity of inattention. — [Brookhaven National Lab news](https://www.bnl.gov/newsroom/news.php?a=110565)
- A Cambridge PET study (del Campo et al., 2013) found methylphenidate increased striatal dopamine to a similar degree in ADHD and controls, suggesting no underlying dopamine *deficiency* in the ADHD patients; the authors said the claim that ADHD results from fundamental abnormalities in dopamine transmission is questionable. — [University of Cambridge news](https://www.cam.ac.uk/research/news/imaging-study-shows-dopamine-dysfunction-is-not-the-main-cause-of-attention-deficit-hyperactivity)
- A 2024 Frontiers in Psychiatry review notes there is "no clear consensus what the DA hypothesis of ADHD specifically refers to", that psychostimulants improve attention in healthy children as well as those with ADHD (arguing against a simple deficit account), and that replication of DAT findings has been mixed, with one follow-up suggesting methylphenidate *increases* rather than decreases DAT density. — [Frontiers Psychiatry 2024](https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2024.1492126/full); [PubMed 39619336](https://pubmed.ncbi.nlm.nih.gov/39619336/); [PMC4125626](https://pmc.ncbi.nlm.nih.gov/articles/PMC4125626)

**Game-performance evidence [EMERGING]**
- Shaw, Grayson & Lewis (2005, Journal of Attention Disorders 8(4):160-168; children) found no difference in inhibitory performance between children with ADHD and controls while playing commercial video games, and children with ADHD performed better on a Pokemon-style game version of the Conners CPT than on the standard CPT. — [NTU IRep 8507](https://irep.ntu.ac.uk/id/eprint/8507/); [Open University thesis](https://oro.open.ac.uk/54619)
- Bioulac et al. (2012, Journal of Attention Disorders; children) is titled "Video game performances are preserved in ADHD children compared with controls" (abstract not retrieved; title only). — [UCSB Center for Digital Games Research listing](https://cdgr.ucsb.edu/node/742)

### Inferences
- Because the ADHD deficit is in *anticipatory* reward signalling (DTD; striatal anticipation hypoactivity), games that make the reward itself arrive immediately after the action (score pop, sound, particle burst, instant unlock) sidestep the deficit rather than fighting it. Delays between action and reward of even seconds likely weaken reinforcement disproportionately for ADHD players.
- The Marx et al. finding that *real* rewards doubled the delay-aversion effect suggests that in-game rewards should feel concrete and consumable now (something usable immediately), not abstract points redeemable later.
- Steeper discounting implies that long reward horizons (daily/weekly quests, season passes, long grinds) will be *less* motivating for ADHD players than for neurotypical players unless broken into dense chains of short-horizon sub-rewards.
- The "dopamine deficit" framing is useful shorthand for design but should not be stated as settled science; the more defensible framing is "altered reward timing and anticipation signalling".

### Gaps
- Could not retrieve Sonuga-Barke's primary delay-aversion papers directly (the construct is covered via Marx et al. 2018's SCP paradigm).
- No study was found that directly manipulates feedback latency in a game and measures ADHD engagement; the feedback-timing implication is an inference from laboratory delay-discounting tasks.
- Exact pooled d for the 2013 adult working-memory/reward adult-only analyses not retrieved.

---

## Key Question 2: What is hyperfocus, how common is it in ADHD, and what triggers/sustains it?

### Takeaway
Hyperfocus is a state of intense, prolonged, hard-to-interrupt concentration with reduced awareness of time and surroundings; it is not a DSM criterion, has only had an operational definition since Ashinoff & Abu-Akel (2019), and adults with ADHD reliably self-report more of it than controls, though at least one study found no group difference in *frequency* once ADHD diagnosis rather than symptom score was used. It is triggered primarily by intrinsically interesting, immediately rewarding tasks (video games are the most frequently cited trigger) and is distinct from, and in some studies inversely related to, flow.

### Cited Findings
- Ashinoff & Abu-Akel (2019, Psychological Research, "Hyperfocus: the forgotten frontier of attention") note that few studies have explicitly examined hyperfocus and many ADHD papers describe it without an operational definition; they propose one and examine hyperfocus-related symptoms in ADHD, autism and schizophrenia. — [Springer](https://link.springer.com/article/10.1007/s00426-019-01245-8); [PMC7851038](https://pmc.ncbi.nlm.nih.gov/articles/PMC7851038)
- Hupfeld, Abagis & Shah (2019, ADHD Attention Deficit and Hyperactivity Disorders) developed the Adult Hyperfocus Questionnaire; hyperfocus is described as intense concentration marked by timelessness, neglect of personal needs, difficulty switching tasks and fixation on minutiae. Adults with ADHD scored higher than those without, and higher ADHD symptom levels predicted higher hyperfocus scores (adult sample). — [University of Michigan Deep Blue](https://deepblue.lib.umich.edu/bitstream/handle/2027.42/169422/quynht.pdf?sequence=1); [University of Glasgow eprint 392850](https://eprints.gla.ac.uk/392850/1/392850.pdf)
- Ozel-Kizil et al. (2016; adults) found participants with a clinical ADHD diagnosis scored higher on a hyperfocus scale. — [summarised in RUG thesis](https://gmwpublic.studenttheses.ub.rug.nl/700/1/S3946673_ESnoeren_THESIS_FINAL.docx.pdf) [secondary source]
- Conflicting: a 2020 study (Groen et al.) found people with a clinical ADHD diagnosis did *not* hyperfocus more often than matched controls, although ADHD symptom scores still related to hyperfocus (adults). — [RUG thesis summary](https://gmwpublic.studenttheses.ub.rug.nl/700/1/S3946673_ESnoeren_THESIS_FINAL.docx.pdf) [secondary source: student thesis]
- Hyperfocus is frequently linked to ADHD but is not a diagnostic criterion; a Glasgow qualitative study argues current quantitative tools may miss how adults with ADHD actually experience it, and describes hyperfocus as helpful or harmful depending on context and as distinct from the positive flow state. — [University of Glasgow eprint 392850](https://eprints.gla.ac.uk/392850/1/392850.pdf)
- A Canadian undergraduate study (N = 215) found hyperfocus and flow are distinct; higher hyperfocus tracked with more perseveration and *less* flow; students with ADHD symptoms reported more hyperfocus and lower levels of most flow dimensions. — [CHADD Attention article](https://chadd.org/attention-article/hyperfocus-in-college-students-with-adhd/); [CHADD PDF](https://chadd.org/wp-content/uploads/2023/01/ATTN_2_2023-Hyperfocus-in-College-Students-with-ADHD.pdf)
- Framing: CHADD-hosted work frames ADHD as difficulty *regulating* attention rather than a deficit of attention per se, with hyperfocus as the other face of distractibility. — [CHADD](https://chadd.org/attention-article/hyperfocus-in-college-students-with-adhd/)
- Wikipedia (secondary) summarises that hyperfocus is commonly reported during video games, screen activities and hobbies; this matches the clinical literature but a primary prevalence-by-trigger figure was not found. — [Wikipedia: Hyperfocus](https://Www.wikipedia.org/wiki/Hyperfocus) [secondary]

### Inferences
- Hyperfocus appears to be a function of ADHD *symptom load* (dimensional) rather than a binary diagnostic feature; game designers should expect a spectrum, not a switch.
- The triggers identified in the hyperfocus literature (intrinsic interest, immediate reward, timelessness, difficulty disengaging) are almost a point-by-point description of a well-designed game loop, which explains why games are the canonical hyperfocus trigger.
- Because hyperfocus is associated with neglect of needs and difficulty switching, "healthy" game design for ADHD players should include graceful stopping points and exit cues (see Key Question 7).

### Gaps
- No peer-reviewed prevalence figure (percentage of adults or children with ADHD who experience hyperfocus) was found; existing studies report mean-score differences, not prevalence.
- Virtually all hyperfocus research is on adults/undergraduates using self-report; no child studies or physiological measurement studies were found.
- The proposed neural mechanisms in Ashinoff & Abu-Akel (dopamine/locus coeruleus-norepinephrine) could not be verified because the full text was blocked.

---

## Key Question 3: How do ADHD brains respond to novelty vs repetition, and what does that mean for content variety?

### Takeaway
Elevated novelty seeking is robustly observed in ADHD and one adult fMRI study links it to aberrant substantia nigra / ventral tegmental area (dopaminergic midbrain) novelty processing; combined with steeper reward discounting, this implies ADHD players habituate faster to repeated reward and benefit from frequent novelty injections, though the direct evidence base is small.

### Cited Findings
- Novelty seeking is described as "robustly observed in ADHD". An fMRI study of 30 adults with ADHD using a reinforcement-learning task found heightened novelty seeking and pointed to aberrant SN/VTA novelty processing; the authors call novelty processing in ADHD "a related, but critically underexplored, component of reward dysfunction" (adult sample, n=30). [EMERGING] — [PMC8027205](https://pmc.ncbi.nlm.nih.gov/articles/PMC8027205)
- Dodson's clinical model names novelty as one of four motivational triggers (interest, challenge, novelty, urgency) [POPULAR / WEAK EVIDENCE; see KQ3 note below]. — [ADDitude: Secrets of the ADHD Brain](https://additudemag.com/secrets-of-the-adhd-brain/)
- The 2024 Frontiers review on the dopamine hypothesis notes stimulants improve attention in both healthy and ADHD children, consistent with arousal/novelty-regulation accounts rather than pure deficit accounts. — [Frontiers Psychiatry 2024](https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2024.1492126/full)

**"Interest-based nervous system" (Dodson) [POPULAR / WEAK EVIDENCE]**
- The term was coined by psychiatrist William Dodson from clinical practice, not from controlled research; sources describing it state this explicitly ("Dodson's framework comes from his clinical practice rather than research studies"). It proposes ADHD motivation is driven by interest, challenge, novelty and urgency rather than importance/consequences. — [Neurodivergent Insights](https://neurodivergentinsights.com/interest-based-nervous-system/); [ADDitude](https://additudemag.com/secrets-of-the-adhd-brain/)
- No controlled study testing the model directly was found; the only formal-looking record (Zenodo, June 2026) reports no data and has unclear authorship. — [Zenodo record](https://zenodo.org/records/20525778)
- The model is consistent in spirit with the delay-aversion and reward-anticipation literature (KQ1) and with hyperfocus triggers (KQ2), but that is convergence of framing, not empirical validation.

### Inferences
- Content variety should be scheduled at a higher cadence for ADHD players: new mechanics, visual themes, enemy types, or modifiers introduced before habituation sets in, rather than long stretches of identical loops.
- Variable/unpredictable reward schedules exploit the novelty response; this is a double-edged lever (see KQ7 on compulsion).
- Novelty can substitute for difficulty as a source of engagement: a familiar mechanic in a new skin can re-engage without raising frustration (relevant to KQ8).

### Gaps
- No meta-analysis of novelty/sensation seeking in ADHD was found; the striatal meta-analysis (Plichta & Scheres 2014) covers reward anticipation, not novelty.
- No study of habituation rates to repeated game stimuli in ADHD was found.
- Dodson's model: no peer-reviewed empirical test found; should be presented as a clinically popular heuristic.

---

## Key Question 4: ADHD and time perception ("time blindness"), and how games exploit or help with this

### Takeaway
Timing deficits in ADHD are meta-analytically established in children and adolescents (55-study and 27-study meta-analyses) across duration estimation, production and discrimination, with ADHD participants over-estimating durations (consistent with a "faster internal clock") and showing less precise timing; adult evidence is sparse. Games both exploit this (hyperfocus + no external time cues = lost hours) and can scaffold it (visible timers, session-length structure).

### Cited Findings
- Marx et al. (2021, Journal of the American Academy of Child & Adolescent Psychiatry) pooled 55 studies (from 2,266 records) covering millisecond-to-seconds ranges and found meta-analytic evidence of a broad range of timing deficits in ADHD, including less accurate time estimation and production, interpreted as a faster internal clock. [ESTABLISHED] — [University of Southampton eprint 456003](https://eprints.soton.ac.uk/456003); [DOCX](https://eprints.soton.ac.uk/456003/1/Altered_Perceptual_Timing_Abilities_in_Attention_Deficit_Hyperactivity_Disorder.docx)
- Zheng et al. (2020, Journal of Attention Disorders; children and adolescents) meta-analysed 27 studies (1,620 ADHD vs 1,249 controls): children with ADHD judged time less accurately and less precisely and tended to overestimate durations; group differences were not moderated by task type or stimulus modality. [ESTABLISHED, child/adolescent] — [HKU Scholars Hub](https://hub.hku.hk/handle/10722/309307); [CADDRA summary](https://www.caddra.ca/time-perception-deficits-in-children-and-adolescents-with-adhd-a-meta-analysis/)
- Mette (2023, narrative review of adult ADHD): "the number of studies on time perception in adult ADHD is very scarce". — [PMC9962130](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9962130/)
- Hyperfocus, as operationalised by Hupfeld et al., explicitly includes "timelessness" as a core feature (adults). — [Glasgow eprint](https://eprints.gla.ac.uk/392850/1/392850.pdf)
- Note on terminology: "time blindness" is a clinical/lay term (popularised by Russell Barkley) rather than a term used in the meta-analyses, which refer to "timing deficits" and "time perception deficits". No primary Barkley source was retrieved in this search.

### Inferences
- Over-estimation of short durations plus "timelessness" during hyperfocus means ADHD players are poor at self-monitoring session length; absent external cues they will under-estimate how long they have played.
- Games can *help* by making time visible and chunked: short rounds with explicit durations, visible session timers, natural break points after each round, and "you've played X minutes" nudges.
- Games can *exploit* this by removing time cues (no clock, endless loops, auto-continue). An ADHD-friendly design brief would explicitly avoid these.
- Short, bounded rounds also match the faster-internal-clock finding: an ADHD player may subjectively experience a 60-second round as longer than a neurotypical player would.

### Gaps
- No study was found that measures how long ADHD players actually play relative to intended duration, or that tests whether in-game timers reduce over-play in ADHD.
- Adult meta-analytic evidence on timing deficits does not exist as of the 2023 review.

---

## Key Question 5: Executive function (working memory, task initiation, task switching) and implications for game complexity, rule load and UI

### Takeaway
Executive function deficits in ADHD are meta-analytically established with moderate effect sizes (overall ~0.45; working memory ~0.54; set shifting d = 0.65 in adults; inhibition and vigilance also consistently affected), but they are not universal within ADHD. For games this argues for low simultaneous rule load, externalised state (on-screen reminders of goals/resources rather than memorised), minimal mode-switching, and clear single-step onboarding.

### Cited Findings
- Willcutt et al. (2005, meta-analysis of 83 studies, mostly children) found the strongest and most consistent ADHD effects on response inhibition, vigilance, working memory and planning, but concluded EF deficits are neither necessary nor sufficient to cause all cases of ADHD (only a minority of individuals with ADHD show clinically significant EF impairment on a given task). [ESTABLISHED, foundational] — [PubMed 15950006](https://pubmed.ncbi.nlm.nih.gov/15950006/)
- Alderson et al. (2013, Neuropsychology; adults) meta-analysed 38 studies of working memory in adults with ADHD and found moderate between-group effects across both phonological and visuospatial domains; task variables explained significant variability between studies. [ESTABLISHED, adult] — [PubMed 23688211](https://pubmed.ncbi.nlm.nih.gov/23688211/)
- Pievsky & McGrath (2018, Archives of Clinical Neuropsychology), a review of 34 meta-analyses, reports an overall mean neurocognitive effect of 0.45, with working memory among the domains above 0.50 (0.54 when weighted by study count); age moderated the diagnosis-cognition relationship. [ESTABLISHED] — [PubMed 29106438](https://pubmed.ncbi.nlm.nih.gov/29106438/); [OUP](https://academic.oup.com/acn/article/33/2/143/3926568)
- Boonstra et al. (2005; adults, 13 studies) found medium effect sizes for verbal fluency (d = 0.62), inhibition and set shifting (d = 0.65). — [Erasmus repository PDF](https://repub.eur.nl/pub/10172/PSY-2005-006.pdf)
- A 2019 meta-analysis of non-pharmacological interventions for cognitive difficulties in ADHD (including cognitive training, which is typically game-like) exists; details not retrieved. — [PubMed 31629998](https://pubmed.ncbi.nlm.nih.gov/31629998/)
- Executive function appears to mediate the relationship between ADHD traits and flow proneness: one study found EF deficits account for more than two-thirds of the link between ADHD traits and (reduced) flow proneness (adults). — [University of Groningen record](https://research.rug.nl/en/publications/the-role-of-executive-functions-in-hyperfocusing-and-flow-experie/)
- On game performance specifically: ADHD children's inhibitory performance was equivalent to controls during commercial games and better on a gamified CPT than a standard CPT (Shaw et al. 2005), suggesting game context partially compensates for EF weaknesses. — [NTU IRep](https://irep.ntu.ac.uk/id/eprint/8507/)

### Inferences
- Moderate working-memory deficits imply the game should never require the player to hold more than a few items in mind: goals, resources, cooldowns and combos should be persistently displayed, not remembered.
- Set-shifting deficits (d = 0.65, adults) argue against designs requiring frequent switching between modes, menus or control schemes mid-session; a single core loop with layered depth is preferable to many parallel systems.
- Task-initiation difficulty (a clinical construct; not separately meta-analysed here) implies the time from app-open to first meaningful action should be minimal: no long loading screens, daily-login popups or multi-step menus before play.
- Because EF deficits are heterogeneous (Willcutt), complexity should be *scalable* (optional depth) rather than fixed at a low ceiling.
- The Shaw et al. finding that game context normalises inhibitory performance suggests that strong, immediate feedback may itself be a working-memory/inhibition prosthetic.

### Gaps
- No study was found that directly manipulates rule load or UI complexity in a game for ADHD players.
- "Task initiation" as a discrete executive function is a clinical/Barkley construct; no meta-analysis isolating it was found.
- Exact pooled d from Alderson et al. 2013 not retrieved (abstract says "moderate").

---

## Key Question 6: ADHD and flow state

### Takeaway
The small, mostly undergraduate self-report literature finds that ADHD traits are associated with *more hyperfocus but less flow*; the two constructs are empirically distinct, and executive-function deficits appear to mediate most of the ADHD-to-reduced-flow link. This suggests games can readily trigger hyperfocus in ADHD players but that the balanced challenge-skill, clear-goal, controllable state of flow is harder for them to reach and sustain, and depends on the game externally supplying the structure their EF would otherwise provide.

### Cited Findings
- Canadian undergraduate study (N = 215): hyperfocus and flow are distinct constructs; hyperfocus is more tied to ADHD; higher hyperfocus associated with more perseveration and less flow; students with ADHD symptoms reported more hyperfocus and lower levels on most flow dimensions. [EMERGING] — [CHADD Attention article](https://chadd.org/attention-article/hyperfocus-in-college-students-with-adhd/); [Cape Breton University repository](https://cbu.scholaris.ca/server/api/core/bitstreams/7381a856-6491-47ab-b8c3-38b54390b032/content)
- EF deficits account for more than two-thirds of the link between ADHD traits and flow proneness (adults; University of Groningen). [EMERGING] — [RUG record](https://research.rug.nl/en/publications/the-role-of-executive-functions-in-hyperfocusing-and-flow-experie/)
- Glasgow qualitative study of adults with ADHD: hyperfocus described as helpful or harmful depending on situation and as distinct from the positive flow state. — [Glasgow eprint 392850](https://eprints.gla.ac.uk/392850/1/392850.pdf)
- A 2025 PMC-indexed paper on hyperfocus/flow was surfaced but could not be fetched. — [PMC12438511](https://pmc.ncbi.nlm.nih.gov/articles/PMC12438511)
- Caveat from the search: most ADHD/flow studies are small, self-report, college-student samples with differing measures; results are preliminary.

### Inferences
- Flow's classic preconditions (clear goals, immediate feedback, challenge matched to skill, sense of control) are exactly the things EF deficits make hard to self-generate; a game that supplies them externally and continuously may be one of the few contexts where ADHD players reliably achieve flow rather than only hyperfocus.
- The hyperfocus-perseveration link suggests designers should distinguish "player is in flow" (positive, self-regulated) from "player is stuck in a perseverative loop" (e.g. repeated retries after failure) and design exit ramps for the latter.
- Dynamic difficulty adjustment is more important for ADHD players because the challenge-skill balance that sustains flow is narrower and they are less able to self-adjust (e.g. by choosing a harder mode).

### Gaps
- No study of flow in ADHD players during actual gameplay (with physiological or behavioural measures) was found.
- No child/adolescent flow studies in ADHD were found.

---

## Key Question 7: Risks — ADHD and problematic/compulsive gaming, comorbidity, and what distinguishes healthy hyperfocus from compulsion

### Takeaway
The ADHD-gaming disorder link is meta-analytically established and large (g = 0.69 for gaming-disorder severity in ADHD; g = 0.85 for ADHD severity in gaming disorder), holds in adults after controlling for playing time, and is *not* explained by game type; causality is thought to be bidirectional. No pooled prevalence of gaming disorder *within* ADHD populations was found. The literature distinguishes compulsion by functional impairment, loss of control and continued use despite harm rather than by hours played or intensity of focus.

### Cited Findings
- Koncz et al. (2023, Clinical Psychology Review; systematic review and meta-analysis): gaming disorder symptom severity was higher in people with ADHD than those without (g = 0.693, large); ADHD symptom severity was higher among people with gaming disorder (g = 0.854). Authors recommend screening for ADHD in gaming disorder patients. [ESTABLISHED] — [PubMed 37883910](https://www.pubmed.gov/37883910/)
- Mathews, Morrell & Molle (2019, American Journal of Drug and Alcohol Abuse 45(1):67-76; adults): online survey of 2,801 adult gamers (mean age 22.4, SD 4.7; 93.3% male). ADHD symptom severity positively associated with addiction severity after controlling for age, gender and weekly playing time. The *type* of game played or preferred was NOT associated with addiction severity and did not moderate the ADHD-addiction link, so the "high-reinforcement games are riskier for ADHD" hypothesis was not supported. [ESTABLISHED, adult, self-report] — [Taylor & Francis abstract](https://informahealthcare.com/doi/abs/10.1080/00952990.2018.1472269); [Loma Linda University news](https://news.llu.edu/research/loma-linda-university-study-says-adhd-severity-associated-with-video-game-addiction-severity)
- Masi et al. (2021, Frontiers in Pediatrics; children 4-12, Montreal, N = 280, cross-sectional, three groups): examined gaming habits, addiction-like behaviour and ADHD symptoms including gender effects; authors note the ADHD-gaming addiction relationship "is as yet not understood" and may be bidirectional. — [Frontiers in Pediatrics](https://www.frontiersin.org/journals/pediatrics/articles/10.3389/fped.2021.632272/pdf)
- A 2024 study (Behavioral Sciences, MDPI) of adolescents states the ADHD-video game link is "not conclusive" and cites Suksamaia et al. finding higher addiction prevalence among ADHD adolescents but no significant link to symptom severity. — [MDPI Behav Sci 14(7):524](https://mdpi.com/2076-328X/14/7/524)
- A 2024 systematic review of problematic gaming and psychiatric comorbidities in adolescence reports a high prevalence of ADHD among adolescents with problematic gaming (pooled figures not retrieved). — [PubMed 38901145](https://pubmed.ncbi.nlm.nih.gov/38901145/)
- General population context: Stevens et al. (2021) estimated worldwide gaming disorder prevalence at 3.05%, with adolescent samples and lower cut-offs inflating estimates; the authors conclude reported rates are inflated by measurement and sampling. — [PubMed 33028074](https://pubmed.ncbi.nlm.nih.gov/33028074/)
- Common Sense Media's review of the evidence: results do not support the claim that games cause or worsen attention problems. — [Common Sense Media](https://www.commonsensemedia.org/articles/do-video-games-cause-adhd)
- Protective/therapeutic angle: an RCT of 348-350 children aged 8-12 (EndeavorRx, the FDA-authorised game-based digital therapeutic) found a game-based intervention reduced ADHD symptoms with minimal side effects; CHADD reviews games in assessing and treating ADHD. — [Good Morning America coverage](https://www.goodmorningamerica.com/wellness/story/video-game-therapy-treat-adhd-study-finds-69186285); [CHADD: Video Games in Assessing and Treating ADHD](https://chadd.org/attention-article/video-games-in-assessing-and-treating-adhd/)
- Healthy vs harmful hyperfocus: the Glasgow qualitative study describes hyperfocus as helpful or harmful depending on situation, and the Hupfeld definition includes neglect of personal needs and difficulty switching as markers. — [Glasgow eprint 392850](https://eprints.gla.ac.uk/392850/1/392850.pdf)

### Inferences
- The Mathews finding that game *type* does not moderate risk suggests the risk factor lies in the ADHD trait (impulsivity, delay aversion, difficulty disengaging) interacting with generic game properties (immediate reward, no natural end), not with specific genres; therefore structural features (session boundaries, no infinite loops, no loss-aversion hooks) matter more than genre choice.
- The distinguishing markers of compulsion that the literature uses (functional impairment, neglect of needs, inability to stop despite intent) map directly onto design levers: the same features that make a game ADHD-engaging (immediate reward, novelty, hyperfocus) must be paired with features that make stopping easy and guilt-free (save-anywhere, no streak penalties, natural end-of-round stop prompts, optional time limits).
- Because the ADHD-gaming disorder association is bidirectional and large, an "ADHD-friendly" game has an elevated ethical duty of care relative to a general-audience game.

### Gaps
- No meta-analytic pooled prevalence of gaming disorder *among people with ADHD* was found (only severity effect sizes).
- No study was found on differential gaming-disorder risk by ADHD presentation (inattentive vs combined/hyperactive), or robust adult-vs-child comparisons of risk.
- No validated behavioural criteria distinguishing healthy hyperfocus from compulsive gaming were found; the distinction rests on clinical criteria (impairment, loss of control).

---

## Key Question 8: Emotional regulation / frustration tolerance in ADHD and implications for difficulty design and failure handling

### Takeaway
Emotional dysregulation is common in ADHD (clinical-sample estimates 24-50% in youth; up to ~70% in adults by some secondhand estimates, though community rates are much lower, roughly 5-18%) and is debated as a core vs associated feature; children with ADHD measurably quit frustrating tasks sooner, report more frustration and show less mood repair. Rejection sensitive dysphoria is a popular concept with almost no quantitative evidence. For games, this argues for low-cost, fast, non-punitive failure, difficulty that adapts downward quickly, and feedback that never reads as social criticism.

### Cited Findings
**Emotional dysregulation prevalence and status**
- Shaw et al. (2014, American Journal of Psychiatry, "Emotion dysregulation in ADHD"): clinic-based estimates of emotion dysregulation in youth with ADHD range 24-50%; emotional dysregulation was moved from a formal ADHD criterion to an associated feature in DSM-III, and there remains debate whether it constitutes a core feature; three competing models of overlap are described. [ESTABLISHED prevalence range; CONTESTED status] — [PubMed 24480998](https://pubmed.ncbi.nlm.nih.gov/24480998/); [Psychiatry Online Focus](https://psychiatryonline.org/doi/10.1176/appi.focus.140102)
- APA Monitor (2024) notes prevalence estimates vary widely by sample and definition. — [APA Monitor](https://www.apa.org/monitor/2024/04/adhd-managing-emotion-dysregulation)
- A preprint cohort study (not peer-reviewed) reported a 9.57% overall rate and summarised clinical ADHD samples at 18.4-50% vs community samples ~5-18%. — [Research Square preprint](https://www.researchsquare.com/article/rs-10825388/v1) [not peer-reviewed]
- Adults: a qualitative paper on rejection sensitivity cites a secondhand estimate that emotional dysregulation may affect up to 70% of adults with ADHD; young adults with ADHD reported twice as likely to experience emotional dysregulation. — [PMC12822938](https://pmc.ncbi.nlm.nih.gov/articles/PMC12822938); [PLOS ONE](https://dx.doi.org/10.1371/journal.pone.0292721)

**Rejection sensitive dysphoria (RSD) [POPULAR / WEAK EVIDENCE]**
- RSD is defined as dysphoria induced by perceived or real rejection and/or criticism; researchers describe it as "relatively unexplored" in ADHD, with evidence so far largely anecdotal and qualitative; causality disputed (childhood interpersonal trauma such as caregiver rejection may contribute). The 2024-25 qualitative exploration is the main peer-reviewed treatment. — [PMC12822938](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12822938/); [medRxiv preprint](https://www.medrxiv.org/content/10.1101/2024.11.16.24317418.full.pdf)
- The term RSD originates with William Dodson (clinical observation); no quantitative prevalence study was found.

**Frustration tolerance and failure response [EMERGING, children]**
- Seymour et al. (2016/2019, Journal of Attention Disorders; 67 children aged 10-14): children with ADHD were more likely to quit a frustrating task than children without ADHD; comorbid ODD did not moderate this. — [PubMed 27282378](https://pubmed.ncbi.nlm.nih.gov/27282378/); [PMC6541529](https://pmc.ncbi.nlm.nih.gov/articles/PMC6541529)
- Observational study of 6-12 year olds: youth with ADHD were more likely to quit a frustrating puzzle before completion, more likely to report frustration, and less likely to engage in mood repair than peers. — [PMC6541529](https://pmc.ncbi.nlm.nih.gov/articles/PMC6541529)
- Amsel's frustration theory (as applied to ADHD) proposes children with ADHD experience higher negative emotional arousal in response to punishment/nonreward, impairing development of frustration tolerance; a recent study found children with ADHD took longer to respond after both punishment and reward than typically developing children. — [Springer, J Abnorm Child Psychol 2019](https://link.springer.com/content/pdf/10.1007/s10802-019-00572-z.pdf)
- Classic reward-schedule work: 30 ADD-H vs 30 control children on 100%/50%/30% reward schedules and extinction, measuring frustration via lever pressing; discussed opposing theories of the abnormal ADD-H response to reward. — [Springer BF02168075](https://link.springer.com/doi/10.1007/BF02168075)
- Complication: a 2024 study found children with ADHD showed *more positive* emotional expressions overall during tasks, so the picture is not simply "more negative affect". — [Springer, Res Child Adolesc Psychopathol 2024](https://link.springer.com/article/10.1007/s10802-024-01238-1); [PMC11624220](https://pmc.ncbi.nlm.nih.gov/articles/PMC11624220)
- One review notes there has been little empirical investigation of frustration tolerance in youth with ADHD. — [PubMed 27282378](https://pubmed.ncbi.nlm.nih.gov/27282378/)

**Presentation and gender nuances (cross-cutting)**
- Girls/women with ADHD show more internalising and inattentive presentations; boys more externalising/hyperactive. Hinshaw et al. (2022 Annual Research Review, 131 publications) found individuals with inattentive presentations, especially girls and women, are overlooked. — [PubMed 25317366](https://pubmed.ncbi.nlm.nih.gov/25317366/); [Duke Hinshaw review PDF](https://psychiatry.duke.edu/sites/default/files/2026-07/Hinshaw_Review_FINAL-07.26.pdf); [PMC4195638](https://pmc.ncbi.nlm.nih.gov/articles/PMC4195638)
- Inconsistency: a 2025 systematic review found research on sex differences in subtype prevalence inconsistent; a meta-analysis found no significant sex differences in core symptom severity on clinical interview but a greater proportion of females meeting inattentive-subtype criteria. — [Frontiers in Child and Adolescent Psychiatry 2025](https://www.frontiersin.org/articles/10.3389/frcha.2025.1582502/full); [PMC7422602](https://pmc.ncbi.nlm.nih.gov/articles/PMC7422602)
- Childhood prevalence is male-skewed; in adult samples sex differences are modest or absent. — [PMC11578919](https://pmc.ncbi.nlm.nih.gov/articles/PMC11578919/)
- Delay aversion may be stronger in females with ADHD (Doidge meta-analysis, KQ1). — [University of Melbourne repository](https://minerva-access.unimelb.edu.au/server/api/core/bitstreams/7b5a0986-9c2d-593e-9899-c9aa3f0bc927/content)

### Inferences
- Because ADHD children quit frustrating tasks sooner and engage less in mood repair, failure in an ADHD-friendly game should be cheap (instant retry, no lost progress), fast (no long death animations or reload), and framed as information rather than judgement.
- Frustration arises from *nonreward* as well as punishment (Amsel), so stretches of no-reward (dry streaks, long grinds) are as risky as explicit failure; partial/consolation rewards on failure are supported by the frustration literature.
- The weak evidence for RSD does not mean criticism-like feedback is harmless; the robust emotional-dysregulation evidence alone argues against feedback that reads as social evaluation ("You failed", leaderboards showing rank drops, mocking sounds).
- Difficulty should adapt *downward* quickly after repeated failure (within 2-3 attempts), since ADHD players are less likely to persist through a difficulty wall and may instead either quit or enter perseverative retry loops (KQ6).
- Gender/presentation nuance: inattentive-presentation players (more often female) may be less drawn to high-stimulation action loops and more vulnerable to delay aversion, arguing for a design that does not rely solely on speed/intensity for engagement.

### Gaps
- No quantitative prevalence or controlled study of rejection sensitive dysphoria was found; it should be presented as a clinical hypothesis.
- No adult-sample experimental studies of frustration tolerance or quitting behaviour were found; the behavioural evidence is child-only.
- No study was found linking ADHD presentation (inattentive vs combined) to game-genre preference or difficulty tolerance.
- Russell Barkley's primary writings on emotional impulsivity and time blindness were not retrieved in this search; his framing is referenced here only via secondary mentions.
