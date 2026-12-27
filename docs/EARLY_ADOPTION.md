# HARIS: early adoption and measurement

## What the admin panel measures

The authenticated, existing admin-only page shows the current cohort of non-deleted owner accounts created in the rolling last 30 days (UTC). Accounts with the database admin role or configured bootstrap administrator email are excluded. The stages count distinct accounts, not visits or number of scans:

1. Registered account.
2. At least one current non-deleted, non-archived site record.
3. At least one currently verified site.
4. At least one stored successful or partial scored report for a verified site.

Verified email is shown separately because it is not a prerequisite for every stage. A score of zero still counts as a scored report. These are current-state operational aggregates from already-needed database records; repeated sites or reports do not inflate each account's count. Deletion or status changes can change the snapshot; it is not a historical event log, unique visitor count, engagement or retention measure. A report being stored does not mean it was opened, understood, or improved the site's safety. In-memory development counts reset on restart and do not represent production.

This panel has no new tracking script, analytics cookie, client event beacon, fingerprint, network addresses, raw report content, or exported individual-identifying fields. No schema migration, third-party analytics or additional data retention. Existing administrative access controls still apply; aggregate counts are not public-facing. The FAQ explains these counts. Do not publish small cohorts or individual records. Any later optional behavioral analytics or recording should require an appropriately reviewed privacy/consent design, separately opted in and off by default.

## First 14 days — proposed, not yet executed

- **Before starting:** verify the actual deployment, registration, ownership-verification directions and report flow on an owner-controlled disposable site. Review privacy copy and administrator access. Do not scan anyone else's domain without verification.
- **Days 1–3:** personally invite 10 willing early testers from existing developer contacts who own a live site and can prove ownership. One genuine invitation, not bulk outreach. Never ask for secrets or reports. Post publicly only after Moataz approves the final text and link.
- **Days 4–7:** ask the volunteers whether they added and verified a site, received a report, and understood one fix. Collect optional short answers separately, no site/domain/email needed in the feedback notes; if they choose to be contacted, retain contact information separately and only for that follow-up.
- **Days 8–14:** use aggregate admin snapshot once at start and once weekly; identify biggest step drop-off. Improve one specific issue (e.g., verification instructions). Ask 3–5 consenting volunteers to repeat the corrected task. Aim for **10 invited**, **5 willing testers**, and **3 useful feedback responses**; targets, not existing results or promises.

The admin cohort includes organic owners as well as invited testers, and small samples are not meaningful traffic attribution. Do not infer visitor conversion without a separately consented measurement design or claim user numbers that have not been checked.

### Draft personal invitation — not sent

أهلاً، أنا معتز، ببني حارس، أداة بتراجع الإعدادات الظاهرة لأمان المواقع وبتطلع تقرير بالعربي بخطوات إصلاح واضحة. بدور على كام مطور/صاحب موقع يجربوا النسخة لو يقدروا يثبتوا ملكية موقعهم. ده فحص سطحي مش اختبار اختراق، ومفيش فحص قبل إثبات الملكية. لو حابب تجرب، ابعتلك رابط النسخة وأسمع رأيك في سهولة الخطوات ووضوح التقرير. من غير أي التزام، ومش محتاج تبعتلي بيانات الدخول أو التقرير.

### Draft public post — not published

ببني حارس عشان صاحب الموقع يفهم الإعدادات الظاهرة لأمان موقعه من غير مصطلحات معقدة: درجة من ١٠٠ وتقرير عربي بخطوات إصلاح. قبل أي فحص، لازم إثبات ملكية الموقع. مش اختبار اختراق ولا شهادة أمان.

بدور دلوقتي على أول مجموعة مطورين وأصحاب مواقع يجربوا رحلة إضافة الموقع وفهم التقرير، ويقولولي إيه اللي كان واضح وإيه اللي محتاج يتحسن. لو حابب تكون من أوائل المجربين، ابعتلي. هشارك رابط النسخة بعد التأكد إنه شغال.

### Feedback questions (opt-in only)

1. إيه أكتر خطوة وقفت معاك: إضافة الموقع، إثبات الملكية، ولا فهم التقرير؟
2. هل التقرير ساعدك تحدد إصلاح واحد تقدر تنفذه؟ (أيوه / لأ / لسه ماوصلتش للتقرير)
3. إيه التغيير الواحد اللي يخلي التجربة أوضح؟

Answering is optional; don't ask for personal information, site security details or credentials. Keep only aggregate themes/counts when possible. Review feedback after 30 days and discard unnecessary raw notes. Do not post or contact anyone without approval.
