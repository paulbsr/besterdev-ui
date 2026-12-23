import React, { useRef, useState } from 'react';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { askAI } from '../openai/AskAI';
import { IoFootstepsSharp } from "react-icons/io5";
import { GiGiftOfKnowledge } from "react-icons/gi";
import { BsPatchQuestion } from "react-icons/bs";
import { useNavigate } from 'react-router-dom';
import { SiWritedotas } from "react-icons/si";
import { TbWorldWww } from "react-icons/tb";
import { GiFiles } from "react-icons/gi";
import { MdTask } from 'react-icons/md';
import { FiSearch, FiX } from 'react-icons/fi';
import { toast } from 'react-toastify';
import '../Fonts.css';
import './DBSearchComponentBanner.css';


const DBSearchComponentBanner = ({ includeAI = false, actions, showButtonIcons = false }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [aiResponse, setAiResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);
  const [editing, setEditing] = useState(false);
  const [cyclopedianame, setCyclopedianame] = useState('');
  const [cyclopediadesc, setCyclopediadesc] = useState('');
  const [cyclopediaidedit, setCyclopediaidedit] = useState('');
  const [checkForRecords, setCheckForRecords] = useState(true);
  const [noRecordsFound, setNorecordsFound] = useState(false);

  const navigate = useNavigate();

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;

    const currentRequest = ++requestId.current;
    setSearchResults([]);
    setNorecordsFound(false);
    setAiResponse('');
    setLoading(true);
    const isCurrent = () => currentRequest === requestId.current;

    const runDbSearch = async () => {
      try {
        const response = await OAuth2APIClient.get(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/search?keyword=${encodeURIComponent(searchQuery)}`,
          {
            caller: 'DBSearchComponentBanner'
          }
        );
        if (isCurrent()) {
          setSearchResults(response.data);
          setNorecordsFound(response.data.length === 0);
        }
      } catch (error) {
        if (isCurrent()) {
          console.error('Error searching:', error);
          toast.error('Search failed');
        }
      }
    };

    const runAiSearch = async () => {
      try {
        const answer = await askAI(searchQuery);
        if (isCurrent()) setAiResponse(answer);
      } catch (error) {
        if (isCurrent()) {
          console.error('Error searching:', error);
          setAiResponse('Error: ' + error.message);
        }
      }
    };

    try {
      // With AI enabled, query both sources concurrently into separate outputs.
      await Promise.all(includeAI ? [runDbSearch(), runAiSearch()] : [runDbSearch()]);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  };

  const handleEdit = (crap, cyclopediaID, cyclopediaNAME, cyclopediaDESC) => {
    setCyclopediaidedit(cyclopediaID);
    setEditing(crap);
    setCyclopedianame(cyclopediaNAME);
    setCyclopediadesc(cyclopediaDESC);
  }

  const onEditCancel = () => {
    setEditing(false);
    setNorecordsFound(false);
  }

  const onEditSave = async () => {
    const CyclopediaRecordPUT = {
      'cyclopedia_name': cyclopedianame,
      'cyclopedia_desc': cyclopediadesc,
    }

    try {
      await OAuth2APIClient.put(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/cyclopedia/update/${cyclopediaidedit}`, CyclopediaRecordPUT);
      toast.success(`Cyclopedia Record amended.`);
      setCheckForRecords(!checkForRecords);
      onEditCancel();
    } catch (error) {
      console.error('Error updating:', error);
      toast.error('Failed to amend Cyclopedia Record.');
    }
  }

  const handleCancel = () => {
    requestId.current += 1;
    setSearchQuery('');
    setSearchResults([]);
    setNorecordsFound(false);
    setAiResponse('');
    setLoading(false);
  };

  const handleSaveAiResponse = async () => {
    if (!searchQuery.trim() || !aiResponse.trim()) {
      toast.error('Search query and response are required');
      return;
    }

    try {
      await OAuth2APIClient.post(
        'https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/cyclopedia/create',
        {
          cyclopediaName: searchQuery,
          cyclopediaDesc: aiResponse,
          cyclopediaUrl: '',
        }
      );
      toast.success('ChatGPT response saved to Cyclopedia');
      setSearchQuery('');
      setAiResponse('');
      setCheckForRecords(!checkForRecords);
    } catch (error) {
      console.error('Error saving AI response:', error);
      toast.error('Failed to save response');
    }
  };

  const highlightKeyword = (text, keyword) => {
    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escapedKeyword})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === keyword.toLowerCase() ? <mark key={index}>{part}</mark> : part
    );
  };

  return (
    <form className="home-db-search-form" onSubmit={handleSearch}>
      <input
        className="home-db-search-input"
        style={{
          fontFamily: 'Segoe UI',
          height: '28.5px',
          border: '1.25px solid #336791',
          borderRadius: '6px',
          paddingLeft: '4px',
          width: '700px',
          marginLeft: '10px',
          marginTop: "10px",
          marginBottom: "10px",
          boxShadow: '10px 10px 10px rgba(0,0,0,0.2)',
        }}
        placeholder={includeAI ? 'Search BesterDev and ChatGPT' : 'Search BesterDev'}
        aria-label="Search query"
        type="text"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        required
      />

      <button
        className="home-db-search-submit"
        type="submit"
        disabled={loading}
        style={{
          marginLeft: '20px',
          height: '30.5px',
          border: '1px solid #336791',
          borderRadius: '6px',
          backgroundColor: '#ffffff',
          color: '#336791',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
        }}>
        {showButtonIcons && <FiSearch aria-hidden="true" />}
        {loading ? 'Searching...' : 'Search'}
      </button>

      <button
        className="home-db-search-clear"
        type="button"
        onClick={handleCancel}
        style={{
          marginLeft: '20px',
          height: '30.5px',
          border: '1px solid #336791',
          borderRadius: '6px',
          backgroundColor: '#ffffff',
          color: '#336791',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
        }}>
        {showButtonIcons && <FiX aria-hidden="true" />}
        Clear
      </button>

      {actions}

      {includeAI && loading && !aiResponse && <div className="home-ask-ai-response combined-search-response">ChatGPT: searching...</div>}
      {aiResponse && (
        <div className="home-ask-ai-response combined-search-response">
          <b>ChatGPT</b>
          <div>{aiResponse}</div>
                    <button
            type="button"
            onClick={handleSaveAiResponse}
            style={{
              marginTop: '10px',
              height: '27.5px',
              border: '1px solid #336791',
              borderRadius: '6px',
              backgroundColor: '#336791',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '4px 12px',
              fontSize: '14px',
            }}
          >
            Save to Cyclopedia
          </button>
        </div>
      )}

      {searchResults.length > 0 ? (
        <div className="home-db-search-results">
          {searchResults.map((result) => {
            if (result.cyclopediaName) {
              return (
                <div className="dbsearchhoverbanner" key={result.id}>
                  {editing === result.id ? (
                    <>
                      <input
                        required
                        defaultValue={result.cyclopediaName}
                        onChange={(e) => setCyclopedianame(e.target.value)}
                        style={{ fontFamily: 'Segoe UI', fontSize: 'Large', height: '21.5px', border: '1.25px solid #D5441C', borderRadius: '6px', width: '350px', padding: 0, paddingLeft: '9px' }}
                      />
                      <textarea
                        required
                        defaultValue={result.cyclopediaDesc}
                        onChange={(e) => setCyclopediadesc(e.target.value)}
                        style={{ fontFamily: 'Segoe UI', fontSize: 'Large', height: '21.5px', border: '1.25px solid #D5441C', borderRadius: '6px', padding: 0, paddingLeft: '10px', width: '1000px' }}
                      />
                    </>
                  ) : (
                    <div className="Font-Segoe-Small-Howto">
                      <a onClick={() => navigate(`/cyclopediaedit/${result.cyclopediaId}`)}>&nbsp;&nbsp;&nbsp;
                        <GiGiftOfKnowledge className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />&nbsp;
                        <b>{highlightKeyword(result.cyclopediaName, searchQuery)}: </b>
                        {highlightKeyword(result.cyclopediaDesc, searchQuery)}
                        &nbsp;&nbsp;&nbsp;
                      </a>
                    </div>
                  )}
                </div>
              );
            } else if (result.websiteName) {
              return (
                <div className="dbsearchhoverbanner" key={`website-${result.websiteId}`}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <TbWorldWww className="dbsearch-result-icon" style={{ fontSize: '23px', cursor: 'pointer' }} />&nbsp;
                    <a href={result.websiteUrl} target="_blank" rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={result.websiteDesc}>
                      <b>{highlightKeyword(result.websiteName, searchQuery)}</b>
                    </a>
                    -&nbsp;{result.websiteDesc}
                  </div>
                </div>
              );
            } else if (result.news_title) {
              return (
                <div className="dbsearchhoverbanner" key={result.id}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <SiWritedotas className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />&nbsp;
                    <a href={result.news_url} target="_blank" rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={result.news_source}>
                      {highlightKeyword(result.news_title, searchQuery)}
                    </a>
                    -&nbsp;{result.website_desc}
                  </div>
                </div>
              );
            } else if (result.taskname) {
              return (
                <div className="dbsearchhoverbanner" key={result.id}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <MdTask className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />&nbsp;
                    <a href={`/taskedit/${result.id}`} rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={`TaskID#${result.id}`}>
                      <b>{highlightKeyword(result.taskname, searchQuery)}</b>
                    </a>
                  </div>
                </div>
              );
            } else if (result.childrecord) {
              return (
                <div className="dbsearchhoverbanner" key={result.id}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <MdTask className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    <a href={`/taskedit/${result.parentid}`} rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={`TaskID#${result.parentid}`}>
                        <GiFiles className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />&nbsp;
                      {highlightKeyword(result.childrecord, searchQuery)}
                    </a>
                  </div>
                </div>
              );
            } else if (result.howto_name) {
              return (
                <div className="dbsearchhoverbanner" key={result.id}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <BsPatchQuestion className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />&nbsp;
                    <a href={`/howtoedit/${result.howto_id}`} rel="noopener noreferrer" data-tooltip-id="insert" data-tooltip-content={result.howto_summary}>
                      <b>{highlightKeyword(result.howto_name, searchQuery)}</b>
                    </a>
                  </div>
                </div>
              );
            } else if (result.step_name) {
              return (
                <div className="dbsearchhoverbanner" key={`step-${result.step_id}`}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <BsPatchQuestion className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    <IoFootstepsSharp className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    {Number.isInteger(result.step_number) && (
                      <span className="dbsearch-step-number">Step-{result.step_number}</span>
                    )}&nbsp;
                    {Number.isInteger(result.howto_id) && result.howto_id > 0 ? (
                      <a href={`/howtoedit/${result.howto_id}`}><b>{highlightKeyword(result.step_name, searchQuery)}</b></a>
                    ) : (
                      <><b>{highlightKeyword(result.step_name, searchQuery)}</b> (Howto link unavailable)</>
                    )} which has a Step Objective to: <i>" {result.step_obj} " </i>
                  </div>
                </div>
              );
            } else if (result.steprecord_id) {
              return (
                <div className="dbsearchhoverbanner" key={`steprecord-${result.steprecord_id}`}>
                  <div className="Font-Segoe-Small-Howto">&nbsp;&nbsp;&nbsp;
                    <BsPatchQuestion className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    <IoFootstepsSharp className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    <GiFiles className="dbsearch-result-icon" style={{ fontSize: '21px', cursor: 'pointer' }} />
                    {Number.isInteger(result.step_number) && Number.isInteger(result.steprecord_number) && (
                      <span className="dbsearch-step-number">Step Record-{result.step_number}.{result.steprecord_number}</span>
                    )}&nbsp;
                    {Number.isInteger(result.howto_id) && result.howto_id > 0 ? (
                      <a href={`/howtoedit/${result.howto_id}`}>
                        {highlightKeyword(result.steprecord, searchQuery)}
                      </a>
                    ) : (
                      <>{highlightKeyword(result.steprecord, searchQuery)} (Howto link unavailable)</>
                    )}
                  </div>
                </div>
              );
            }
            return null; // Ignore other types of results
          })}
        </div>
      )
        :
        noRecordsFound ? (<div className="home-db-search-empty">No record exists for search phase: "{searchQuery}"</div>)
          :
          null
      }
    </form>
  );
};

export default DBSearchComponentBanner;
