# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. If an Important finding is still open, tell the person.
2. Group the mistakes by cause, and compare them with "Seen once" below. Add a new one there, with the change it came from. For a mistake that has happened twice, in one change or across two, take it off that list and add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date, here and in the other docs that agents read.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- **dark-mode:** the plan had a stop for the person to judge the black panels, and their answer wasn't written down.
