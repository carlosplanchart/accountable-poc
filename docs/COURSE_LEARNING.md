An agent is an LLM with a harness. Harnass engineering is about building the scaffolding around an LLM. 

Harness engineering includes>
Context
Prompts, tools, memory
Workflow
The loop the agent runs
State
Carried between states
Sub-agents
Delegation & teams
Permission
Sandboxes and approvals
Observability
Traces and evaluations
Self-improvement
Recursive self-improvement

Harness engineering for coding agents
- Six practices to apply the harness to your project.

1.Shared capabilities
Instructions, skills and MCP configs,
versioned like code


spec.md and REVIEW.md should be centrally shared, but any changes should have their own intent and plan.md

The repo as memory
- Markdown documents with references for progressive disclosure

Enforced standards
- Standards baked in: type checking, lint, style, coverage, secrets

Feedback in the loop

Harness discipline
Agent got it wrong? Add a test, a rule or a hook

Feedback in the loop: hooks
By hand, agent hook, pre-commit hook, CI

npm run check - this is done by hand
agent hook - we can configure this so that the agent has to run this check before completing a task.
CI - you can automate into the standard CI process
