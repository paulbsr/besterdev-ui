import { useAuth0 } from '@auth0/auth0-react';
import { TbLetterA } from "react-icons/tb";
import { TbLetterT } from "react-icons/tb";
import { TbLetterR } from "react-icons/tb";
import { TbLetterI } from "react-icons/tb";
import { TbLetterB } from "react-icons/tb";
import { TbLetterO } from "react-icons/tb";
import { TbLetterE } from "react-icons/tb";
import { TbLetterD } from "react-icons/tb";
import { TbLetterC } from "react-icons/tb";
import { TbLetterS } from "react-icons/tb";
import { TbLetterK } from "react-icons/tb";
import { TbLetterW } from "react-icons/tb";
import { TbLetterL } from "react-icons/tb";
import { TbLetterG } from "react-icons/tb";
import { TbLetterN } from "react-icons/tb";
import { TbLetterP } from "react-icons/tb";
import { TbLetterY } from "react-icons/tb";
import { Link } from 'react-router-dom';
import LogoutButton from '../iam/LogoutButton';
import ConsoleFrame from '../consolelogs/ConsoleFrame';

const BannerWhite = () => {
    const { isAuthenticated, isLoading, user, loginWithRedirect } = useAuth0();

    const loginName = user?.name || user?.email || 'Unknown user';

    return (
        <div className="banner-white banner-white-with-diagnostics">
            <div>&nbsp;</div>

            <div className="home-banner-content">

                <Link
                    to="/home"
                    className="home-brand-mark"
                    aria-label="Home"
                    data-tooltip-id="insert"
                    data-tooltip-content="Home"
                >
                    <span className="home-brand-mark-ring" aria-hidden="true" />
                    <span className="home-brand-mark-letter" aria-hidden="true">B</span>
                </Link>

                <TbLetterB className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />
                <TbLetterE className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />
                <TbLetterS className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />
                <TbLetterT className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />
                <TbLetterE className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />
                <TbLetterR className="home-banner-bester-letter home-banner-name-letter" style={{ color: '#336791', fontSize: '40px' }} />. i e

                {/* Tagline spacing */}
                &nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;
                &nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;
                &nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;
                &nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;&nbsp; &nbsp; &nbsp;

                <TbLetterC className="home-banner-brand-letter" style={{ color: '#D5441C', fontSize: '9px' }} />
                <TbLetterO className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '10px' }} />
                <TbLetterN className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '11px' }} />
                <TbLetterT className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '12px' }} />
                <TbLetterA className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '13px' }} />
                <TbLetterI className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterN className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterI className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterN className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterG className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />

                &nbsp; &nbsp; &nbsp;

                <TbLetterK className="home-banner-brand-letter" style={{ color: '#D5441C', fontSize: '18px' }} />
                <TbLetterN className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterO className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterW className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterL className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterE className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterD className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterG className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterE className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />

                &nbsp; &nbsp; &nbsp;

                <TbLetterE className="home-banner-brand-letter" style={{ color: '#D5441C', fontSize: '16px' }} />
                <TbLetterN className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '14px' }} />
                <TbLetterT className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '13px' }} />
                <TbLetterR className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '12px' }} />
                <TbLetterO className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '11px' }} />
                <TbLetterP className="home-banner-bester-letter" style={{ color: '#336791', fontSize: '10px' }} />
                <TbLetterY className="home-banner-bester-letter banner-white-tagline-end" style={{ color: '#336791', fontSize: '9px', marginRight: '300px' }} />

                {/* Auth0 login status */}
                {/* Auth0 login status */}
                <span
                    style={{
                        marginLeft: '15px',
                        whiteSpace: 'nowrap',
                        fontFamily: 'Segoe UI',
                        fontSize: '13px',
                        fontWeight: 400
                    }}
                >
                    {isLoading ? (
                        <span style={{ color: '#fff' }}>
                            Checking login...
                        </span>
                    ) : isAuthenticated ? (
                        <span style={{ color: '#fff' }}>
                            Logged in: {loginName}
                            <LogoutButton color="#fff" fontWeight={400} />
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() =>
                                loginWithRedirect({
                                    appState: {
                                        returnTo: window.location.pathname + window.location.search
                                    }
                                })
                            }
                            style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                color: '#fff',
                                fontFamily: 'Segoe UI',
                                fontSize: '13px',
                                fontWeight: 400,
                                cursor: 'pointer',
                                textDecoration: 'underline'
                            }}
                        >
                            Sign In
                        </button>
                    )}
                </span>

            </div>
            <div className="banner-white-diagnostics"><ConsoleFrame /></div>
        </div>
    );
};

export default BannerWhite;