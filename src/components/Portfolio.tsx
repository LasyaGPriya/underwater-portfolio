import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Compass,
  Layers3,
  Download,
  Mail,
  Smartphone,
  ShoppingBag,
  ScanLine,
  Hand,
  X,
  FileText,
  Linkedin,
  Github,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  Award,
  Monitor,
  CodeXml,
  ChevronUp,
} from "lucide-react";
import {
  siPython,
  siGit,
  siOpencv,
  siHtml5,
  siGooglegemini,
  siDjango,
  siMysql,
  siLinux,
} from "simple-icons";
import data from "../data/portfolio.json";
export const sections = [
  "Home",
  "About Me",
  "Skills",
  "Projects",
  "Experience",
  "Education",
  "Certifications",
  "Contact",
];
export const slug = (s: string) => s.toLowerCase().replace(" ", "-");
const { contact, experience: e } = data;
const skillMarks = [
  siPython,
  siHtml5,
  siDjango,
  siMysql,
  siOpencv,
  siGit,
  siGooglegemini,
  siLinux,
];
const projectMarks = [ShoppingBag, ScanLine, Hand];
const pdf = "./resume/Lasya-G-Priya.pdf";
const resumeURL = pdf.startsWith("data:")
  ? URL.createObjectURL(
      new Blob(
        [Uint8Array.from(atob(pdf.split(",")[1]), (s) => s.charCodeAt(0))],
        { type: "application/pdf" },
      ),
    )
  : pdf;
export function Resume() {
  return (
    <a className="resume" href={resumeURL} download="Lasya-G-Priya.pdf">
      <Download />
      Download Resume
    </a>
  );
}
function Glass({
  children,
  extra = "",
}: {
  children: ReactNode;
  extra?: string;
}) {
  return <div className={"glass " + extra}>{children}</div>;
}
function Tags({ items }: { items: string[] }) {
  return (
    <ul className="tags">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
function Projects() {
  const [index, set] = useState<number | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const p = index !== null ? data.projects[index] : null;
  useEffect(() => {
    if (p) {
      modal.current?.showModal();
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [p]);
  return (
    <>
      <div className="projects grid">
        {data.projects.map((proj, i) => {
          const Icon = projectMarks[i] || CodeXml;
          return (
            <Glass key={proj.title} extra="project">
              <div className="row">
                <Icon className="badge" />
                <time>{proj.date}</time>
              </div>
              <h3>{proj.title}</h3>
              <p>{proj.summary}</p>
              <Tags items={proj.stack} />
              <button
                className="text-button"
                onClick={() => set(i)}
                aria-label={"View details for " + proj.title}
              >
                <FileText />
                View details
              </button>
            </Glass>
          );
        })}
      </div>
      <dialog
        ref={modal}
        aria-labelledby="project-title"
        onClose={() => set(null)}
        onClick={(event) => {
          if (event.target === modal.current) modal.current.close();
        }}
      >
        {p && (
          <article>
            <div className="row">
              <time>{p.date}</time>
              <button
                autoFocus
                className="circle"
                aria-label="Close project"
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            <h3 id="project-title">{p.title}</h3>
            <p>{p.summary}</p>
            <Tags items={p.stack} />
            <h4>What I built</h4>
            <ul className="features">
              {p.details.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            {p.publication && (
              <>
                <h4>Research publication</h4>
                <p>{p.publication}</p>
              </>
            )}
          </article>
        )}
      </dialog>
    </>
  );
}
export function Portfolio() {
  return (
    <main id="content">
      <section id="home" aria-label="Home">
        <div className="hero">
          <div className="hello">Hello, I’m</div>
          <h1>{data.name}</h1>
          <div className="role">{data.role}</div>
          <p>{data.intro}</p>
          <div className="calls">
            <a className="primary" href="#about-me">
              <Compass />
              Explore My World
            </a>
            <a className="secondary" href="#projects">
              <Layers3 />
              View Projects
            </a>
          </div>
          <div className="minor">
            <Resume />
            <a href="#contact">
              <Mail />
              Contact Me
            </a>
          </div>
        </div>
      </section>
      <section id="about-me">
        <div className="narrow">
          <h2>About Me</h2>
          <Glass extra="summary">
            {data.about.map((s) => (
              <p key={s}>{s}</p>
            ))}
            <div className="meta">
              <MapPin /> {contact.location}
            </div>
          </Glass>
        </div>
      </section>
      <section id="skills">
        <div>
          <h2>Skills</h2>
          <div className="skills grid">
            {data.skills.map(([title, ...skills], i) => {
              const mark = skillMarks[i];
              return (
                <Glass key={title}>
                  {mark ? (
                    <svg
                      className="brand"
                      role="img"
                      aria-label={mark.title}
                      viewBox="0 0 24 24"
                    >
                      <path d={mark.path} />
                    </svg>
                  ) : (
                    <Monitor />
                  )}
                  <h3>{title}</h3>
                  <p>{skills.join(", ")}</p>
                </Glass>
              );
            })}
          </div>
        </div>
      </section>
      <section id="projects">
        <div>
          <h2>Projects</h2>
          <Projects />
        </div>
      </section>
      <section id="experience">
        <div className="narrow">
          <h2>Experience</h2>
          <Glass>
            <div className="row">
              <BriefcaseBusiness className="badge" />
              <time>{e.dates}</time>
            </div>
            <h3>{e.title}</h3>
            <div className="highlight">{e.company}</div>
            <ul className="timeline">
              {e.details.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Glass>
        </div>
      </section>
      <section id="education">
        <div>
          <h2>Education</h2>
          <div className="grid education">
            {data.education.map(([degree, field, institute, dates, score]) => (
              <Glass key={degree}>
                <div className="row">
                  <GraduationCap className="badge" />
                  <b className="grade">{score}</b>
                </div>
                <h3>{degree}</h3>
                <strong>{field}</strong>
                <p>{institute}</p>
                <time>{dates}</time>
              </Glass>
            ))}
          </div>
        </div>
      </section>
      <section id="certifications">
        <div>
          <h2>Certifications</h2>
          <div className="certs grid">
            {data.certifications.map(([cert, issuer]) => (
              <Glass key={cert}>
                <Award />
                <div>
                  <h3>{cert}</h3>
                  {issuer && <p>{issuer}</p>}
                </div>
              </Glass>
            ))}
          </div>
        </div>
      </section>
      <section id="contact">
        <div className="narrow">
          <h2>Contact</h2>
          <Glass extra="contact">
            <h3>Let’s work together</h3>
            <p>
              Interested in my work or hiring a Python full stack developer? I’d
              love to hear from you.
            </p>
            <a className="primary" href={"mailto:" + contact.email}>
              <Mail />
              {contact.email}
            </a>
            <div className="contacts">
              <a href={"tel:" + contact.phone.replaceAll(" ", "")}>
                <Smartphone />
                {contact.phone}
              </a>
              <a href={contact.linkedin} target="_blank" rel="noreferrer">
                <Linkedin />
                LinkedIn
              </a>
              <a href={contact.github} target="_blank" rel="noreferrer">
                <Github />
                GitHub
              </a>
            </div>
            <div className="row">
              <Resume />
              <a href="#home">
                <ChevronUp />
                Back to surface
              </a>
            </div>
          </Glass>
        </div>
      </section>
    </main>
  );
}
