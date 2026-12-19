import React, { useState } from "react";
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import { GiHummingbird } from "react-icons/gi";
import { FaCheck, FaPlus } from "react-icons/fa";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { toast } from 'react-toastify';

export default function WebSiteCreate({ categories, onCreated }) {
  const [isExpanded, setExpanded] = useState(false);
  const [website_name, setWebsite_name] = useState('');
  const [website_desc, setWebsite_desc] = useState('');
  const [website_url, setWebsite_url] = useState('');
  const [categorySelection, setCategorySelection] = useState('');
  const [newCategory, setNewCategory] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (categorySelection === 'new' && !newCategory.trim()) {
      toast.error('Enter a category name.');
      return;
    }

    const newRecord = {
      'websiteName': website_name,
      'websiteDesc': website_desc,
      'websiteUrl': website_url,
      'websiteCat': categorySelection === 'new' ? newCategory.trim() : categorySelection.slice('existing:'.length),
    };

    try {
      await OAuth2APIClient.post(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/websites/create`, newRecord);
      toast.success(`${website_name} has been added.`);
      setWebsite_name('');
      setWebsite_desc('');
      setWebsite_url('');
      setCategorySelection('');
      setNewCategory('');
      setExpanded(false);
      await onCreated?.();
    } catch (error) {
      console.error('Failed to add web resource:', error);
      toast.error('Failed to add web resource.');
    }
  };

  return (
    <section className="cyclopedia-create-card" aria-labelledby="web-resource-create-title">
      <button
        className="cyclopedia-create-toggle"
        type="button"
        aria-expanded={isExpanded}
        aria-controls="web-resource-create-form"
        onClick={() => setExpanded((expanded) => !expanded)}
      >
        <span className="cyclopedia-create-icon" aria-hidden="true"><GiHummingbird /></span>
        <span className="cyclopedia-create-copy">
          <strong id="web-resource-create-title">Add a web resource</strong>
          <span>Create a searchable tool, website, or book entry</span>
        </span>
        <span className="cyclopedia-create-action cyclopedia-create-button">
          {isExpanded ? <PiArrowCounterClockwiseBold aria-hidden="true" /> : <FaPlus aria-hidden="true" />}
          {isExpanded ? "Close" : "New resource"}
        </span>
      </button>

      {isExpanded && (
        <form id="web-resource-create-form" className="cyclopedia-create-form web-resource-create-form" onSubmit={handleSubmit}>
          <label className="cyclopedia-form-field">
            <span>Resource name <span aria-hidden="true">*</span></span>
            <input className="cyclopedia-form-input" placeholder="What is it?" type="text" value={website_name} onChange={(event) => setWebsite_name(event.target.value)} required />
          </label>
          <label className="cyclopedia-form-field web-resource-category">
            <span>Category</span>
            <select className="cyclopedia-form-input" value={categorySelection} onChange={(event) => setCategorySelection(event.target.value)}>
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category} value={`existing:${category}`}>{category}</option>
              ))}
              <option value="new">Add a new category...</option>
            </select>
          </label>
          {/* <label className="cyclopedia-form-field cyclopedia-form-field-wide">
            <span>Description <span aria-hidden="true">*</span></span>
            <textarea className="cyclopedia-form-input cyclopedia-form-textarea" placeholder="Add a clear, concise description" rows={3} value={website_desc} onChange={(event) => setWebsite_desc(event.target.value)} required />
          </label> */}
          <label className="cyclopedia-form-field">
            <span>Resource URL <span aria-hidden="true">*</span></span>
            <input className="cyclopedia-form-input" placeholder="https://" type="url" value={website_url} onChange={(event) => setWebsite_url(event.target.value)} required />
          </label>
          {categorySelection === 'new' && (
            <label className="cyclopedia-form-field cyclopedia-form-field-wide">
              <span>New category <span aria-hidden="true">*</span></span>
              <input className="cyclopedia-form-input" type="text" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} pattern=".*\S.*" title="Enter a category name" required />
            </label>
          )}
          <div className="cyclopedia-create-form-actions cyclopedia-form-field-wide">
            <button className="cyclopedia-button cyclopedia-button-secondary cyclopedia-create-button" type="submit">
              <FaCheck aria-hidden="true" /> Add resource
            </button>
            <button className="cyclopedia-button cyclopedia-button-secondary cyclopedia-create-button" type="button" onClick={() => setExpanded(false)}>
              <PiArrowCounterClockwiseBold aria-hidden="true" /> Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
