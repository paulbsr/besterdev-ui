import React from 'react';

function ResultsTable({ title, total, columns, children, count }) {
  return <section>
    <h4>{title}</h4>
    <p>Showing {count.toLocaleString()} of {total.toLocaleString()}.</p>
    {count === 0 ? <p>No data detected.</p> : <div className="audio-intelligence-transcriptions-table-wrap">
      <table className="audio-intelligence-transcriptions-table">
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>}
  </section>;
}

function hostname(address, endpoints) {
  const endpoint = endpoints.find((item) => item.name === address);
  if (!endpoint) return 'Not looked up';
  if (endpoint.hostname) return `${endpoint.hostname} (unverified)`;
  return endpoint.dnsStatus === 'NOT_FOUND' ? 'No reverse DNS record' : 'DNS unavailable';
}

export default function PcapHostAnalysis({ details, endpoints }) {
  if (!details) return <p>Host analysis is unavailable; update the API.</p>;
  return <section aria-label="IP address and host analysis">
    <h3>IP address and host analysis</h3>
    <p>Bytes use original frame lengths, including link-layer headers. Observed MAC addresses may be
      next-hop devices and do not necessarily identify the IP host. Only the existing top 10 IP endpoints
      are reverse-DNS queried.</p>
    <p>Conversations group each IP pair across ports and protocols. Encapsulated packets can contribute
      to more than one IP pair.</p>
    <ResultsTable title="IP hosts" total={details.totalHosts} count={details.hosts.length}
      columns={['IP address', 'Reverse DNS', 'Observed MAC addresses', 'Packets', 'Sent packets',
        'Received packets', 'Sent bytes', 'Received bytes']}>
      {details.hosts.map((host) => <tr key={host.address}>
        <td>{host.address}</td><td>{hostname(host.address, endpoints)}</td>
        <td>{host.macAddresses.length ? host.macAddresses.join(', ') : 'Not observed'}
          {host.additionalMacAddresses && ' (additional addresses omitted)'}</td>
        <td>{host.packets.toLocaleString()}</td><td>{host.sentPackets.toLocaleString()}</td>
        <td>{host.receivedPackets.toLocaleString()}</td><td>{host.sentBytes.toLocaleString()}</td>
        <td>{host.receivedBytes.toLocaleString()}</td>
      </tr>)}
    </ResultsTable>
    <ResultsTable title="MAC addresses" total={details.totalMacAddresses} count={details.macAddresses.length}
      columns={['MAC address', 'Packets', 'Sent bytes', 'Received bytes']}>
      {details.macAddresses.map((mac) => <tr key={mac.address}>
        <td>{mac.address}</td><td>{mac.packets.toLocaleString()}</td>
        <td>{mac.sentBytes.toLocaleString()}</td><td>{mac.receivedBytes.toLocaleString()}</td>
      </tr>)}
    </ResultsTable>
    <ResultsTable title="Conversations" total={details.totalConversations} count={details.conversations.length}
      columns={['Host A', 'Host B', 'Packets', 'A to B packets', 'B to A packets', 'A to B bytes', 'B to A bytes']}>
      {details.conversations.map((conversation) => <tr key={`${conversation.firstAddress}|${conversation.secondAddress}`}>
        <td>{conversation.firstAddress}</td><td>{conversation.secondAddress}</td>
        <td>{conversation.packets.toLocaleString()}</td><td>{conversation.firstToSecondPackets.toLocaleString()}</td>
        <td>{conversation.secondToFirstPackets.toLocaleString()}</td>
        <td>{conversation.firstToSecondBytes.toLocaleString()}</td><td>{conversation.secondToFirstBytes.toLocaleString()}</td>
      </tr>)}
    </ResultsTable>
    <ResultsTable title="TCP and UDP port usage" total={details.totalPorts} count={details.ports.length}
      columns={['Protocol', 'Port', 'Packets', 'As source', 'As destination']}>
      {details.ports.map((port) => <tr key={`${port.protocol}:${port.port}`}>
        <td>{port.protocol}</td><td>{port.port}</td><td>{port.packets.toLocaleString()}</td>
        <td>{port.sourcePackets.toLocaleString()}</td><td>{port.destinationPackets.toLocaleString()}</td>
      </tr>)}
    </ResultsTable>
  </section>;
}
