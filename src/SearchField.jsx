import React, { useEffect, useId, useRef, useState } from 'react';
import { searchKey } from './search.js';

function Portrait({ name, src }) {
  return (
    <span className="quiz-portrait" aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" />
        : name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')}
    </span>
  );
}

export default function SearchField({ field }) {
  const id = useId();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);
  const activeRef = useRef(null);
  const query = searchKey(value);
  const matches = field.options.filter((name) => searchKey(name).includes(query));
  const selected = matches.find((name) => searchKey(name) === query);
  const optionId = (index) => `${id}-option-${index}`;

  useEffect(() => {
    if (open && active >= 0) activeRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(name) {
    setValue(name);
    inputRef.current.setCustomValidity('');
    close();
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (!matches.length) return;
      if (event.key === 'ArrowDown') {
        setActive(Math.min(active + 1, matches.length - 1));
      } else {
        setActive(active < 0 ? matches.length - 1 : Math.max(0, active - 1));
      }
    } else if (event.key === 'Enter' && open && (matches[active] || matches.length === 1)) {
      event.preventDefault();
      choose(matches[active] ?? matches[0]);
    }
  }

  return (
    <div className="quiz-search">
      <label htmlFor={id}>{field.prompt}</label>
      <input id={id} ref={inputRef} type="text" role="combobox" autoComplete="off"
        aria-autocomplete="list" aria-controls={`${id}-choices`} aria-expanded={open}
        aria-activedescendant={open && matches[active] ? optionId(active) : undefined}
        placeholder="Search for an athlete" required value={value}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          const typed = event.target.value;
          const exactMatch = field.options.some((name) => searchKey(name) === searchKey(typed));
          event.target.setCustomValidity(typed && !exactMatch ? 'Choose an athlete from the list.' : '');
          setValue(typed);
          setActive(-1);
          setOpen(true);
        }}
      />
      <input type="hidden" name={field.name} value={selected ?? ''} />
      <ul id={`${id}-choices`} className="quiz-search-results" role="listbox" aria-label="Athletes" hidden={!open || !matches.length}>
        {open && matches.map((name, index) => (
          <li key={name} id={optionId(index)} role="option" ref={index === active ? activeRef : null}
            className={index === active ? 'active-option' : undefined} aria-selected={name === selected}
            onMouseDown={(event) => event.preventDefault()} onClick={() => choose(name)}>
            <Portrait name={name} src={field.photos?.[name]} />
            {name}
          </li>
        ))}
      </ul>
      {open && !matches.length && <p className="quiz-no-results" role="status">No athletes match that search.</p>}
    </div>
  );
}
