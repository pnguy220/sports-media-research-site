import React, { useEffect, useRef, useState } from 'react';
import SearchField from './SearchField.jsx';

function RangeField({ field }) {
  const [value, setValue] = useState(field.initial);
  return (
    <label className="quiz-range">
      <span>{field.prompt}</span>
      <output htmlFor={field.name}>{value} posts</output>
      <input id={field.name} name={field.name} type="range" min={0} max={field.max}
        value={value} onChange={(event) => setValue(Number(event.target.value))}
        aria-valuetext={`${value} posts`} />
      <span className="range-scale" aria-hidden="true"><span>0</span><span>{field.max}</span></span>
    </label>
  );
}

export default function RevealQuiz({ fields, feedback, onReveal, children }) {
  const [attempt, setAttempt] = useState(null);
  const resultRef = useRef(null);

  useEffect(() => {
    if (attempt !== null) resultRef.current?.focus();
  }, [attempt]);

  function reveal(answers) {
    setAttempt({ answers });
    onReveal();
  }

  if (attempt !== null) {
    const status = attempt.answers
      ? (feedback.isCorrect(attempt.answers) ? 'correct' : 'incorrect')
      : 'ungraded';
    return (
      <div className="quiz-reveal">
        <div className="quiz-result" data-status={status} tabIndex={-1} ref={resultRef}>
          {status !== 'ungraded' && (
            <span className="quiz-verdict">
              <span aria-hidden="true">{status === 'correct' ? '✓' : '✕'}</span>
              {status === 'correct' ? 'Correct' : 'Incorrect'}
            </span>
          )}
          {attempt.answers && <p className="your-guess">{feedback.guess(attempt.answers)}</p>}
          <p>{feedback.result}</p>
        </div>
        {children?.(attempt.answers)}
      </div>
    );
  }

  return (
    <form className="quiz" onSubmit={(event) => {
      event.preventDefault();
      reveal(Object.fromEntries(new FormData(event.currentTarget)));
    }}>
      {fields.map((field) => {
        if (field.type === 'range') return <RangeField key={field.name} field={field} />;
        if (field.type === 'search') return <SearchField key={field.name} field={field} />;
        if (field.type === 'select') {
          return (
            <label className="choice quiz-select" key={field.name}>
              <span>{field.prompt}</span>
              <select name={field.name} required defaultValue="">
                <option value="" disabled>Choose a code</option>
                {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
          );
        }
        return (
          <fieldset key={field.name}>
            <legend>{field.prompt}</legend>
            <div className="quiz-options">
              {field.options.map((option) => (
                <label className="quiz-option" key={option}>
                  <input required name={field.name} type="radio" value={option} />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="quiz-actions">
        <button className="reveal-button" type="submit">Submit answer</button>
        <button className="skip-button" type="button" onClick={() => reveal(null)}>Skip to results</button>
      </div>
    </form>
  );
}
