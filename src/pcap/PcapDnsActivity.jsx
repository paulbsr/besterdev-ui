import React from 'react';

const RESPONSE_CODES = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN',
  4: 'NOTIMP',
  5: 'REFUSED',
  6: 'YXDOMAIN',
  7: 'YXRRSET',
  8: 'NXRRSET',
  9: 'NOTAUTH',
  10: 'NOTZONE',
  11: 'DSOTYPENI',
};

export default function PcapDnsActivity({ activity }) {
  return <section aria-labelledby="pcap-dns-heading">
    <h3 id="pcap-dns-heading">DNS activity</h3>
    {!activity ? <p>DNS activity is unavailable; update the API.</p> : <>
      <p>Observed DNS packets only; encrypted DNS and traffic outside the capture may not be visible.
        Retransmissions are counted, and only the first DNS message and query name per packet are shown.</p>
      <p>Query names can be sensitive; this section does not send them to OpenAI.</p>
      <p>Query packets: {activity.queryPackets.toLocaleString()}</p>
      <p>Response packets: {activity.responsePackets.toLocaleString()}</p>
      <p>Responses with non-zero header codes: {activity.failedResponsePackets.toLocaleString()}</p>
      <p>Header codes exclude EDNS extended codes; unanswered queries are not included in that count.</p>
      {activity.unknownResponseCodes > 0 && <p>Responses without a readable code: {activity.unknownResponseCodes.toLocaleString()}</p>}
      {activity.unclassifiedPackets > 0 && <p>DNS packets without a readable query/response flag: {activity.unclassifiedPackets.toLocaleString()}</p>}
      <p>Average matched response time: {activity.averageResponseMillis === null ? 'Not available'
        : `${activity.averageResponseMillis.toLocaleString(undefined, { maximumFractionDigits: 3 })} ms`}
        {' '}({activity.timedResponses.toLocaleString()} timed {activity.timedResponses === 1 ? 'response' : 'responses'})</p>
      <h4>Queried names</h4>
      <p>Showing {activity.queriedNames.length.toLocaleString()} of {activity.totalQueriedNames.toLocaleString()} distinct names.</p>
      {activity.queriedNames.length ? <div className="audio-intelligence-transcriptions-table-wrap">
        <table className="audio-intelligence-transcriptions-table">
          <thead><tr><th scope="col">Name</th><th scope="col">Query packets</th></tr></thead>
          <tbody>{activity.queriedNames.map((name) => <tr key={name.name}>
            <td>{name.name}</td><td>{name.packets.toLocaleString()}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No query names detected.</p>}
      <h4>Response codes</h4>
      {activity.responseCodes.length ? <div className="audio-intelligence-transcriptions-table-wrap">
        <table className="audio-intelligence-transcriptions-table">
          <thead><tr><th scope="col">Header code</th><th scope="col">Response packets</th></tr></thead>
          <tbody>{activity.responseCodes.map((code) => <tr key={code.code}>
            <td>{RESPONSE_CODES[code.code] || 'Unknown'} ({code.code})</td>
            <td>{code.packets.toLocaleString()}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No response codes detected.</p>}
    </>}
  </section>;
}
