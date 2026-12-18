// Temporarily disabled along with the homepage visit notification.
// import { useEffect, useRef } from 'react';
import BannerWhite from '../banners/BannerWhite';
import GradientLine from '../gradientlines/GradientLine';
import BannerLight from '../banners/BannerLight';
import GradientLineThin from '../gradientlines/GradientLineThin';
import Footer from '../Footer';
import HomePage22 from '../HomePage22';
import ToastComponent from '../ToastComponent';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
// import OAuth2APIClient from '../oauth2/OAuth2APIClient';

export default function PageHome() {
  /*
  const homepageVisitReported = useRef(false);

  useEffect(() => {
    if (homepageVisitReported.current) return;
    homepageVisitReported.current = true;

    OAuth2APIClient.post('/api/v1/homepage/visit', null, { caller: 'PageHome/visit' })
      .catch((error) => console.error('Failed to send homepage visit notification:', error));
  }, []);
  */

  return (
      <div className="home-route" data-theme="dark">
        <BannerWhite />
        <GradientLine />
        <BannerLight showExternalLinks={false} />
        <GradientLineThin />
        <BreakingNews />
        <GradientLineThin />
        <CyclopediaTicker />
        <GradientLineThin />
        <CombinedCreateFP className="home-quick-adds home-quick-adds-tight" />
        <HomePage22 />
        <Footer/>
        <ToastComponent />
      </div>
  );
}