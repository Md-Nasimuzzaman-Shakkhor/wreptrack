---
name: community-count-test
description: Verify the global verified-member counter: eligibility rules, unique counting, test-account exclusion, permissions, caching and display.
---

Walk the 11 cases in docs/TEST_PLAN.md 'Community counter cases'. Use only local or dev databases, never production. Confirm the badge is in the shared header only, hides on failure and never shows a fake number.
