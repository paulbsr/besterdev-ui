import React from 'react';

const PORT_SERVICES = {
  TCP: {
    20: 'FTP data', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP',
    110: 'POP3', 143: 'IMAP', 389: 'LDAP', 443: 'HTTPS', 445: 'SMB', 465: 'SMTPS',
    587: 'SMTP submission', 636: 'LDAPS', 853: 'DNS over TLS', 993: 'IMAPS', 995: 'POP3S',
    1433: 'Microsoft SQL Server', 1883: 'MQTT', 2375: 'Docker', 2376: 'Docker TLS',
    3000: 'Development web server', 3306: 'MySQL', 3389: 'Remote Desktop', 5432: 'PostgreSQL',
    5672: 'AMQP', 5900: 'VNC', 6379: 'Redis', 8080: 'HTTP alternate', 8443: 'HTTPS alternate',
    8883: 'MQTT over TLS', 9200: 'Elasticsearch', 27017: 'MongoDB',
  },
  UDP: {
    53: 'DNS', 67: 'DHCP server', 68: 'DHCP client', 69: 'TFTP', 123: 'NTP',
    137: 'NetBIOS name service', 138: 'NetBIOS datagram service', 161: 'SNMP', 162: 'SNMP traps',
    443: 'QUIC / HTTPS', 500: 'IKE', 514: 'Syslog', 520: 'RIP', 546: 'DHCPv6 client',
    547: 'DHCPv6 server', 1900: 'SSDP', 3389: 'Remote Desktop', 4500: 'IPsec NAT traversal',
    5353: 'Multicast DNS', 5355: 'LLMNR',
  },
};

function ResultsTable({ title, total, columns, children, count, description }) {
  return <section>
    <h4>{title}</h4>
    {description && <p>{description}</p>}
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
      description="Service names are common uses of each protocol and port, not confirmed traffic identification."
      columns={['Protocol', 'Port', 'Common service', 'Packets', 'As source', 'As destination']}>
      {details.ports.map((port) => <tr key={`${port.protocol}:${port.port}`}>
        <td>{port.protocol}</td><td>{port.port}</td><td>{PORT_SERVICES[port.protocol]?.[port.port] || 'Unknown'}</td>
        <td>{port.packets.toLocaleString()}</td>
        <td>{port.sourcePackets.toLocaleString()}</td><td>{port.destinationPackets.toLocaleString()}</td>
      </tr>)}
    </ResultsTable>
  </section>;
}
