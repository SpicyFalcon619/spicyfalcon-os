import { portfolioData } from '../../data/portfolioData';

const MAIN = 'https://spicyfalcon619.github.io/';

// What a phone gets: the window manager needs a mouse and room, so this is one Aero window with the way on.
const PhoneHome = () => {
  const { personal, projects } = portfolioData;
  const links = [
    ['Resume (PDF)', '/resume.pdf'],
    ['GitHub', personal.github],
    ['LinkedIn', personal.linkedin],
    ['Email', `mailto:${personal.email}`],
  ];

  return (
    <main className="phone-home">
      <section className="phone-window">
        <header className="phone-title">
          <img src="/assets/icons/computer.png" alt="" width="18" height="18" />
          <span>SpicyFalcon OS</span>
        </header>
        <div className="phone-body">
          <h1>{personal.name}</h1>
          <p className="phone-role">CSE undergraduate at United International University</p>
          <p>
            This is a Windows 7 desktop with windows you can drag, so it needs a wider screen and a mouse.
            On a phone, my main portfolio has everything.
          </p>
          <a className="phone-main" href={MAIN}>Open my portfolio</a>
          <nav aria-label="Links" className="phone-links">
            {links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
          </nav>
          <h2>Projects</h2>
          <ul>
            {projects.filter(p => p.id !== 'spicyfalcon-os').map(p => (
              <li key={p.id}>
                <a href={p.link}><strong>{p.name}</strong><span>{p.type}</span></a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
};

export default PhoneHome;
