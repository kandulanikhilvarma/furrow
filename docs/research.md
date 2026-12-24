# Research behind Furrow

Sources opened on or before 24 December 2026. The website reads `content/research.json`; this file is the same list for reading.

## Gaps, and what Furrow does about each

1. **Wrong doses.** No dose without an official label row for that crop and that problem. Sources: [Shunbao Li and others](https://arxiv.org/abs/2607.13934), [Ministry of Agriculture and Farmers Welfare, reply in the Rajya Sabha](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1896140).
2. **Guessing.** One question when a fact is missing. “I don’t know” when a check fails. Sources: [Zi Ye and others](https://arxiv.org/abs/2605.22366), [Hossein Zaremehrjerdi and others](https://arxiv.org/abs/2505.19259), [Pranav Dhiran and others](https://arxiv.org/abs/2612.03395).
3. **Giving in when challenged.** Only a changed field fact changes the answer, and Furrow names it. Sources: [Leikun Yin and others](https://arxiv.org/abs/2612.18198).
4. **No memory of the field.** A field book on the phone with the crop, sowing day, sprays and results. Sources: [Meghraoui](https://www.citedrive.com/en/discovery/agentic-artificial-intelligence-in-agriculture-a-systematic-mapping-review-of-reported-architectures-applications-challenges-and-future-directions/), [Tanmay Bhamre and others](https://consensus.app/papers/details/w:66f87ad0-f047-469d-a96a-1ec4d8bdc7f8/).
5. **People do not come back.** A day to look again, then “how is it now?” Sources: [Digital Green](https://digitalgreen.org/insights/usage-isnt-proof).
6. **Money left out.** Cost of treatment against the crop at risk, in the farmer’s own numbers. Sources: [Tanmay Bhamre and others](https://consensus.app/papers/details/w:66f87ad0-f047-469d-a96a-1ec4d8bdc7f8/).
7. **Little trust.** Every check and source is shown. No product is promoted. Sources: [AGDAILY, on the MorganMyers 2026 report](https://www.agdaily.com/technology/nearly-half-of-farmers-use-ai-but-trust-lags/), [Digital Green](https://digitalgreen.org/insights/what-farmers-do-after-they-ask).
8. **Too much text.** Pictures first, one question to a screen, read aloud, three languages. Sources: [Digital Green](https://digitalgreen.org/insights/usage-isnt-proof).
9. **No public scores.** Every test case is published with its result. Sources: [Press Information Bureau, Government of India](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2228842).

## Sources

### Pezego-HITL: A policy-grounded large language model architecture for agricultural extension in Ghana

Shunbao Li and others, 2026-07-15. Read: abstract and introduction. <https://arxiv.org/abs/2607.13934>

The introduction warns that general models can recommend banned pesticides or wrong doses. The system was tested on 1,240 simulated cases.

Note: The warning is background in the paper, not something it measured.

### AgroTools: A Benchmark for Tool-Augmented Multimodal Agents in Agriculture

Zi Ye and others, 2026-05-21. Read: abstract. <https://arxiv.org/abs/2605.22366>

539 questions and 14 farm tools, tried on 13 models. The authors call the results far from reliable.

### SycoFarm: A Benchmark for LLM Sycophancy on Agricultural Knowledge

Leikun Yin and others, 2026-12-11. Read: abstract. <https://arxiv.org/abs/2612.18198>

When people challenged correct answers with misleading farm claims, the rate of giving in rose fivefold on average across 12 models, and by a factor of 16 for one farm model.

### Agentic artificial intelligence in agriculture: a systematic mapping review

Meghraoui, 2026. Read: abstract. <https://www.citedrive.com/en/discovery/agentic-artificial-intelligence-in-agriculture-a-systematic-mapping-review-of-reported-architectures-applications-challenges-and-future-directions/>

181 of 4,111 papers kept. Planning was reported in 31%, memory in 6%, reflection in 4%. 33 were used in the field.

Note: It counts what abstracts report, so a system may have memory and not mention it.

### A Comprehensive Review on Multi-Modal Large Language Models and Agentic Architectures for Precision Agricultural Decision Support

Tanmay Bhamre and others, 2026. Read: abstract. <https://consensus.app/papers/details/w:66f87ad0-f047-469d-a96a-1ec4d8bdc7f8/>

Of 45 studies, 36% cover crop and disease recognition, 7% give a dose, 4% look at profit, and one keeps memory for each field.

Note: Preprint on Zenodo. We could open the abstract only.

### Usage isn’t proof

Digital Green, 2026-12-11. Read: full article. <https://digitalgreen.org/insights/usage-isnt-proof>

About 7 in 10 people who ask never return on another day. A photo filter that turned away 43% of photos was removed. A simpler visual screen raised women’s share at the first question from 33% to 65%.

Note: Reported by the organisation about its own product.

### What Farmers Do After They Ask

Digital Green, 2026-11-17. Read: full article. <https://digitalgreen.org/insights/what-farmers-do-after-they-ask>

In 599 villages and nearly 3,000 households, 89% of crop advice was reported as adopted and 78% was verified.

Note: Reported by the organisation about its own product.

### Nearly half of farmers use AI, but trust lags

AGDAILY, on the MorganMyers 2026 report, 2026-06-26. Read: full article. <https://www.agdaily.com/technology/nearly-half-of-farmers-use-ai-but-trust-lags/>

Of 166 farmers and ranchers, 24% fully or somewhat trust AI for operating decisions. 62% say real farm results would raise their trust, and 51% worry about bias or brand influence.

Note: A survey in the United States, not India.

### Bharat-VISTAAR launch

Press Information Bureau, Government of India, 2026-02-16. Read: excerpt. <https://www.pib.gov.in/PressReleasePage.aspx?PRID=2228842>

A government farm assistant launched on 17 February 2026 in Hindi and English, by phone on 155261, with 11 languages planned.

Note: We found no public accuracy figure for it. That is an absence we noticed, not a finding.

### Towards Large Reasoning Models for Agriculture

Hossein Zaremehrjerdi and others, 2025-05-25. Read: abstract. <https://arxiv.org/abs/2505.19259>

On 100 open questions about farm management, the best model reached 36%.

### Navigate, Don’t Generate: Making AI Mediated Access to Public Agricultural Data Citizen-Auditable

Pranav Dhiran and others, 2026-12-02. Read: abstract. <https://arxiv.org/abs/2612.03395>

For data on 784 Indian districts, a model proposes a step and fixed checks decide. Furrow uses the same split.

### Banning of Pesticides

Ministry of Agriculture and Farmers Welfare, reply in the Rajya Sabha, 2023-02-03. Read: full page. <https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1896140>

46 pesticides are banned for making, importing and use. Others are allowed only for some crops: monocrotophos, for example, is banned on vegetables.

Note: The list is dated 1 October 2022. Newer bans are not in it.

## Crop guidance

Signs, limits and steps in `content/problems.json` come from the IRRI Rice Knowledge Bank, Tamil Nadu Agricultural University, ICAR-NCIPM and the UC Statewide IPM Program. Those pages also list pesticides and doses. Furrow leaves them out.

## Could not be opened

- ppqs.gov.in, the official label tables (403). Until they are added, Furrow shows no doses.
- NIPHM crop guides (no reply), the TNAU tomato index (404) and the UC IPM blossom end rot page. Nothing from them is used.
