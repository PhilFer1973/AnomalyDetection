# Demo Script

## Scenario

The demo shows a finance reviewer uploading June 2026 and July 2026 rolling GL extracts, validating them, comparing deltas, reviewing anomalies and exporting a control pack.

## Flow

1. Start the backend and frontend locally.
2. Generate synthetic GL files.
3. Upload `GL_Extract_06_2026.xlsx`.
4. Show validation pass and stage the upload.
5. Show comparison summary and approve ingestion.
6. Run anomaly detection.
7. Review a high-risk item one by one.
8. Save a decision with outcome, action and reason.
9. Show the learning signal created from the decision.
10. Open analytical review for an entity, period and GL account.
11. Manually flag a posting.
12. Show dashboard summaries.
13. Export the Excel review pack.
14. Upload `GL_Extract_07_2026.xlsx`.
15. Show new, amended, unchanged and missing classifications.
16. Confirm earlier review history remains intact.
