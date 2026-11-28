import BannerWhiteDutchLanguage from '../banners/BannerWhiteDutchLanguage';
import GradientLine from '../gradientlines/GradientLine';
import BannerLight from '../banners/BannerLight';
import GradientLineThin from '../gradientlines/GradientLineThin';
import ToastComponent from '../ToastComponent';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import DutchLanguage_Ticker from "../dutchlanguage/DutchLanguage_Ticker";
import DutchLanguageMijnBoek from '../dutchlanguage/mijnboek/DutchLanguage_MijnBoek';
import Footer from '../Footer';

export default function PageDutchLanguageBook() {
    return (
      <div>
        <BannerWhiteDutchLanguage />
        <GradientLine />
        <BannerLight whiteIconColor="#336791" />
        <GradientLineThin />
        <DutchLanguage_Ticker />
        <GradientLineThin />
        <CombinedCreateFP />
        <DutchLanguageMijnBoek />
        <Footer />
        <ToastComponent />
      </div>
    )
  };