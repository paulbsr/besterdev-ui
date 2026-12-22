import React, { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Tooltip } from '@mui/material';
import TextareaAutosize from '@mui/material/TextareaAutosize';
import { toast } from 'react-toastify';
import { GiCheckMark } from 'react-icons/gi';
import { PiArrowCounterClockwiseBold } from 'react-icons/pi';
import { BsPencil } from 'react-icons/bs';
import { requestIamApi } from '../iam/IamApiClient';

export default function MyCVEditableText({ value, label, path, field, canEdit, onSaved, children }) {
    const { getAccessTokenSilently } = useAuth0();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');
    const [saving, setSaving] = useState(false);
    const name = label.toLowerCase();

    const save = async () => {
        if (!canEdit || saving) return;
        setSaving(true);
        try {
            await requestIamApi(getAccessTokenSilently, path, {
                method: 'PUT',
                body: JSON.stringify({ [field]: draft }),
            });
            onSaved();
            setEditing(false);
            toast.success(`${label} updated.`);
        } catch (error) {
            console.error(`Failed to update ${name}:`, error);
            toast.error(`Unable to update the ${name}.`);
        } finally {
            setSaving(false);
        }
    };

    const editButton = canEdit && (
        <Tooltip title={`Edit ${name}`} placement="top" describeChild>
            <button type="button" className="cv-edit-button" aria-label={`Edit ${name}`}
                onClick={() => { setDraft(value || ''); setEditing(true); }}>
                <BsPencil aria-hidden="true" />
            </button>
        </Tooltip>
    );

    return (
        <div className="cv-editable-text">
            {canEdit && editing ? (
                <div className="cv-editable-text-editor">
                    <TextareaAutosize aria-label={label} value={draft}
                        onChange={(event) => setDraft(event.target.value)} disabled={saving} />
                    <div className="cv-editable-text-actions">
                        <button type="button" onClick={save} disabled={saving}><GiCheckMark aria-hidden="true" /> Save</button>
                        <button type="button" onClick={() => setEditing(false)} disabled={saving}><PiArrowCounterClockwiseBold aria-hidden="true" /> Cancel</button>
                    </div>
                </div>
            ) : children(editButton)}
        </div>
    );
}
