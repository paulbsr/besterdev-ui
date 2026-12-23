# The BesterDev Frontend User Interface

BesterDev is my private hobby project.
https://www.bester.ie

## The Problem Stemement:
The problem this tool attempts to solve is knowledge entropy. Creating, managing and maintaining current , relevant and up-to-date technical support documentation is elusive as the best of times. Especiallially amongst the SDLC community, because so much changes so often.  

## The Tech Stack

This tool is developed using ReactJS on NodeJS and hosted on AWS Amplify, with authentication provided by Auth0.

### Calendar

The `/calendar` page loads and saves events through the API (`/api/v1/calendar/events`). Select a day and press Enter to add an event; click an event to edit it (clear the text and press Enter to delete). The home page shows the next 7 days of events.

### CV

Approved, enabled users with `RECORDS_EDIT_DELETE` can edit the Professional Summary and role descriptions. Saving requires the SPA audience configuration and the secured CV APIs.

### Search

Howto step-record search results show the step and record number when the parent step is available.

### Console diagnostics

The console icon appears at the right of the banner for approved users with `RECORDS_EDIT_DELETE`. The panel shows privacy-safe summaries, browser connection status and outcomes from the shared API client while the panel is present. API timing starts after token acquisition; backend status reflects the last observed request, not a health check. Raw console messages, URLs and request data are omitted; copied diagnostics contain the currently filtered entries.

### Audio Intelligence

Upload an audio file or record a conversation in the browser, then preview the recording, confirm consent and start processing. Recording requires microphone permission and HTTPS (or localhost). Chrome and Edge typically record WebM/Opus; recordings exceeding 25 MB are discarded. Obtain everyone's consent before recording.

Transcript timestamps show elapsed minutes and seconds from the start of the recording.

### Contact Information

Paul Bester
paul.bester@outlook.com

### Objective

