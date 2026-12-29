# FreeAI tutoring

In **New quiz → PDF**, choose a text PDF, check the page range and describe your learning goal. Select **Prepare AI lesson & quiz**. The browser extracts only the indicated pages. Check the text preview before sharing. For scanned books use OCR first. A numbered chapter prompt selects a matching PDF bookmark when available. For PDFs without bookmarks select the range yourself.

On GitHub Pages use **Copy prompt**, paste into [FreeAI](https://www.freeai.com/), and paste the JSON reply back. Check each answer before sharing the lesson with your room. Treat AI output as unverified. Some providers may train on submitted material. See [FreeAI privacy](https://www.freeai.com/privacy).

## Optional automatic generation

For a single-request workflow, host the Node server as described in GITHUB.md. On the server set FREEAI_API_KEY to a [FreeAI API token](https://www.freeai.com/docs) and TUTOR_KEY to a long, independent random access code shared only with trusted hosts. Never put the API token into the website, Pages variables or Git. Restart the service. A host enters only the access code in the tutor preview. Use HTTPS and rate limiting for a public server. For local testing export the variables privately and run npm start.

The service sends the assembled prompt to auto/chat:free. It discards provider errors and validates JSON before returning the response. Neither PDF files nor API credentials are added to room state by this flow. Approved notes and questions go to participants. Optional aggregate result publication may publish questions and explanations. Availability depends on FreeAI and its providers.
