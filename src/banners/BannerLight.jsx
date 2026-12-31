import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tooltip } from 'react-tooltip';
import '../Fonts.css';
import './BannerLight.css';
import 'react-tooltip/dist/react-tooltip.css';
import { useBreakingNewsApi } from '../breakingnews/BreakingNewsApiContext';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { useIam } from '../iam/IamContext';
import { hasIamPermission } from '../iam/permissions';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import { getTickerPaused, setTickerPaused, subscribeToTickerPlayback } from './tickerPlayback';

import {
  FaReact,
  FaJava,
  FaNodeJs,
  FaPeopleArrows,
  FaUserTie,
  FaLinkedin
} from 'react-icons/fa';
import { BsHSquareFill } from 'react-icons/bs';
import { AiFillGoogleCircle } from 'react-icons/ai';
import {
  GiRapidshareArrow,
  GiGiftOfKnowledge,
  GiSpiderWeb,
  GiHouseKeys,
  GiWindmill,
  GiOpenBook,
} from 'react-icons/gi';
import {
  SiSpringboot,
  SiJavascript,
  SiOpenai,
  SiGooglecloud,
  SiAuth0,
  SiSwagger,
  SiGooglesearchconsole,
  SiBrevo,
} from 'react-icons/si';
import {
  BiLogoPostgresql,
  BiLogoHeroku,
  BiLogoGithub,
  BiLogoGoogle,
} from 'react-icons/bi';
import { BsPatchQuestion, BsPeopleFill } from 'react-icons/bs';
import {
  MdAdminPanelSettings,
  MdCalendarMonth,
  MdManageAccounts,
  MdRecordVoiceOver,
  MdLan,
  MdMonitorHeart,
  MdTask,
  MdTranscribe,
} from 'react-icons/md';
import { IoHome } from 'react-icons/io5';
import { FaAws } from 'react-icons/fa6';
import { TbCircleLetterB } from "react-icons/tb";
import { RiGrokAiFill } from "react-icons/ri";


const iconStyle = (color, size) => ({
  color: color === '#336791' ? 'var(--home-text, #336791)' : color === '#FFFFFF' ? 'var(--banner-light-white-icon, #FFFFFF)' : color,
  fontSize: size,
  cursor: 'pointer',
});

const navigationIconStyle = (size) => iconStyle('#FFFFFF', size);

const internalLinks = [
  { tooltip: 'Home', icon: <IoHome style={navigationIconStyle(28)} />, path: '/home' },
  { tooltip: 'Cyclopedia', icon: <GiGiftOfKnowledge style={navigationIconStyle(31)} />, path: '/cyclopediamanage' },
  { tooltip: 'Web Resources', icon: <GiSpiderWeb style={navigationIconStyle(30)} />, path: '/webresourcemanage' },
  { tooltip: 'HOWTOs', icon: <BsPatchQuestion style={navigationIconStyle(29)} />, path: '/howtomanage' },
  { tooltip: 'People Scorecard', icon: <BsPeopleFill style={navigationIconStyle(32)} />, path: '/peoplescorecard' },
  { tooltip: 'Tasks', icon: <MdTask style={navigationIconStyle(30)} />, path: '/taskmanage' },
  { tooltip: 'Calendar', icon: <MdCalendarMonth style={navigationIconStyle(30)} />, path: '/calendar' },
  { tooltip: 'IAM Management', icon: <MdAdminPanelSettings style={navigationIconStyle(31)} />, path: '/iam/manage' },
  { tooltip: 'Audio Intelligence', icon: <MdRecordVoiceOver style={navigationIconStyle(30)} />, path: '/transcription' },
  { tooltip: 'Wireshark', icon: <MdLan style={navigationIconStyle(30)} />, path: '/networking' },
    { tooltip: 'API Requests', icon: <MdMonitorHeart style={navigationIconStyle(30)} />, path: '/system/requests' },
  { tooltip: 'Diffie-Hellman Key Exchange', icon: <GiHouseKeys style={navigationIconStyle(32)} />, path: '/dhkeyexchange' },
  { tooltip: 'MyCV', icon: <FaUserTie style={navigationIconStyle(26)} />, path: '/mycv' },
  { tooltip: 'Candidate Hunt', icon: <FaPeopleArrows style={navigationIconStyle(30)} />, path: '/hunt' },
  { tooltip: 'Candidates', icon: <MdManageAccounts style={navigationIconStyle(35)} />, path: '/candidatemanage' },
  { tooltip: 'Dutch Language', icon: <GiWindmill style={iconStyle('#FF4F00', 32)} />, path: '/dutchlanguage' },
  { tooltip: 'Mijn Boek', icon: <GiOpenBook style={iconStyle('#FF4F00', 32)} />, path: '/dutchlanguagebook' },
];

