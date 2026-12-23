import { useState, useEffect, useId, useRef } from 'react';
import { Tooltip as ReactTooltip } from 'react-tooltip';
import { AiOutlineEdit } from 'react-icons/ai';
import { GiCheckMark } from 'react-icons/gi';
import { PiArrowCounterClockwiseBold } from 'react-icons/pi';
import { IoFootstepsOutline } from 'react-icons/io5';
import { toast } from 'react-toastify';
import HowtoStepRecordAccordion from './HowtoStepRecordAccordion';
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';

export default function HowtoStep({
  howto_id,
  step_id,
  step_number,
  step_name,
  step_url,
  step_obj,
  step_image,
  howtodata,
  canAddEdit,
  checkForRecords,
  setCheckForRecords,
}) {
  const [isExpanded, setExpanded] = useState(false);
  const editTooltipId = useId();
  const canEditRecords = useRecordEditPermission();
  const [editingState, setEditing] = useState(false);
  const editing = canEditRecords && editingState;
  const showEditAction = canEditRecords && isExpanded && step_name !== 'DONE';
  const [imageOpen, setImageOpen] = useState(false);

  useEffect(() => {
    if (!imageOpen) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setImageOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imageOpen]);
  const [stepnumber, setStepNumber] = useState(step_number);
  const [stepname, setName] = useState(step_name);
  const [stepurl, setStepURL] = useState(step_url);
  const [stepobjective, setStepObjective] = useState(step_obj);
  const stepObjectiveTextareaRef = useRef(null);

  useEffect(() => {
    const textarea = stepObjectiveTextareaRef.current;
    if (!editing || !textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [editing, stepobjective]);

  const handleEdit = () => {
    setStepNumber(step_number);
    setName(step_name);
    setStepURL(step_url);
    setStepObjective(step_obj);
    setEditing(true);
  };

  const onEditCancel = () => {
    setEditing(false);
    setStepNumber(step_number);
    setName(step_name);
    setStepURL(step_url);
    setStepObjective(step_obj);
  };

  const onEditSave = async () => {
    try {
      await OAuth2APIClient.put(
        `https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/howtostep/update/${step_id}`,
        {
          step_number: stepnumber,
          step_name: stepname,
          step_url: stepurl,
          step_obj: stepobjective,
        }
      );
      setCheckForRecords((value) => !value);
      toast.success(`${stepname} updated.`);
      setEditing(false);
    } catch (requestError) {
      console.error('Failed to update Howto step:', requestError);
      toast.error('Unable to update this step.');
    }
  };

  return (
    <article className={`howto-step-card${isExpanded ? ' is-expanded' : ''}`}>
      <header className="howto-step-header">
        <button
          className="howto-step-toggle"
          type="button"
          aria-expanded={isExpanded}
          aria-controls={`howto-step-content-${step_id}`}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="howto-step-number">
            Step-{editing ? stepnumber || step_number : step_number}
          </span>
          <IoFootstepsOutline className="howto-step-mark" aria-hidden="true" />
          <span className="howto-step-title">
            {editing ? stepname || 'Untitled step' : step_name}
          </span>
          {(editing || showEditAction) && (
            <span className={`howto-step-actions-space${editing ? ' is-editing' : ''}`} aria-hidden="true" />
          )}
          <span className="howto-step-indicator" aria-hidden="true">{isExpanded ? '−' : '+'}</span>
        </button>
        <div className="howto-step-actions">
          {(editing || showEditAction) && <ReactTooltip id={editTooltipId} place="top" />}
          {editing ? (
            <>
              <button className="howto-icon-button" type="button" aria-label="Save step changes" data-tooltip-id={editTooltipId} data-tooltip-content="Save changes" onClick={onEditSave}>
                <GiCheckMark aria-hidden="true" />
              </button>
              <button className="howto-icon-button" type="button" aria-label="Cancel step editing" data-tooltip-id={editTooltipId} data-tooltip-content="Cancel editing" onClick={onEditCancel}>
                <PiArrowCounterClockwiseBold aria-hidden="true" />
              </button>
            </>
          ) : showEditAction ? (
            <button className="howto-icon-button" type="button" aria-label={`Edit step ${step_number}`} data-tooltip-id={editTooltipId} data-tooltip-content={`Edit Step-${step_number}`} onClick={handleEdit}>
              <AiOutlineEdit aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {isExpanded && (
        <div className="howto-step-content" id={`howto-step-content-${step_id}`}>
          {editing ? (
            <div className="howto-step-edit-fields">
              <label className="howto-edit-field howto-step-edit-number-field">
                <span>Step#</span>
                <input value={stepnumber ?? ''} onChange={(event) => setStepNumber(event.target.value)} required />
              </label>
              <label className="howto-edit-field">
                <span>Step name</span>
                <input value={stepname ?? ''} onChange={(event) => setName(event.target.value)} required />
              </label>
              <label className="howto-edit-field">
                <span>Supporting URL</span>
                <input value={stepurl ?? ''} onChange={(event) => setStepURL(event.target.value)} required />
              </label>
              <label className="howto-edit-field howto-edit-field-wide">
                <span>Step objective</span>
                <textarea
                  ref={stepObjectiveTextareaRef}
                  className="howto-step-objective-input"
                  rows={3}
                  value={stepobjective ?? ''}
                  onChange={(event) => setStepObjective(event.target.value)}
                  required
                />
              </label>
            </div>
          ) : (
            <div className="howto-step-details">
              {step_url && (
                <a className="howto-step-url" href={step_url} target="_blank" rel="noreferrer">
                  {step_url}
                </a>
              )}
              {step_obj && <p className="howto-step-objective">{step_obj}</p>}
              {step_image && (
                <img
                  className="howto-step-image howto-step-image-zoomable"
                  src={`data:image/jpeg;base64,${step_image}`}
                  alt={`Illustration for step ${step_number}: ${step_name}`}
                  title="Click to view full size"
                  onClick={() => setImageOpen(true)}
                />
              )}
            </div>
          )}
          {imageOpen && step_image && (
            <div
              className="howto-image-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={`Full size image for step ${step_number}`}
              onClick={() => setImageOpen(false)}
            >
              <img
                src={`data:image/jpeg;base64,${step_image}`}
                alt={`Full size illustration for step ${step_number}: ${step_name}`}
              />
            </div>
          )}
          <HowtoStepRecordAccordion
            step_idd={step_id}
            howto_id={howto_id}
            howtodata={howtodata}
            canAddEdit={canAddEdit}
            step_number={step_number}
            step_name={step_name}
            checkForRecords={checkForRecords}
            setCheckForRecords={setCheckForRecords}
          />
        </div>
      )}
    </article>
  );
}
