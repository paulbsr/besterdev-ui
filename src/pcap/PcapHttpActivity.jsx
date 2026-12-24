import React from 'react';

function HttpTable({ title, label, counts }) {
  return <section>
    <h4>{title}</h4>
    <p>Showing {counts.entries.length.toLocaleString()} of {counts.total.toLocaleString()} distinct values.</p>
    {counts.entries.length ? <div className="audio-intelligence-transcriptions-table-wrap">
      <table className="audio-intelligence-transcriptions-table">
        <thead><tr><th scope="col">{label}</th><th scope="col">Packets</th></tr></thead>
        <tbody>{counts.entries.map((entry) => <tr key={entry.name}>
          <td>{entry.name}</td><td>{entry.packets.toLocaleString()}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p>No data detected.</p>}
  </section>;
}

export default function PcapHttpActivity({ activity }) {
  return <section aria-labelledby="pcap-http-heading">
    <h3 id="pcap-http-heading">HTTP activity</h3>
    {!activity ? <p>HTTP activity is unavailable; update the API.</p> : <>
      <p>Observed plaintext HTTP fields only. HTTPS and traffic outside the capture are not shown;
        incomplete captures and packet reassembly may affect results. Counts are packets, not transactions.
        Hosts and URLs are counted only when a request method is identified; only the first occurrence
        of each field per packet is included.</p>
      <p>URLs can contain sensitive paths and query parameters; this section does not send them to OpenAI.</p>
      <HttpTable title="HTTP hosts" label="Host" counts={activity.hosts} />
      <HttpTable title="URLs and request targets" label="URL or request target" counts={activity.urls} />
      <HttpTable title="HTTP methods" label="Method" counts={activity.methods} />
      <HttpTable title="HTTP response codes" label="Response code" counts={activity.responseCodes} />
    </>}
  </section>;
}
