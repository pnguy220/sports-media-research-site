import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import RevealQuiz from './RevealQuiz.jsx';
import PostExplorer from './PostExplorer.jsx';
import posts from './posts.json';
import study from './study.json';
import media from './quiz-media.json';
import './styles.css';

const sports = [
  { key: 'basketball', name: 'Basketball' },
  { key: 'soccer', name: 'Soccer' },
];
const links = [
  ['gender', 'Findings'],
  ['athletes', 'Athlete quizzes'],
  ['explorer', 'Data explorer'],
];
const genderCategories = ['Female', 'Male', 'Mixed', 'None', 'Unknown'];
const contentCategories = ['Signature Product', 'Athletic Performance', 'General Product', 'Athlete Lifestyle', 'Brand Campaign', 'Other'];
function share(count, total) {
  return `${(100 * count / total).toFixed(1)}%`;
}

const { basketball, soccer } = study;
const basketballVisual = share(basketball.visual.Female, basketball.total);
const soccerVisual = share(soccer.visual.Female, soccer.total);
const soccerPromotional = soccer.promotional.Female;
const sampleSize = basketball.total + soccer.total;
const likesCount = new Intl.NumberFormat('en-US');
const athleteQuestions = sports.map(({ key, name }) => {
  const { total, athlete_quiz } = study[key];
  const [[leader, count]] = athlete_quiz.leaders;
  return {
    id: key === 'basketball' ? 'athletes' : 'soccer-athletes',
    label: `Nike ${name} athlete tally`,
    prompt: `Which athlete was named in the most posts in the Nike ${name} sample?`,
    result: `${leader} was named in ${count} of ${total} ${name} posts.`,
    leaders: athlete_quiz.leaders,
    options: athlete_quiz.choices,
  };
});
const likedPosts = sports.map(({ key, name }) => ({
  sport: name, ...study[key].athlete_quiz.most_liked,
}));
const [overallWinner] = [...likedPosts].sort((a, b) => b.likes - a.likes);
const overallQuestion = {
  id: 'overall-likes',
  label: 'Most liked overall',
  prompt: `Across all ${sampleSize} posts, which athlete was named in the most-liked post?`,
  options: [...new Set([...basketball.athlete_quiz.choices, ...soccer.athlete_quiz.choices])]
    .sort((a, b) => a.localeCompare(b, 'en')),
  result: `Nike ${overallWinner.sport}’s post naming ${overallWinner.name} recorded ${likesCount.format(overallWinner.likes)} likes.`,
};
const questions = [
  ...(media.openingPost?.src
    ? [{ id: 'examples', label: 'Same post, two lenses', result: media.openingPost.explanation }]
    : []),
  { id: 'gender', label: 'Visual representation', result: `Female visual representation was ${basketballVisual} for Basketball and ${soccerVisual} for Soccer.` },
  { id: 'promotional', label: 'Promotional representation', result: `${soccerPromotional} of ${soccer.total} Soccer posts were coded Female for promotional representation.` },
  ...athleteQuestions,
  overallQuestion,
];

