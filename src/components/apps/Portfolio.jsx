import { useState } from 'react';
import { portfolioData } from '../../data/portfolioData';
import { launch, openItem, writeMail } from '../../lib/launch';

const { personal, education, skills, projects, research } = portfolioData;
const HONOURS = [
  ['Finalist', 'International AI Builders Congress 2026, Final Round (InfraSphere domain, Human+AI challenge), with Shetu, Team_Anomaly'],
  ['Finalist', 'Blockchain Olympiad Bangladesh 2025, Team Se7en'],
  ['Third place', 'Decentralized Edge Blockchain Competition, UIU Computer Club, Team Se7en'],
  ['Best Emerging Team', 'UIU CSE FEST 2025, with Wastopia'],
];
const LINKS = [['GitHub', personal.github], ['LinkedIn', personal.linkedin], ['ORCID', personal.orcid], ['Google Scholar', personal.scholar], ['Classic portfolio', 'https://spicyfalcon619.github.io']];
const Tags = ({ list }) => <div className="tags">{list.map((t) => <span key={t}>{t}</span>)}</div>;

const About = () => <><h1>{personal.name}</h1><p className="lead">{personal.tagline}</p><p style={{ whiteSpace: 'pre-line' }}>{personal.bio}</p>
  <h2>Interests</h2>{research.map((g) => <div key={g.area} style={{ marginBottom: 10 }}><b>{g.area}</b><Tags list={g.topics} /></div>)}
  <h2>Honours</h2><dl>{HONOURS.map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></>;
const Skills = () => <><h1>Skills</h1><h2>Languages</h2><Tags list={skills.languages} /><h2>Tools and technologies</h2><Tags list={skills.technologies} /><h2>Working with people</h2><Tags list={skills.soft} />
  <p style={{ marginTop: 16, color: '#666' }}>No percentage bars. Nobody knows what 82% of C++ is. The projects are better evidence.</p></>;
const Education = () => <><h1>Education</h1>{education.map((e) => <section key={e.degree}><h2>{e.degree}</h2><p><b>{e.institution}</b>, {e.period}</p><p>{e.details}</p><Tags list={e.courses} /></section>)}</>;
const Projects = () => <><h1>Projects</h1>{projects.map((p) => <button key={p.id} type="button" className="p-row" onClick={() => openItem({ name: p.name, icon: p.icon, project: p.id })}><img src={p.icon} alt="" width="40" height="40" /><span><b>{p.name}</b> <small>{p.type}</small><br />{p.description.split('. ')[0]}.</span></button>)}</>;
const PAGES = { about: ['About me', About], projects: ['Projects', Projects], skills: ['Skills', Skills], education: ['Education', Education] };

const Portfolio = ({ windowData }) => {
  const [at, setAt] = useState(PAGES[windowData.appData?.section] ? windowData.appData.section : 'about');
  const Page = PAGES[at][1];
  return (
    <div className="cp text" style={{ height: '100%' }}>
      <div className="cp-side"><img src={personal.avatar} alt="" width="146" height="146" className="avatar" />
        {Object.entries(PAGES).map(([id, [label]]) => <button key={id} type="button" className="linky" style={{ fontWeight: at === id ? 700 : 400 }} onClick={() => setAt(id)}>{label}</button>)}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 7 }}><b>See also</b><button type="button" className="linky" onClick={() => launch('pdf')}>Resume (PDF)</button><button type="button" className="linky" onClick={writeMail}>E-mail</button>{LINKS.map(([l, u]) => <a key={l} className="linky" href={u} target="_blank" rel="noopener noreferrer">{l}</a>)}</div></div>
      <div className="cp-main about" key={at}><Page /></div>
    </div>
  );
};
export default Portfolio;
