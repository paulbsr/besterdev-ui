import { useEffect, useState } from 'react';
import '../Fonts.css';
import './MyCV.css';
import TUS from './TUS.png';
import TUS2 from './TUS2.png';
import LYIT from './LYIT.png';
import DCU from './DCU.png';
import GM from './GM.png';
import HP from './HP.png';
import DELL from './DELL.png';
import BSR from './BSR.jpg';
import Testimonial_TB from './Testimonial_TB.png';
import Testimonial_2 from './Testimonial_2.png';
import { GiCheckMark, GiSkills } from 'react-icons/gi';
import { MdOutlineSummarize, MdWorkOutline } from 'react-icons/md';
import { FaComments } from 'react-icons/fa6';
import { IoTrophyOutline } from 'react-icons/io5';
import { Popover } from '@mui/material';
import MyCVEmployerRoles from './MyCVEmployerRoles';
import MyCVSummaryRecord from './MyCVSummaryRecord';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';

const apiBaseUrl = 'https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/mycv';
const EXPERTISE_DETAILS = {
  'leadership & management': '21 years in diverse technical domains.',
  'software engineering': 'Connected Vehicle IoT & Enterprise Application.',
  'network engineering': 'Carrier Migration & SD-WAN Modernization at 84 facilities. ',
  'data centre build-out': 'Recommissioned mothballed facility within 9 months',
  'overseas/expat assignment': 'Bootstrapped a Support Organization in Malaysia.',
  'contact centre': 'Insourced. Modernized. Support.',
  'programme & project management': 'Prolific organizer. Hyper efficient, salted PM. PRINCE2 qualified.',
  'recruitment': 'Including high-volume campaigns at all levels.',
  'organizational start-up': 'Multiple greenfield team formation, upskilling and scaling.',
  'training / upskilling': 'Live and encourage the philosophy of Lifelong Learning.',
  'insourcing': 'Multitude of enterprise-level insourcing incl. Contact Centre,  Video Collaboration, Unified Communications and Audio conferencing.',
  'customer relationship': 'Excellent customer-facing etiquette, both commercial & internal.',
  'collaboration technologies': 'Integrated Cisco Telepresence. Microsoft Teams. On-prem Audio Conferencing.',
  'outsourcing': 'Microsoft Azure replatforming.',
  'vendor management': 'Extensive supplier management experience.',
  'crisis response & management': 'Covid-19 pandemic business continuity.',
  'connected vehicle / automotive iot': 'M2M and Consumer eSIM.'
};
const TESTIMONIAL_FEEDBACK = [
    {
    id: 'testimonial-2',
    name: 'Leadership Feedback - Vice President, IT',
    description: '"Continue creating a welcoming environment for all skill levels. Continue superb organization for very complex tasks. Continue being the guy that can get things done without specific instruction or guidance. Continue educating those who are newer to the workforce."',
  },

  {
    id: 'testimonial-1',
    name: 'Leadership Feedback - Vice President, IT',
    description: '"Paul, in appreciation for all you do, always going above and beyond. We’d be lost without your support. Thx, Tony."',
  },

];

function SectionHeading({ icon, children, expanded, onClick, id, className = '' }) {
  return (
    <button
      className={`cv-section-toggle ${className}`.trim()}
      type="button"
      aria-expanded={expanded}
      aria-controls={id}
      onClick={onClick}
    >
      {icon}
      <span>{children}</span>
      <span className="cv-toggle-indicator" aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>
  );
}