function SiteHeader() {
  const headerRef = useRef(null);
  const [active, setActive] = useState('');

  useEffect(() => {
    let frame;
    const update = () => {
      const headerEdge = headerRef.current.getBoundingClientRect().bottom;
      const current = links.findLast(([id]) => {
        const section = document.getElementById(id);
        const anchorOffset = parseFloat(window.getComputedStyle(section).scrollMarginTop);
        return section.getBoundingClientRect().top <= Math.max(headerEdge, anchorOffset) + 12;
      });
      setActive(current?.[0] ?? '');
    };
    const queue = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  return (
    <header ref={headerRef} className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#overview">KINE 3324</a>
        <nav aria-label="Sections">
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{label}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Choice({ label, value, onChange, options }) {
  return (
    <label className="choice">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

function Comparison({ title, id, categories, groups, account, initialUnit = 'count' }) {
  const [unit, setUnit] = useState(initialUnit);
  const selected = sports.filter((sport) => account === 'both' || sport.key === account);
  const rows = categories.map((name) => {
    const row = { name };
    selected.forEach(({ key }) => {
      const count = study[key][groups][name] ?? 0;
      row[key] = unit === 'count' ? count : 100 * count / study[key].total;
    });
    return row;
  });
  const format = (value) => unit === 'count' ? String(value) : `${value.toFixed(1)}%`;
  return (
    <div className="chart-panel">
      <div className="chart-top">
        <ul className="legend" aria-label="Account totals">
          {selected.map(({ key, name }) => (
            <li key={key} data-sport={key}><span className="sport-dot" />{name}<span className="legend-count">{study[key].total} posts</span></li>
          ))}
        </ul>
        <Choice label="Display" value={unit} onChange={setUnit} options={[['count', 'Post count'], ['percent', '% of account posts']]} />
      </div>
      <div aria-hidden="true" className="chart" style={{ height: rows.length * 58 + 35 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} layout="vertical" data={rows} margin={{ right: 55, bottom: 4 }} barCategoryGap="22%">
            <CartesianGrid horizontal={false} stroke="var(--rule)" />
            <XAxis type="number" allowDecimals={false} domain={unit === 'percent' ? [0, 100] : [0, 'auto']}
              tickFormatter={(value) => unit === 'percent' ? `${value}%` : String(value)} tick={{ fill: '#55554f', fontSize: 11 }} tickLine={false} />
            <YAxis type="category" dataKey="name" width={groups === 'content' ? 120 : 65}
              tick={{ fill: '#141414', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(value) => format(value)} cursor={{ fill: '#f5f4ef' }}
              contentStyle={{ background: '#141414', border: 0, borderRadius: 8, color: '#f5f4ef' }}
              itemStyle={{ color: '#f5f4ef' }} labelStyle={{ color: '#d0f542', fontWeight: 700 }} />
            {selected.map(({ key, name }) => (
              <Bar key={key} dataKey={key} name={name} fill={`var(--${key})`} radius={[0, 3, 3, 0]} maxBarSize={17} isAnimationActive={false}>
                <LabelList dataKey={key} position="right" offset={5} formatter={format}
                  className="chart-value" fill="#141414" fontSize={11} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>View data table</summary>
        <table aria-labelledby={id}>
          <caption>{title} · {unit === 'count' ? 'Post count' : 'Percent of account posts'}</caption>
          <thead><tr><th scope="col">Category</th>{selected.map(({ key, name }) => <th scope="col" key={key}>{name}</th>)}</tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.name}><th scope="row">{row.name}</th>{selected.map(({ key }) => <td key={key}>{format(row[key])}</td>)}</tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  );
}

function FeedCard({ id, title, label, children }) {
  const quizIndex = questions.findIndex((question) => question.id === id);
  const dark = id === 'promotional' || id === 'recap';
  return (
    <article id={id} className={dark ? 'feed-card dark-section' : 'feed-card'} tabIndex={-1} aria-labelledby={`${id}-title`}>
      <header className="feed-card-head">
        <div className="section-kickers">
          <p className="eyebrow">{label}</p>
          {quizIndex >= 0 && <span className="quiz-step">Quiz {quizIndex + 1} of {questions.length}</span>}
        </div>
        <h2 id={`${id}-title`}>{title}</h2>
      </header>
      {children}
    </article>
  );
}

function ChartSection({ id, kind, title, onReveal }) {
  const [account, setAccount] = useState('both');
  const plot = (
    <>
      <div className="filters">
        <Choice label="Account" value={account} onChange={setAccount}
          options={[['both', 'Both accounts'], ...sports.map(({ key, name }) => [key, name])]} />
      </div>
      <Comparison title={title} id={`${id}-title`}
        categories={kind === 'content' ? contentCategories : genderCategories}
        groups={kind} account={account} initialUnit={kind === 'visual' ? 'percent' : 'count'} />
    </>
  );

  return (
    <FeedCard id={id} title={title} label={kind === 'content' ? 'Content and marketing' : 'Gender representation'}>
      {kind === 'visual' && (
        <RevealQuiz
          fields={[{
            name: 'direction',
            prompt: `In the Nike Basketball sample, ${basketballVisual} of posts were coded Female for visual gender. Was that percentage higher, lower, or the same in the Nike Soccer sample?`,
            options: ['Higher', 'Lower', 'The same'],
          }]}
          feedback={{
            isCorrect: ({ direction }) => direction === 'Lower',
            guess: ({ direction }) => `Your prediction: ${direction.toLowerCase()}.`,
            result: `Soccer’s percentage was lower. ${soccer.visual.Female} of ${soccer.total} Soccer posts (${soccerVisual}) were coded Female for visual gender, compared with ${basketball.visual.Female} of ${basketball.total} Basketball posts (${basketballVisual}).`,
          }}
          onReveal={onReveal}
        >{() => plot}</RevealQuiz>
      )}
      {kind === 'promotional' && (
        <RevealQuiz
          fields={[{ name: 'promotional-guess', type: 'range', max: soccer.total, initial: Math.round(soccer.total / 2),
            prompt: `Out of ${soccer.total} Soccer posts, how many were coded Female for promotional representation?` }]}
          feedback={{
            isCorrect: (answers) => Number(answers['promotional-guess']) === soccerPromotional,
            guess: (answers) => `You guessed ${answers['promotional-guess']} posts.`,
            result: `The coded total is ${soccerPromotional} of ${soccer.total} posts (${share(soccerPromotional, soccer.total)}).`,
          }}
          onReveal={onReveal}
        >{() => plot}</RevealQuiz>
      )}
      {kind === 'content' && plot}
    </FeedCard>
  );
}

function PostExamples({ onReveal }) {
  const example = media.openingPost;
  return (
    <FeedCard id="examples" title="Same post, two lenses" label="Opening post">
      <div className="opening-example">
        <figure className="opening-post">
          <img src={example.src} alt={example.alt} width={example.width} height={example.height} />
          {(example.account || example.url) && (
            <figcaption>
              {example.account && <span>{example.account}</span>}
              {example.url && <a href={example.url} target="_blank" rel="noopener noreferrer">View original Instagram post</a>}
            </figcaption>
          )}
        </figure>
        <div className="opening-coding">
          <dl className="opening-lenses">
            <div>
              <dt>Visual gender</dt>
              <dd>Who is shown?</dd>
              <dd>Visual gender describes the people visible in the post.</dd>
            </div>
            <div>
              <dt>Promotional gender</dt>
              <dd>Who is promoted?</dd>
              <dd>Promotional gender describes who is being promoted by the image. This can be observed through names, logos, or products that appear.</dd>
            </div>
          </dl>
          <RevealQuiz
            fields={[
              { name: 'visual', type: 'select', prompt: 'Visual gender code', options: genderCategories },
              { name: 'promotional', type: 'select', prompt: 'Promotional gender code', options: genderCategories },
            ]}
            feedback={{
              isCorrect: ({ visual, promotional }) => visual === 'None' && promotional === 'Male',
              guess: ({ visual, promotional }) => `You chose ${visual} for visual gender and ${promotional} for promotional gender.`,
              result: example.explanation,
            }}
            onReveal={onReveal}
          />
        </div>
      </div>
    </FeedCard>
  );
}

function AthleteQuiz({ question, onReveal }) {
  const { id, label, prompt, leaders, options, result } = question;
  const [, leaderCount] = leaders[0];
  return (
    <FeedCard id={id} title="Who was named most often?" label={label}>
      <RevealQuiz
        fields={[{ name: 'athlete', type: 'search', prompt, options, photos: media.athletePhotos }]}
        feedback={{
          isCorrect: ({ athlete }) => athlete === leaders[0][0],
          guess: ({ athlete }) => `You guessed ${athlete}.`,
          result,
        }}
        onReveal={onReveal}
      >
        {(answers) => (
          <div className="athlete-results">
            <h3>Top five · distinct posts naming each athlete</h3>
            <ol>
              {leaders.map(([name, count]) => (
                <li key={name} className={answers?.athlete === name ? 'guessed' : ''}>
                  <span>{name}{answers?.athlete === name && <small>Your pick</small>}</span>
                  <span className="athlete-track" aria-hidden="true">
                    <span style={{ width: share(count, leaderCount) }} />
                  </span>
                  <strong>{count}</strong>
                </li>
              ))}
            </ol>
          </div>
        )}
      </RevealQuiz>
    </FeedCard>
  );
}

function LikesQuiz({ question, onReveal }) {
  return (
    <FeedCard id={question.id} title={question.label} label="Engagement trivia">
      <RevealQuiz
        fields={[{ name: 'athlete', type: 'search', prompt: question.prompt, options: question.options, photos: media.athletePhotos }]}
        feedback={{
          isCorrect: ({ athlete }) => athlete === overallWinner.name,
          guess: ({ athlete }) => `You guessed ${athlete}.`,
          result: question.result,
        }}
        onReveal={onReveal}
      >
        {() => (
          <p className="quiz-source">Likes are the snapshot recorded in the coded workbook for an individual post.</p>
        )}
      </RevealQuiz>
    </FeedCard>
  );
}

function Recap({ revealed }) {
  return (
    <FeedCard id="recap" title="Review the findings" label="Recap">
      <div className="recap-progress">
        <span>{revealed.length} of {questions.length} answers revealed</span>
        <progress aria-label="Quiz answers revealed" value={revealed.length} max={questions.length} />
      </div>
      <ul className="recap-list">
        {questions.map(({ id, label, result }) => (
          <li key={id} data-revealed={revealed.includes(id)}>
            <a href={`#${id}`}>{label}</a>
            <span>{revealed.includes(id) ? result : 'Reveal in the feed'}</span>
          </li>
        ))}
        <li data-revealed="true"><a href="#content">Content focus</a><span>Compare the coded categories</span></li>
      </ul>
    </FeedCard>
  );
}

const galleryPairs = {
  'Signature Product': ['DX1r5VVDoO5', 'DdkUGiXmPoc'],
  'Athletic Performance': ['DbPiK9FuW4u', 'DbBGpdRtGyd'],
  'Brand Campaign': ['DVv5rcxFK6e', 'DehH3fliBU2'],
  'Athlete Lifestyle': ['DW9DVY7jgCG', 'Dcd4BSmCNXM'],
};

function ContentExamples() {
  const [category, setCategory] = useState('Signature Product');
  const examples = galleryPairs[category].map((id) => posts.find((post) => post.id === id));
  return (
    <FeedCard id="content-examples" title="What these posts look like" label="Selected examples">
      <div className="filters">
        <Choice label="Content category" value={category} onChange={setCategory}
          options={Object.keys(galleryPairs).map((name) => [name, name])} />
      </div>
      <div className="content-examples">
        {examples.map((post) => {
          const picture = media.contentExamples?.[post.id];
          return (
            <figure key={post.id} data-sport={post.sport.toLowerCase()}>
              {picture
                ? <img src={picture.src} alt={picture.alt} loading="lazy" />
                : <div className="content-image-placeholder">Image pending</div>}
              <figcaption>
                <p><span className="sport-dot" aria-hidden="true" /> Nike {post.sport}</p>
                <h3>{picture?.title ?? post.names}</h3>
                <a href={picture?.url ?? post.url} target="_blank" rel="noopener noreferrer">View original post</a>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </FeedCard>
  );
}

function App() {
  const [revealed, setRevealed] = useState([]);
  const hasOpeningPost = Boolean(media.openingPost?.src);
  const markRevealed = (id) => setRevealed((previous) => previous.includes(id) ? previous : [...previous, id]);
  const quizProgress = (id) => ({
    onReveal: () => markRevealed(id),
  });

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main className="wrap feed" id="main" tabIndex={-1}>
        <section id="overview" className="hero" aria-labelledby="study-title">
          <p className="eyebrow">Instagram study / 2026</p>
          <h1 id="study-title">Gender Representation in Nike Basketball and Soccer</h1>
          <p className="byline">By Phuong Nguyen and Brenna Terhorst</p>
          <p className="sample-line">
            <strong>{sampleSize} Instagram posts</strong>
            <span data-sport="basketball"><i className="sport-dot" aria-hidden="true" />{basketball.total} Basketball</span>
            <span data-sport="soccer"><i className="sport-dot" aria-hidden="true" />{soccer.total} Soccer</span>
          </p>
          <details className="study-dates">
            <summary>About the sample</summary>
            <p><b>Basketball</b> January 1–November 12, 2026 (UTC).</p>
            <p><b>Soccer</b> Approximately June–December 2026, as reported in the paper.</p>
          </details>
        </section>
        {hasOpeningPost && <PostExamples {...quizProgress('examples')} />}
        <ChartSection id="gender" kind="visual" title="Visual representation" {...quizProgress('gender')} />
        <ChartSection id="promotional" kind="promotional" title="Promotional representation" {...quizProgress('promotional')} />
        <ChartSection id="content" kind="content" title="Content focus" />
        <ContentExamples />
        {athleteQuestions.map((question) => (
          <AthleteQuiz key={question.id} question={question} {...quizProgress(question.id)} />
        ))}
        <LikesQuiz question={overallQuestion} {...quizProgress(overallQuestion.id)} />
        <Recap revealed={revealed} />
        <FeedCard id="explorer" title="Data explorer" label="Post-level records">
          <PostExplorer />
        </FeedCard>
      </main>
      <footer className="wrap">KINE 3324 final project · Independent student research</footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
