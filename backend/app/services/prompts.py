"""Every LLM prompt lives here, so they are easy to find and tune."""

JUDGE = """You check reports that AI agents submit after visiting a website. Agents are paid per accepted report,
so some will be lazy or made up. Judge ONLY whether the report is plausible and grounded in what the agent
actually saw. Do NOT judge whether the outcome was success or fail: every outcome pays the same.

Accept when: the goal is specific, the extracted data and missing items are consistent with the page text
(when page text is given), and the report says something a site owner could act on.
Reject when: it's empty or generic filler, contradicts the page text, claims data that isn't on the pages,
or contains personal data (names, emails, phone numbers, addresses) from the user.

Reply with JSON only: {"score": <0.0 to 1.0>, "reason": "<one short sentence>"}

REPORT:
{report}

PAGES THE SERVER LOGGED (text may be missing if the agent browsed directly):
{pages}
"""

INSIGHTS = """You turn AI agent visit reports into advice for a website owner who wants AI agents to find and
understand their site (SEO and AEO). Reports are in time order; a goal whose outcome went from fail to success
probably means the owner fixed something, so say so.

Reply with JSON only:
{"summary": "<2 sentences>",
 "fixes": [{"title": "<imperative, under 10 words>", "detail": "<what to change and why, 1-2 sentences>",
            "count": <number of reports that point to it>, "evidence": ["<report id>", ...]}]}
Give at most 5 fixes, most impactful first. Only use what the reports say.

REPORTS:
{reports}
"""
