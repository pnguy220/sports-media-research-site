import React, { useState } from 'react';
import posts from './posts.json';
import { searchKey } from './search.js';

const pageSize = 12;
const formatLabels = { single_image: 'Single image', single_video: 'Single video', carousel: 'Carousel', other: 'Other' };
const columns = [
  ['sport', 'Sport'],
  ['names', 'Names listed'],
  ['visual', 'Visual gender'],
  ['promotional', 'Promotional gender'],
  ['content', 'Content focus'],
  ['format', 'Post format'],
];

function display(post, field) {
  if (field === 'format') return formatLabels[post.format] ?? post.format;
  if (field === 'names' && ['', 'None'].includes(post.names)) return 'None listed';
  return post[field] || 'Unavailable';
}

const filters = columns.filter(([field]) => field !== 'names').map(([field, label]) => ({
  field,
  label,
  choices: [...new Set(posts.map((post) => display(post, field)))].sort(),
}));
const indexedPosts = posts.map((post) => ({
  ...post,
  searchText: searchKey([post.id, ...columns.map(([field]) => display(post, field))].join(' ')),
}));

export default function PostExplorer() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState({});
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const searchTerms = searchKey(query).split(/\s+/).filter(Boolean);
  const results = indexedPosts.filter((post) =>
    searchTerms.every((term) => post.searchText.includes(term))
    && Object.entries(selected).every(([field, value]) => !value || display(post, field) === value)
  );
  if (sort) {
    results.sort((a, b) => sort.direction * display(a, sort.field).localeCompare(
      display(b, sort.field), 'en', { sensitivity: 'base' }
    ));
  }
  const start = page * pageSize;
  const visible = results.slice(start, start + pageSize);
  const pageCount = Math.ceil(results.length / pageSize);

  function clearFilters() {
    setQuery('');
    setSelected({});
    setPage(0);
  }

  return (
    <div className="explorer">
      <div className="explorer-controls">
        <label className="explorer-search">
          <span>Search names, categories, or post IDs</span>
          <input type="search" value={query} onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }} />
        </label>
        <div className="explorer-filters">
          {filters.map(({ field, label, choices }) => (
            <label className="choice" key={field}>
              <span>{label}</span>
              <select value={selected[field] ?? ''} onChange={(event) => {
                setSelected({ ...selected, [field]: event.target.value });
                setPage(0);
              }}>
                <option value="">All</option>
                {choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="explorer-status">
          <p role="status">
            {results.length === 0 ? 'No posts match these filters.'
              : `Showing ${start + 1}–${start + visible.length} of ${results.length} matching posts · ${posts.length} total`}
          </p>
          <button type="button" className="skip-button" onClick={clearFilters}>Clear filters</button>
        </div>
      </div>
      {visible.length > 0 && (
        <>
          <p className="explorer-scroll-note">Scroll to view all columns.</p>
          <div className="explorer-table-wrap" role="region" aria-label="Post results" tabIndex={0}>
            <table className="explorer-table">
              <thead>
                <tr>
                  {columns.map(([field, label]) => (
                    <th key={field} scope="col" aria-sort={sort?.field === field
                      ? (sort.direction === 1 ? 'ascending' : 'descending')
                      : undefined}>
                      <button type="button" onClick={() => {
                        setSort({ field, direction: sort?.field === field ? -sort.direction : 1 });
                        setPage(0);
                      }}>
                        {label}
                        {sort?.field === field && <span aria-hidden="true">{sort.direction === 1 ? ' ↑' : ' ↓'}</span>}
                      </button>
                    </th>
                  ))}
                  <th scope="col">Original post</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((post) => (
                  <tr key={post.id}>
                    {columns.map(([field]) => (
                      <td key={field}>
                        {field === 'sport' ? (
                          <span className="explorer-sport" data-sport={post.sport.toLowerCase()}>
                            <i className="sport-dot" aria-hidden="true" />{display(post, field)}
                          </span>
                        ) : display(post, field)}
                      </td>
                    ))}
                    <td><a href={post.url} target="_blank" rel="noopener noreferrer"
                      aria-label={`Open Instagram post ${post.id} in a new tab`}>View post</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && (
            <div className="explorer-pagination" aria-label="Post result pages">
              <button type="button" className="skip-button" disabled={page === 0}
                onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page + 1} of {pageCount}</span>
              <button type="button" className="skip-button" disabled={page + 1 === pageCount}
                onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