const externalLinks = [
  
  { tooltip: 'ReactJS', icon: <FaReact style={iconStyle('#61dafb', 25)} />, href: 'https://react.dev' },
  { tooltip: 'JavaScript', icon: <SiJavascript style={iconStyle('#F0DB4F', 22)} />, href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' },
  { tooltip: 'NodeJS', icon: <FaNodeJs style={iconStyle('#8AC400', 25)} />, href: 'https://nodejs.org' },
  { tooltip: 'Java', icon: <FaJava style={iconStyle('#D5441C', 25)} />, href: 'https://www.java.com' },
  { tooltip: 'Spring Boot', icon: <SiSpringboot style={iconStyle('#6DB33F', 25)} />, href: 'https://spring.io/projects/spring-boot' },
  { tooltip: 'PostgreSQL', icon: <BiLogoPostgresql style={iconStyle('#336795', 25)} />, href: 'https://www.postgresql.org' },
  { tooltip: 'GitHub', icon: <BiLogoGithub style={iconStyle('#FFFFFF', 33)} />, href: 'https://github.com' },
  { tooltip: 'AWS Amplify', icon: <FaAws style={iconStyle('#ff8500', 33)} />, href: 'https://aws.amazon.com/amplify/' },
  { tooltip: 'Heroku Hosting', icon: <BiLogoHeroku style={iconStyle('#6762a6', 33)} />, href: 'https://dashboard.heroku.com/apps' },
  { tooltip: 'Google Account', icon: <BiLogoGoogle style={iconStyle('#4688F1', 33)} />, href: 'https://myaccount.google.com/' },
  { tooltip: 'Google Cloud', icon: <SiGooglecloud style={iconStyle('#4688F1', 31)} />, href: 'https://console.cloud.google.com' },
  { tooltip: 'Google Search Console', icon: <SiGooglesearchconsole style={iconStyle('#4688F1', 29)} />, href: 'https://search.google.com/search-console?resource_id=sc-domain%3Abester.ie' },
  { tooltip: 'Auth0 IAM', icon: <SiAuth0 style={iconStyle('#EB5424', 30)} />, href: 'https://manage.auth0.com' },
  { tooltip: 'Swagger', icon: <SiSwagger style={iconStyle('#85EA2D', 30)} />, href: '/swagger' },
  { tooltip: 'Brevo SMTP', icon: <SiBrevo style={iconStyle('#0B996E', 30)} />, href: 'https://app.brevo.com' },
  { tooltip: 'Hosting Ireland DNS', icon: <BsHSquareFill style={iconStyle('#23A5DE', 28)} />, href: 'https://clients.hostingireland.ie/index.php?rp=/login' },
  { tooltip: 'Groq Transcription', icon: <MdTranscribe style={iconStyle('#ffffff', 33)} />, href: 'https://console.groq.com/login' },
  { tooltip: 'OpenAI API', icon: <SiOpenai style={iconStyle('#10A37F', 31)} />, href: 'https://platform.openai.com/api-keys' },
];

const renderExternalLinks = (links, canEditRecords) => links.map(({ tooltip, icon, href }) => (
  <a
    key={tooltip}
    className="icon-pill"
    data-tooltip-id="banner-light-tooltip"
    data-tooltip-content={tooltip}
    href={canEditRecords ? href : undefined}
    role="link"
    aria-label={tooltip}
    aria-disabled={!canEditRecords}
    tabIndex={canEditRecords ? undefined : -1}
    target="_blank"
    rel="noreferrer"
  >
    {icon}
  </a>
));

export const TechStackIcons = () => {
  const canEditRecords = useRecordEditPermission();
  return (
    <div className="home-tech-stack" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: '15px' }}>
      <span style={{ fontFamily: 'Segoe UI', color: 'var(--home-text, #336791)' }}>my tech stack</span>
      {renderExternalLinks(externalLinks, canEditRecords)}
    </div>
  );
};

