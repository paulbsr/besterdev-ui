import React from 'react';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import MyCVEditableText from './MyCVEditableText';

export default function MyCVSummaryRecord({ summary, onSaved }) {
    const canEditRecords = useRecordEditPermission();
    const paragraphs = (summary.career_summary || '').split(/\r?\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

    return (
        <MyCVEditableText value={summary.career_summary} label="Professional summary" canEdit={canEditRecords}
            path={`/api/v1/iam/cv/summary/${summary.id}`} field="career_summary" onSaved={onSaved}>
            {(editButton) => paragraphs.length ? paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}{index === paragraphs.length - 1 && editButton}</p>
            )) : editButton && <p>{editButton}</p>}
        </MyCVEditableText>
    );
}
