import { useState, useEffect } from 'react';
import '../Fonts.css';
import { useWebsiteApi } from '../websites/WebSiteAPIProvider';
import DHKeyExchange2 from './DHKeyExchange2';

export default function DHKeyExchange(props) {
  const [websitedata1, setWebsitedata1] = useState([]);
  const { websiterootdata, loading, error } = useWebsiteApi(); //gebruik van die nuwe useContext :-)

  useEffect(() => {
    if (websiterootdata && Array.isArray(websiterootdata)) {
      const filteredwebsites = websiterootdata.filter(site => site.howtoIdFk === props.howto_id);
      const sortedfilteredwebsites = filteredwebsites.sort((a, b) => a.websiteName.localeCompare(b.websiteName));
      setWebsitedata1(sortedfilteredwebsites);
    }
  }, [websiterootdata, props.howto_id]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  const InnerTableLeft = () => {
    const groupedData = {};

    websitedata1.forEach((row) => {
      if (!groupedData[row.websiteCat]) {
        groupedData[row.websiteCat] = [];
      }
      groupedData[row.websiteCat].push(row);
    });

    const sortedCategories = Object.keys(groupedData).sort();

    return (
      <aside className="dh-exchange-resources" aria-label="Related resources">
        <h2>Resources</h2>
        {sortedCategories.map((category) => (
          <div key={category}>
            <h3>{category}</h3>
            <ul>
              {groupedData[category].map((record, index) => (
                <li key={index}>
                  <a href={record.websiteUrl} target="_blank" rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={record.websiteDesc}>
                    {record.websiteName}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
    );
  };

  return (
    <main className={`dh-exchange-page${websitedata1.length ? ' has-resources' : ''}`}>
      {websitedata1.length > 0 && <InnerTableLeft />}
      <DHKeyExchange2 howto_ids={2852} />
    </main>
  );
}
