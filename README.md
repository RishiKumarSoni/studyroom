# Studyroom

[Open Studyroom](https://rishikumarsoni.github.io/studyroom/) and use **Invite** to copy the link. Each fresh visit to the base URL creates a separate room. Share a link only with people you trust. Anyone with the link can join. Select your initials to change your name.

The first browser hosts the room. Keep it open. Use **New quiz** to choose a topic, write a question, or generate fill-in-the-blank questions from a text PDF. Select **Everyone** to switch to a strict majority. Each person has one vote per question.

## Public site

GitHub Pages hosts the app and files in [public/pdfs](public/pdfs). Repository writers can [upload PDFs here](https://github.com/RishiKumarSoni/studyroom/upload/main/public/pdfs). Commit to main and wait for Pages to publish. Only upload documents you have permission to make public. Local PDF quizzes share the resulting questions with the group.

PeerJS Cloud provides signaling. Direct WebRTC data connections may expose network addresses to peers and may be blocked on restrictive networks. No microphone or camera is used. Closing or suspending the host tab can reset the session. Chat is held in memory for up to one hour per message, limited to the latest 250 messages. Room activity is not committed to Git. Recipients can keep their own copies.

## Development and optional server

Run `npm start` with Node 22 or later and visit http://localhost:3000. Run `npm test` to check voting, expiry, transport and storage. No npm runtime dependencies are required. Browser PDF parsing and peer signaling use external libraries.

For persistent uploads directly from the form, aggregate results in GitHub, or server-hosted rooms, see [server setup](GITHUB.md). The shared session logic lives in public/sessions.js. The transport is separate so future voice or video features can be added independently.


## NCERT and AI study tools

Use **NCERT** to select an English-medium class, volume and chapter. The catalogue covers 285 PDFs across 30 volumes, Classes 6–12. Read on NCERT or select a saved chapter file to practise from it. Eight Class 10 chapters also include ready-made quizzes. The PDFs themselves stay outside Git.

For any text-based subject, choose **New quiz → PDF → Prepare AI lesson & quiz**. See [FreeAI workflow and configuration](TUTOR.md) for the public copy-and-paste flow and optional server API.
