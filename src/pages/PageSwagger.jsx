import React, { useEffect, useRef, useState } from 'react';
import BannerWhite from '../banners/BannerWhite';
import GradientLine from '../gradientlines/GradientLine';
import BannerLight from '../banners/BannerLight';
import GradientLineThin from '../gradientlines/GradientLineThin';
import Footer from '../Footer';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import '../Fonts.css';
import '../HomePage.css';
import './PageSwagger.css';

const Swagger = () => {
  const swaggerUrl = `${OAuth2APIClient.defaults.baseURL}/swagger-ui/index.html`;
  const swaggerOrigin = new URL(swaggerUrl).origin;
  const iframeRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(null);

  const requestHeight = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'bester-swagger-resize-request' }, swaggerOrigin);
  };

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== swaggerOrigin || event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type !== 'bester-swagger-height' ||
          !Number.isFinite(event.data.height) || event.data.height <= 0) return;
      setIframeHeight(Math.ceil(event.data.height));
    };

    window.addEventListener('message', handleMessage);
    iframeRef.current?.contentWindow?.postMessage({ type: 'bester-swagger-resize-request' }, swaggerOrigin);
    return () => window.removeEventListener('message', handleMessage);
  }, [swaggerOrigin]);

  return (
    <div className="home-route" data-theme="dark">
      <BannerWhite />
      <GradientLine />
      <BannerLight />
      <GradientLineThin />
      <BreakingNews />
      <GradientLineThin />
      <CyclopediaTicker />
      <GradientLineThin />
      <CombinedCreateFP className="home-quick-adds" />
      <main className="home-page swagger-page">
        <div className="home-dashboard">
          <header className="home-intro">
            <div>
              <p className="home-eyebrow">BESTER · KNOWLEDGE WORKSPACE</p>
              <h1>API documentation</h1>
              <p>Explore and search the BesterDev API endpoints.</p>
            </div>
          </header>
          <section className="home-panel swagger-panel" aria-label="API endpoints">
            <a className="swagger-open-link" href={swaggerUrl} target="_blank" rel="noopener noreferrer">
              Open Swagger in a new tab
            </a>
            <iframe
              ref={iframeRef}
              title="Swagger UI"
              src={swaggerUrl}
              onLoad={requestHeight}
              style={iframeHeight === null ? undefined : { height: `${iframeHeight}px` }}
            />
          </section>
        </div>
      </main>
      <Footer/>
    </div>
  );
};

export default Swagger;
