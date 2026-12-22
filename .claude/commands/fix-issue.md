# fix-issue.md

## Steps
1. **Accept arguments**: `$ARGUMENTS` (an issue URL or number)
2. **Fetch the description**: `gh issue view $ARGUMENTS`
3. **Write a failing test**: Implement a test that reproduces the issue.
4. **Implement the fix**: Write the code to fix the issue.
5. **Run the suite**: `npm test`
