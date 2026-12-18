import BannerWhite from '../banners/BannerWhite';
import GradientLine from '../gradientlines/GradientLine';
import BannerLight from '../banners/BannerLight';
import GradientLineThin from '../gradientlines/GradientLineThin';
import ToastComponent from '../ToastComponent';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import DHKeyExchange from '../dhkeyexchange/DHKeyExchange';
import '../HomePage.css';
import '../dhkeyexchange/DHKeyExchange.css';

export default function PageDHKeyExchange() {
    return (
      <div className="home-route dh-exchange-route" data-theme="dark">
        <BannerWhite />
        <GradientLine />
        <BannerLight />
        <GradientLineThin />
        <BreakingNews />
        <GradientLineThin />
        <CyclopediaTicker />
        <GradientLineThin />
        <CombinedCreateFP className="home-quick-adds" />
        <DHKeyExchange />
        <ToastComponent />
      </div>
    )
  };