const BannerLight = ({
  showBreakingNewsTopic = true,
  showInternalLinks = true,
  showExternalLinks = true,
  alignIconsRight = false,
  showGitHubProfile = false,
  whiteIconColor,
}) => {
  const navigate = useNavigate();
  const [searchPhrase, setSearchPhrase] = useState('');
  const [editValue, setEditValue] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const canEditRecords = useRecordEditPermission();
  const { iamUser, loading: iamLoading, error: iamError } = useIam();
  const canViewCalendar = !iamLoading && !iamError &&
    hasIamPermission(iamUser, 'CALENDAR_ACCESS');
  const canViewTasks = !iamLoading && !iamError &&
    hasIamPermission(iamUser, 'TASKS_ACCESS');
  const canManageIam = !iamLoading && !iamError &&
    hasIamPermission(iamUser, 'USER_MANAGEMENT');
  const canViewAudio = !iamLoading && !iamError &&
    hasIamPermission(iamUser, 'AUDIO_ACCESS');
  const canViewPcap = !iamLoading && !iamError &&
    hasIamPermission(iamUser, 'PCAP_ACCESS');
  const [tickersPaused, setTickersPaused] = useState(getTickerPaused());

  useEffect(() => subscribeToTickerPlayback(setTickersPaused), []);

  const toggleTickers = () => {
    const paused = !tickersPaused;
    setTickerPaused(paused);
    setTickersPaused(paused);
  };

  // Load search phrase
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await OAuth2APIClient.get('/api/v1/searchphrase',
          {
            caller: 'Bannerlight'
          });
        const phrase = res.data?.[0]?.searchphrase;
        if (mounted && phrase) setSearchPhrase(phrase);
      } catch (e) {
        console.error('❌ Failed to load search phrase', e);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);


  const submitEdit = async () => {
    if (!editValue.trim() || editValue === searchPhrase) {
      setIsEditing(false);
      return;
    }

    try {
      await OAuth2APIClient.put(
        `/api/v1/searchphrase/update?newValue=${encodeURIComponent(editValue)}`
      );

      setSearchPhrase(editValue);

      // 🔥 THIS is what updates the ticker
      await refreshBreakingNews();

    } catch (e) {
      console.error('❌ Failed to update search phrase', e);
    } finally {
      setIsEditing(false);
    }
  };

  const { refreshBreakingNews } = useBreakingNewsApi();

  return (
    <div
      className="banner-light-left"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: alignIconsRight ? 'flex-end' : 'flex-start',
        gap: '15px',
        '--banner-light-white-icon': whiteIconColor,
      }}
    >
      <Tooltip
        id="banner-light-tooltip"
        border="1px solid var(--home-accent, #D5441C)"
        style={{ fontWeight: 700 }}
      />
      {showBreakingNewsTopic && <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>&nbsp;&nbsp;
        <button
          type="button"
          aria-label={tickersPaused ? 'Play tickers' : 'Pause tickers'}
          data-tooltip-id="banner-light-tooltip"
          data-tooltip-content={tickersPaused ? 'Play tickers' : 'Pause tickers'}
          onClick={toggleTickers}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 0,
            background: 'transparent',
            padding: 0,
          }}
        >
          <GiRapidshareArrow
            style={{
              ...iconStyle(tickersPaused ? '#D5441C' : '#336791', 28),
            }}
            aria-hidden="true"
          />
        </button>
        <span style={{ fontFamily: 'Segoe UI', color: 'var(--home-text, #336791)' }}>
          Breaking News topic:
        </span>

        {canEditRecords && isEditing ? (
          <input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={submitEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitEdit();
              if (e.key === 'Escape') setIsEditing(false);
            }}
            style={{
              fontFamily: 'Segoe UI',
              fontSize: 'medium',
              color: 'var(--home-accent, #D5441C)',
              border: '1.25px solid #ccc',
              borderRadius: 4,
              padding: '2px 6px',
              marginRight: '40px',
              width: '100px',      // 👈 THIS
            }}
          />
        ) : (
          <i
            onClick={canEditRecords ? () => {
              setEditValue(searchPhrase);
              setIsEditing(true);
            } : undefined}
            style={{
              fontFamily: 'Segoe UI',
              color: 'var(--home-accent, #D5441C)',
              cursor: canEditRecords ? 'pointer' : 'default',
              // textDecoration: 'underline dotted',
            }}
            title={canEditRecords ? 'Click to edit' : undefined}
          >
            {searchPhrase}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          </i>
        )}
      </div>}

      {showGitHubProfile && (
        <div className="banner-light-profile-links">
          <a
            className="banner-light-profile-link"
            href="https://github.com/paulbsr"
            target="_blank"
            rel="noreferrer"
          >
            <BiLogoGithub style={iconStyle('#336791', 28)} aria-hidden="true" />
            <span>https://github.com/paulbsr</span>
          </a>
          <a
            className="banner-light-profile-link"
            href="https://www.linkedin.com/in/paul-bester-4196952b/"
            target="_blank"
            rel="noreferrer"
          >
            <FaLinkedin style={iconStyle('#0A66C2', 28)} aria-hidden="true" />
            <span>https://www.linkedin.com/in/paul-bester-4196952b/</span>
          </a>
        </div>
      )}

      {showInternalLinks && internalLinks
        .filter(({ path }) => {
          if (path === '/calendar') return canViewCalendar;
          if (path === '/taskmanage') return canViewTasks;
          if (path === '/iam/manage' || path === '/system/requests') return canManageIam;
          if (path === '/transcription') return canViewAudio;
          if (path === '/networking') return canViewPcap;
          return true;
        })
        .map(({ tooltip, icon, path }, idx) => (
        <div
          key={idx}
          className="icon-pill"
          data-tooltip-id="banner-light-tooltip"
          data-tooltip-content={tooltip}
          onClick={() => navigate(path)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              navigate(path);
            }
          }}
          role="button"
          aria-label={tooltip}
          tabIndex={0}
        >
          {icon}
        </div>
      ))}

      {showExternalLinks && renderExternalLinks(
        externalLinks.filter(({ tooltip }) => !(showGitHubProfile && tooltip === 'GitHub')),
        canEditRecords
      )}
    </div>
  );
};
export default BannerLight;