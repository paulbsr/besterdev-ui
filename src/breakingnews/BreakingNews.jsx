
import { Stack } from '@mui/material';
import { useBreakingNewsApi } from './BreakingNewsApiContext';
import { subscribeToTickerPlayback } from '../banners/tickerPlayback';
import { useEffect, useRef } from 'react';
import '../Fonts.css'


export default function BreakingNews() {
  const { breakingnews, loading, error } = useBreakingNewsApi();
  const marqueeRef = useRef(null);

  useEffect(() => subscribeToTickerPlayback((paused) => {
    const marquee = marqueeRef.current;
    if (!marquee) return;
    if (paused) marquee.stop?.();
    else marquee.start?.();
  }), []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error</div>;

  const shuffledNews = [...breakingnews].sort(() => Math.random() - 0.5);
  console.log('breakingnews length:', breakingnews?.length);
  return (
    <div className="home-breaking-news">
      <marquee ref={marqueeRef} scrollamount="6">
        <Stack direction="row" spacing={2}>
          {shuffledNews.map((news) => (
            <div className="ticker" key={news.news_url}>
              <a
                href={news.news_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: 'Segoe UI',
                  fontSize: 'medium',
                  color: 'var(--home-text, #336791)',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                <span className="home-breaking-news-source">{news.news_source}:</span>{' '}
                <i style={{ color: 'var(--home-text, #D5441C)' }}>{news.news_title}</i>
              </a>
            </div>
          ))}
        </Stack>
      </marquee>
    </div>
  );
}