export default function MyCV() {
  const [checkForRecords, setCheckForRecords] = useState(true);
  const [isExpandedExpertise, setExpandedExpertise] = useState(true);
  const [expandedExpertiseId, setExpandedExpertiseId] = useState(null);
  const [expertiseAnchor, setExpertiseAnchor] = useState(null);
  const [isExpandedFeedback, setExpandedFeedback] = useState(false);
  const [isExpandedTestimonials, setExpandedTestimonials] = useState(false);
  const [mycvdata, setMycvdata] = useState([]);
  const [mycvcareersummary, setMycvcareersummary] = useState([]);
  const [mycvcareerexpertise, setMycvcareerexpertise] = useState([]);
  const [feedbackEntries, setFeedbackEntries] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState(null);

  useEffect(() => {
    OAuth2APIClient.get(apiBaseUrl)
      .then(({ data }) => {
        data.sort((a, b) => b.employer_id - a.employer_id);
        setMycvdata(data);
      })
      .catch((error) => console.error('Error fetching CV data:', error));
  }, [checkForRecords]);

  useEffect(() => {
    OAuth2APIClient.get(`${apiBaseUrl}/summary`)
      .then(({ data }) => setMycvcareersummary(data))
      .catch((error) => console.error('Error fetching CV summary:', error));
  }, [checkForRecords]);

  useEffect(() => {
    OAuth2APIClient.get(`${apiBaseUrl}/expertise`)
      .then(({ data }) => {
        data.sort((a, b) => a.id - b.id);
        setMycvcareerexpertise(data);
      })
      .catch((error) => console.error('Error fetching CV expertise:', error));
  }, [checkForRecords]);

  useEffect(() => {
    let active = true;

    OAuth2APIClient.get('/api/v1/cyclopedia', {
      caller: 'MyCV/leadershipFeedback',
    })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error('Cyclopedia response is invalid.');
        }
        if (active) {
          setFeedbackEntries(data.filter((entry) =>
            entry?.cyclopediaName?.trim().toLowerCase().startsWith('leadership feedback')
          ));
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Failed to load leadership feedback:', error);
          setFeedbackError('Unable to load leadership feedback.');
        }
      })
      .finally(() => {
        if (active) setFeedbackLoading(false);
      });

    return () => { active = false; };
  }, []);

  const displayedFeedbackEntries = [
    ...TESTIMONIAL_FEEDBACK,
    ...feedbackEntries.map((entry) => ({
      id: `cyclopedia-${entry.cyclopediaId}`,
      name: entry.cyclopediaName,
      description: entry.cyclopediaDesc,
    })),
  ];

  return (
    <div className="cv-route" data-theme="dark">
      <div className="cv-page">
        <div className="cv-dashboard">
          <header className="cv-intro">
            <div>
              <p className="cv-eyebrow">PAUL BESTER · CURRICULUM VITAE</p>
              <h1>Skills, Experience and Education</h1>
              <p>
                A snapshot of my career, technical strengths, and continuous learning.
              </p>
            </div>
          </header>

          <div className="cv-grid">
            <aside className="cv-left-column">
              <section className="cv-panel cv-education-panel" aria-labelledby="cv-learning-title">
                <div className="cv-panel-heading">
                  <div>
                    <h2 id="cv-learning-title">Life long learning</h2>
                    <p>Postgraduate study and continuing development</p>
                  </div>
                </div>
                <div className="cv-education-list">
                  <article className="cv-education-item">
                    <img src={TUS2} alt="Technological University of the Shannon" />
                    <h3>MSc. Software Design (Cybersecurity)</h3>
                    <p>Technological University of the Shannon · 2025</p>
                  </article>
                  <article className="cv-education-item">
                    <img src={LYIT} alt="Letterkenny Institute of Technology" />
                    <h3>MSc. Software Design (Cloud Native)</h3>
                    <p>Technological University of the Shannon · 2022</p>
                    <div className="cv-transcripts">
                      <h4>Academic transcripts</h4>
                      <ul>
                        <li><a href={`${process.env.PUBLIC_URL}/conferment-docs/tus-transcript-2025-cyber.pdf`} target="_blank" rel="noreferrer">TUS Cybersecurity, 2025 (PDF)</a></li>
                        <li><a href={`${process.env.PUBLIC_URL}/conferment-docs/tus-transcript-2022-cloud.pdf`} target="_blank" rel="noreferrer">TUS Cloud Native, 2022 (PDF)</a></li>
                        <li><a href={`${process.env.PUBLIC_URL}/conferment-docs/tus-transcript-2022-cloud.pdf`} target="_blank" rel="noreferrer">LYIT Cloud Computing, 2022 (PDF)</a></li>
                        <li><a href={`${process.env.PUBLIC_URL}/conferment-docs/dcu-transcript-2009.pdf`} target="_blank" rel="noreferrer">DCU Computer Science, 2009 (PDF)</a></li>
                      </ul>
                    </div>
                  </article>
                </div>
              </section>
            </aside>

            <main className="cv-main-column">
              <section className="cv-panel cv-summary-panel" aria-labelledby="cv-summary-title">
                <div className="cv-panel-heading">
                  <MdOutlineSummarize aria-hidden="true" />
                  <div>
                    <h2 id="cv-summary-title">Professional summary</h2>
                  </div>
                </div>
                <div className="cv-summary-copy">
                  {mycvcareersummary.map((summary) => (
                    <MyCVSummaryRecord key={summary.id} summary={summary}
                      onSaved={() => setCheckForRecords((value) => !value)} />
                  ))}
                </div>
              </section>

              <section className="cv-panel cv-accordion-panel cv-expertise-panel">
                <SectionHeading
                  icon={<GiSkills aria-hidden="true" />}
                  expanded={isExpandedExpertise}
                  onClick={() => setExpandedExpertise((expanded) => !expanded)}
                  id="cv-expertise-content"
                >
                  Areas of expertise
                </SectionHeading>
                {isExpandedExpertise && (
                  <ul className="cv-expertise-list" id="cv-expertise-content">
                    {mycvcareerexpertise.map((expertise) => {
                      const isExpanded = expandedExpertiseId === expertise.id;
                      const detailsId = `cv-expertise-details-${expertise.id}`;
                      const expertiseName = expertise.expertise_desc.trim().toLowerCase();
                      const detail = EXPERTISE_DETAILS[expertiseName]
                        ?? (expertiseName.includes('software engineering')
                          ? EXPERTISE_DETAILS['software engineering']
                          : expertise.expertise_desc);
                      return (
                        <li key={expertise.id}>
                          <button
                            className="cv-expertise-toggle"
                            type="button"
                            aria-expanded={isExpanded}
                            aria-describedby={isExpanded ? detailsId : undefined}
                            onClick={(event) => {
                              setExpertiseAnchor(isExpanded ? null : event.currentTarget);
                              setExpandedExpertiseId(isExpanded ? null : expertise.id);
                            }}
                          >
                            <GiCheckMark aria-hidden="true" />
                            <span>{expertise.expertise_desc}</span>
                          </button>
                          <Popover
                            id={detailsId}
                            open={isExpanded}
                            anchorEl={expertiseAnchor}
                            onClose={() => {
                              setExpandedExpertiseId(null);
                              setExpertiseAnchor(null);
                            }}
                            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                            PaperProps={{ className: 'cv-expertise-popover' }}
                          >
                            {detail}
                          </Popover>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="cv-panel cv-accordion-panel">
                <SectionHeading
                  icon={<FaComments aria-hidden="true" />}
                  expanded={isExpandedFeedback}
                  onClick={() => setExpandedFeedback((expanded) => !expanded)}
                  id="cv-feedback-content"
                  className="cv-feedback-toggle"
                >
                  Testimonial Feedback
                </SectionHeading>
                {isExpandedFeedback && (
                  <div id="cv-feedback-content">
                    {feedbackLoading && <p role="status">Loading feedback...</p>}
                    {feedbackError && <p role="alert">{feedbackError}</p>}
                    <ul className="cv-feedback-list" aria-label="Feedback entries">
                      {displayedFeedbackEntries.map((entry) => (
                        <li key={entry.id}>
                          <GiCheckMark aria-hidden="true" />
                          <div className="cv-feedback-entry">
                            {entry.name && <h3>{entry.name}</h3>}
                            <p><i>{entry.description}</i></p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>

              <section className="cv-panel cv-career-panel" aria-labelledby="cv-career-title">
                <div className="cv-panel-heading">
                  <MdWorkOutline aria-hidden="true" />
                  <div>
                    <h2 id="cv-career-title">Professional experience</h2>
                    <p>Roles and the work behind them</p>
                  </div>
                </div>
                <div className="cv-employers">
                  {mycvdata.map((employer) => {
                    const hasCalculatedTenure = ['Hewlett Packard', 'Dell Inc.'].includes(employer.employer_name);
                    const startYear = Number(employer.employer_start);
                    const storedEndYear = Number(employer.employer_end);
                    const hasEndYear = employer.employer_end !== null
                      && employer.employer_end !== undefined
                      && employer.employer_end !== '';
                    const endYear = hasEndYear && Number.isFinite(storedEndYear)
                      ? storedEndYear
                      : new Date().getFullYear();
                    const tenureYears = endYear - startYear;

                    return (
                      <article className="cv-employer" key={employer.employer_id}>
                        <div className="cv-employer-heading">
                          <div className="cv-employer-title">
                            {['General Motors IT Services Ireland (GMISI)', 'General Motors (IT Services, Ireland)'].includes(employer.employer_name) && (
                              <img className="cv-employer-logo" src={GM} alt="" />
                            )}
                            {employer.employer_name === 'Hewlett Packard' && (
                              <img className="cv-employer-logo" src={HP} alt="" />
                            )}
                            {employer.employer_name === 'Dell Inc.' && (
                              <img className="cv-employer-logo" src={DELL} alt="" />
                            )}
                            {employer.employer_name === 'Bryan S Ryan' && (
                              <img className="cv-employer-logo" src={BSR} alt="" />
                            )}
                            <h3>{employer.employer_name}</h3>
                          </div>
                          {employer.employer_name === 'General Motors IT Services Ireland (GMISI)' ? (
                            <span>13 years · 2013 – Present</span>
                          ) : (employer.employer_start || employer.employer_end) && (
                            <span>
                              {hasCalculatedTenure && Number.isFinite(startYear) && (
                                <>{tenureYears} years · </>
                              )}
                              {employer.employer_start} – {employer.employer_end || 'Present'}
                            </span>
                          )}
                        </div>
                        {employer.employer_desc && <p className="cv-employer-description">{employer.employer_desc}</p>}
                        <MyCVEmployerRoles
                          mycvdata1={mycvdata}
                          employer_id1={employer.employer_id}
                          employer_name={employer.employer_name}
                          checkForRecords={checkForRecords}
                          setCheckForRecords={setCheckForRecords}
                        />
                      </article>
                    );
                  })}
                </div>
              </section>
            </main>

            <aside className="cv-sidebar">
              <section className="cv-panel cv-education-panel" aria-labelledby="cv-education-title">
                <div className="cv-panel-heading">
                  <div>
                    <h2 id="cv-education-title">Education</h2>
                    <p>Qualifications and learning</p>
                  </div>
                </div>
                <div className="cv-education-list">
                  <article className="cv-education-item">
                    <img src={TUS} alt="Letterkenny Institute of Technology" />
                    <h3>MSc. Cloud Computing</h3>
                    <p>Letterkenny Institute of Technology · 2019</p>
                  </article>
                  <article className="cv-education-item">
                    <img src={DCU} alt="Dublin City University" />
                    <h3>BSc. Computer Science</h3>
                    <p>Dublin City University · 2013</p>
                  </article>
                </div>
              </section>

              <section className="cv-panel cv-testimonials-panel">
                <SectionHeading
                  icon={<IoTrophyOutline aria-hidden="true" />}
                  expanded={isExpandedTestimonials}
                  onClick={() => setExpandedTestimonials((expanded) => !expanded)}
                  id="cv-testimonials-content"
                >
                  Testimonials
                </SectionHeading>
                {isExpandedTestimonials && (
                  <div className="cv-testimonials" id="cv-testimonials-content">
                    <figure>
                      <img src={Testimonial_TB} alt="Professional testimonial" />
                      <figcaption>Tony Bolton, VP of Global Telecoms</figcaption>
                    </figure>
                    <figure>
                      <img src={Testimonial_2} alt="Professional testimonial" />
                      <figcaption>Tony Bolton, VP of Global Telecoms</figcaption>
                    </figure>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
