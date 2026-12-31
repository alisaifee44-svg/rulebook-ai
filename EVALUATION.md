> **Historical reference only.** For current installation and usage, see [Rulebook AI](README.md).

# Reproducing the 4.0 local checks

The scores below use the offline LSA hybrid with the deterministic answer provider. No external generation or pretrained cross-encoder scores are claimed. From the extracted root, use the Python environment containing backend/requirements-local.txt. Set OPENBLAS_NUM_THREADS=1 to minimize CPU oversubscription.

| Check | Result | Meaning |
| --- | --- | --- |
| Supported | 9/10 | response class only |
| Conflicting | 10/10 | includes conditional exceptions under the original labels |
| Insufficient | 24/25 | response class only |
| Overall | 43/45 | development set, same score as 3.1 |
| Developer checks | 12/12 | class plus expected evidence strings where supplied |
| Separate fictional facilities corpus | 10/10 | class plus specified answer and top-three evidence strings |

Run python scripts/measure.py for the first two suites. Questions and failures from both informed development. S008 abstains on the penalty for ragging and I013 returns an answer for an unsupported internship scenario. The 45 questions do not establish factual accuracy. Numeric rules and the attendance domain use hand-written logic. The additional small facilities suite was authored separately for this release. It covers five supported and five unsupported queries, without contradiction examples. It is not independently audited or an estimate of production quality.

Run python scripts/validate.py validation/blind.json --out result.json to reproduce the separate test. Compare with --mode classic. validation/result.json records the release run. To evaluate unseen policies, have a separate reviewer prepare an isolated folder of TXT/MD policies, with a JSON file beside it following validation/blind.json. Freeze labels before running. Expected answer and evidence substrings are optional. The evaluator excludes the upload folder. Its elapsed timings are machine-dependent.
