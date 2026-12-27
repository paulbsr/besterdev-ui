# The BesterDev Frontend User Interface

BesterDev is my private hobby project.
https://www.bester.ie

## The Problem Stemement:
The problem this tool attempts to solve is knowledge entropy. Creating, managing and maintaining current , relevant and up-to-date technical support documentation is elusive as the best of times. Especiallially amongst the SDLC community, because so much changes so often.  

## The Tech Stack

This tool is developed using ReactJS on NodeJS and hosted on AWS Amplify, with authentication provided by Auth0.

### Search engine discovery

The public-page sitemap is maintained in `public/sitemap.xml` and advertised in `public/robots.txt`. Update the sitemap when public routes change. The `/` route redirects to `/home`, so `/home` is listed instead.

After deployment, check that `https://www.bester.ie/sitemap.xml` returns XML (not the React app) and `https://www.bester.ie/robots.txt` references it. Submit the sitemap in Google Search Console and Bing Webmaster Tools. The site renders its content with JavaScript, and discovery or indexing is not guaranteed. Omitting a URL from the sitemap or using robots.txt does not secure a page or guarantee it will not be indexed; use access controls for private content.

### Calendar

The `/calendar` page loads and saves events through the API (`/api/v1/calendar/events`). Select a day and press Enter to add an event; click an event to edit it (clear the text and press Enter to delete). The home page shows the next 7 days of events.

### CV

Approved, enabled users with `RECORDS_EDIT_DELETE` can edit the Professional Summary and role descriptions. Saving requires the SPA audience configuration and the secured CV APIs.

### Search

Howto step-record search results show the step and record number when the parent step is available.

### Console diagnostics

The console icon appears at the right of the banner for approved users with `RECORDS_EDIT_DELETE`. The panel shows privacy-safe summaries, browser connection status and outcomes from the shared API client and PCAP requests while the panel is present. API timing starts after token acquisition; backend status reflects the last observed request, not a health check. Raw console messages, URLs and request data are omitted; copied diagnostics contain the currently filtered entries.

### Audio Intelligence

Upload an audio file or record a conversation in the browser, then preview the recording, confirm consent and start processing. Recording requires microphone permission and HTTPS (or localhost). Chrome and Edge typically record WebM/Opus; recordings exceeding 25 MB are discarded. Obtain everyone's consent before recording.

Transcript timestamps show elapsed minutes and seconds from the start of the recording.

### Wireshark

Approved users with `PCAP_ACCESS` can upload `.pcap` and `.pcapng` files up to 35 MB on `/networking` and manually analyse an uploaded capture. The summary shows packet count, time range, per-packet displayed protocols, and the ten most frequent IP endpoints (each packet counts once per endpoint). The API automatically performs reverse DNS lookups for those endpoints using its configured DNS servers, which receive the IP addresses; names are not always available. Captures are stored in the `besterdev-pcap` S3 bucket using their original filename inside a unique upload folder, and may contain sensitive data. Analysis results are not saved.

Additional metrics include the time between the earliest and latest packet, packets divided by that duration, the sum of captured frame bytes (excluding capture-file headers), distinct source and destination IP counts, and detected protocol layers. A zero-duration or empty capture has no calculable packet rate. If any packet has no timestamp, duration and packet rate are unavailable; first and last timestamps cover timestamped packets only. Timestamp-less PCAPNG metadata records are excluded from packet counts. Error indicators count truncated frames and packets flagged malformed by TShark; these can overlap and do not establish how many packets were dropped.

Host analysis shows the top 50 IP hosts, their observed Ethernet or Wi-Fi MAC addresses, bidirectional IP-address pairs, and TCP/UDP ports, ranked by packet count. Port service descriptions indicate common uses, not confirmed traffic identification; unrecognised ports are marked "Unknown". Each conversation aggregates a pair of IP addresses across protocols and ports. Sent and received byte totals use original frame lengths, including link-layer headers, rather than captured lengths or application payloads. The first IPv4 and first IPv6 address pair and first TCP and UDP port pair found in a frame are counted; encapsulated frames can therefore contribute to multiple IP hosts or conversations. IP/MAC associations describe observed frames and can represent routers, NAT or encapsulation rather than the IP host's own MAC address. Up to ten MAC addresses are shown per host. Only the existing ten top endpoints receive automatic reverse-DNS queries; other hosts are marked "Not looked up." The API rejects captures exceeding 100,000 distinct hosts, MAC addresses or conversations.

DNS activity shows query and response packet counts, the 50 most queried names, DNS header response codes, and the average time for responses TShark can match to a query. Retransmissions count as packets; only the first DNS message and first query name per packet are included. Header codes exclude EDNS extended codes, and non-zero header codes do not include unanswered queries. Encrypted DNS or traffic outside the capture may be invisible. Query names can be sensitive; they are not sent to OpenAI. Captures exceeding 100,000 distinct DNS query names are rejected.

HTTP activity shows the top 50 observed plaintext HTTP hosts, URLs (or request targets when a full URL is unavailable), methods and response codes. Counts represent packets with each field, not transactions, and include only the first occurrence per packet. Hosts and URLs are counted only on packets where a request method is identified. HTTPS and traffic outside the capture are not shown; incomplete captures and TCP reassembly can affect results. URLs may contain sensitive paths or query parameters and are not sent to OpenAI. Captures exceeding 100,000 distinct values in any HTTP category are rejected.

The OpenAI icon beside an endpoint sends only that IP address to OpenAI on request, using the API's `OPENAI_API_KEY`. It does not send the capture, hostname, or packet details. Answers are AI-generated, not live lookups, and may be incorrect; verify any claims independently.

The companion API must be deployed with its PCAP migration, TShark installed, and permission to put, get, and delete objects in the bucket. `AWS_S3_BUCKET_PCAP` overrides the default bucket name; `AWS_REGION` must match its region. The API finds the standard Wireshark installation on Windows or uses `tshark` on its PATH; set `PCAP_TSHARK_PATH` to override either choice. Each API instance processes one capture at a time, removes temporary files after analysis, and limits TShark to 20 seconds. Assign `PCAP_ACCESS` through IAM management after deployment. Uploads pass through the API, so no browser-to-S3 CORS configuration is needed.

### Contact Information

Paul Bester
paul.bester@outlook.com

### Objective

