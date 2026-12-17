import React from 'react';

export const escapeSearchPhrase = (phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function highlightSearchPhrase(text, phrase) {
  if (!text || !phrase) return text;

  const pattern = new RegExp(escapeSearchPhrase(phrase), 'gi');
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    parts.push(text.slice(lastIndex, match.index));
    parts.push(<mark key={match.index}>{match[0]}</mark>);
    lastIndex = pattern.lastIndex;
  }

  parts.push(text.slice(lastIndex));
  return parts;
}
