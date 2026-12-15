
import BannerWhite from "../banners/BannerWhite";
import BannerLight from "../banners/BannerLight";
import GradientLine from "../gradientlines/GradientLine";
import GradientLineThin from "../gradientlines/GradientLineThin";
import NasaGcn from "../nasagcn/NasaGcn";
import Footer from "../Footer";
import "../HomePage.css";

export default function PageNasaGcn() {
  return (
    <div className="home-route nasa-gcn-route" data-theme="dark">
      <BannerWhite />
      <GradientLine />
      <BannerLight />
      <GradientLineThin />

      <main className="home-page">
        <NasaGcn />
      </main>

      <Footer />
    </div>
  );
}
