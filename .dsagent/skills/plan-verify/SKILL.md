---
name: plan-verify
description: Adopt the 'Plan -> Verify' Execution Loop
icon: 🔄
placeholder: Enter Plan Mode, iterate on the plan, switch to Auto-Accept & Verify, and rewind on dead ends
data: none
mode: 
---
1. **Enter Plan Mode (Shift + Tab twice)**: Describe the goal and constraints. Let Claude inspect the codebase and propose an implementation plan.
2. **Iterate on the Plan**: Critique edge cases, data models, and file changes until the blueprint is solid.
3. **Switch to Auto-Accept & Verify**: Let Claude execute the plan, requiring it to verify its own work via automated tests, CLI outputs, or browser/UI checks.
4. **Rewind on Dead Ends (Esc + Esc)**: If an experiment goes off track, open the checkpoint menu to roll back both the conversation and file system state instead of trying to prompt your way out of broken code.
