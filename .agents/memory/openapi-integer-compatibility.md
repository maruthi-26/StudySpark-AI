---
name: OpenAPI integer compatibility
description: Compatibility constraint between this workspace's OpenAPI generator and pinned Zod version.
---

Represent integer-shaped fields in the OpenAPI contract as numbers rather than integer schema types.

**Why:** The workspace generator emits `zod.int()` for OpenAPI integers, but the pinned Zod version only provides `zod.number()`, causing generated validation code to fail.

**How to apply:** When adding or changing API fields that conceptually hold whole numbers, use the contract's number shape and enforce whole-number behavior separately if needed.