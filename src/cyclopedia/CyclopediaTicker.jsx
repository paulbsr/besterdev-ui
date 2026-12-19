import { useState, useEffect, useRef, React } from 'react'
import { Stack } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { subscribeToTickerPlayback } from '../banners/tickerPlayback';
import '../Fonts.css'


export default function CyclopediaTicker(props) {
  const [ fourtyRandomRecords, setFourtyRandomRecords] = useState([]);
  const navigate = useNavigate();
  const marqueeRef = useRef(null);

  useEffect(() => subscribeToTickerPlayback((paused) => {
    const marquee = marqueeRef.current;
    if (!marquee) return;
    if (paused) marquee.stop?.();
    else marquee.start?.();
  }), []);


    useEffect(() => {
        OAuth2APIClient.get('https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/cyclopedia/random40',
          {
            caller: 'CyclopediaTicker'
          }
        )
        .then((response) => {
          const fourtyRandomRecordsAPI = response.data;
          setFourtyRandomRecords(fourtyRandomRecordsAPI);
        })
        .catch((e) => console.error(e));
    }, []);



  return (
    <>
      {fourtyRandomRecords.length > 0 ? (
        <div className="ticker-container">
        <marquee ref={marqueeRef} scrollamount="5">
          <Stack direction="row">
            {fourtyRandomRecords.map((ticker) => (
              <div className="ticker" key={ticker.cyclopediaId}>
                <a onClick={() => navigate(`/cyclopediaedit/${ticker.cyclopediaId}`)} style={{ fontFamily: 'Segoe UI', fontSize: 'medium', color: 'var(--home-text, #336791)', textDecoration: 'none', cursor: 'pointer' }}>
                  <i>{ticker.cyclopediaName}</i>
                  </a>
              </div>
            ))}
          </Stack>
        </marquee>
        </div>
      ) 
      : 
      (
        <div style={{ paddingTop: 8 }}></div>
      )
      }
    </>
  );
}
