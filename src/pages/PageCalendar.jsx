import BannerWhite from '../banners/BannerWhite';
import BannerLight from '../banners/BannerLight';
import GradientLine from '../gradientlines/GradientLine';
import GradientLineThin from '../gradientlines/GradientLineThin';
import Calendar from '../calendar/Calendar';
import '../HomePage.css';
import '../calendar/Calendar.css';

export default function PageCalendar() {
  return (
    <div className="home-route calendar-route" data-theme="dark">
      <BannerWhite />
      <GradientLine />
      <BannerLight />
      <GradientLineThin />
      <Calendar />
    </div>
  );
}
