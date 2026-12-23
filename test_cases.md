# Test cases

Built-in (Test Scenarios page): normal Punjab wheat, urgent Haryana paddy, low-budget farm, cotton stalks, unusual residue amount, invalid input.

| Extra manual test | Input | Expected | Checked |
|---|---|---|---|
| Missing information | No crop or state | Request rejected as required | Server API |
| Nothing feasible | Budget ₹0, 1 day | Feasible Option check fails, AI advice skipped | Server API |
| No Gemini key | Normal farm | Calculated plan with a warning | Server API |
| Gemini request fails | Invalid key or no network | Calculated plan with an error message | Server API |
