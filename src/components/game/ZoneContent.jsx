import { Link } from 'react-router';
import { ACHIEVEMENTS, EDUCATION, EXPERIENCE, PROFILE, SKILLS } from './gameData';

const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-+$/g, '');

function Chip({ children, color }) {
  return (
    <span
      className="rounded-full border px-3 py-1 text-xs font-semibold md:text-sm"
      style={{ borderColor: `${color}66`, background: `${color}1a`, color }}
    >
      {children}
    </span>
  );
}

function Card({ children, color }) {
  return (
    <div
      className="rounded-2xl border bg-slate-900/70 p-4 md:p-5"
      style={{ borderColor: `${color}40`, boxShadow: `inset 0 1px 0 ${color}22` }}
    >
      {children}
    </div>
  );
}

function ActionLink({ href, children, color, primary }) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5"
      style={
        primary
          ? { background: color, color: '#020617' }
          : { border: `1px solid ${color}80`, color }
      }
    >
      {children}
    </a>
  );
}

function Welcome({ color }) {
  return (
    <div className="grid gap-5 md:grid-cols-[auto,1fr] md:items-center">
      <img
        src={PROFILE.photo}
        alt={PROFILE.name}
        className="h-24 w-24 rounded-2xl object-cover md:h-32 md:w-32"
        style={{ boxShadow: `0 0 0 3px ${color}, 0 0 40px ${color}66` }}
      />
      <div>
        <p className="text-xl font-bold text-white md:text-3xl">
          Hi, I&apos;m {PROFILE.name}
        </p>
        <p className="mt-1 text-base text-slate-300 md:text-lg">
          {PROFILE.role} building fast, modern web apps with React, Next.js, Node.js and databases like MongoDB and PostgreSQL.
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Every glowing platform is a level. Walk the robot into each one to unlock my story, skills and projects.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionLink href={PROFILE.resume} color={color} primary>
            Download Resume
          </ActionLink>
          <ActionLink href={`mailto:${PROFILE.email}`} color={color}>
            Email Me
          </ActionLink>
        </div>
      </div>
    </div>
  );
}

function About({ color }) {
  const facts = [
    ['Role', 'Full Stack Developer'],
    ['Experience', '2+ years'],
    ['Study', 'BSc Mathematics, Dhaka College'],
    ['Based in', 'Dhaka, Bangladesh'],
  ];
  return (
    <div className="grid gap-5 md:grid-cols-[1.4fr,1fr]">
      <div className="space-y-3 text-base leading-relaxed text-slate-300 md:text-lg">
        <p>
          I&apos;m a passionate Full Stack Developer with 2+ years of experience crafting digital solutions that make a difference.
          I specialise in the MERN stack and modern web technologies.
        </p>
        <p>
          Studying Mathematics at Dhaka College gives me analytical thinking and problem-solving skills I bring to every project.
          I write clean, efficient code and build experiences that are both beautiful and functional.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {facts.map(([k, v]) => (
          <Card key={k} color={color}>
            <p className="text-xs uppercase tracking-widest" style={{ color }}>
              {k}
            </p>
            <p className="mt-1 text-sm font-semibold text-white md:text-base">{v}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Skills() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {SKILLS.map((group) => (
        <Card key={group.title} color={group.color}>
          <p className="mb-3 text-lg font-bold" style={{ color: group.color }}>
            {group.title}
          </p>
          <div className="flex flex-wrap gap-2">
            {group.items.map((item) => (
              <Chip key={item} color={group.color}>
                {item}
              </Chip>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Projects({ color, projects }) {
  if (!projects.length) {
    return <p className="text-slate-400">Loading builds…</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {projects.map((project) => (
        <Card key={project.id || project.title} color={color}>
          <div className="flex flex-col gap-4 sm:flex-row">
            {project.cover && (
              <img
                src={project.cover}
                alt={`${project.title} screenshot`}
                loading="lazy"
                className="h-32 w-full rounded-xl object-cover object-top sm:h-36 sm:w-48"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xl font-bold text-white md:text-2xl">{project.title}</p>
                {project.status && <Chip color="#34d399">{project.status}</Chip>}
              </div>
              <p className="mt-1 line-clamp-3 text-sm text-slate-300">{project.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {project.technologies?.slice(0, 5).map((t) => (
                  <Chip key={t} color={color}>
                    {t}
                  </Chip>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.liveUrl && (
                  <ActionLink href={project.liveUrl} color={color} primary>
                    Live
                  </ActionLink>
                )}
                {project.githubUrl && (
                  <ActionLink href={project.githubUrl} color={color}>
                    Code
                  </ActionLink>
                )}
                <Link
                  to={`/projects/${slugify(project.title)}`}
                  state={{ project }}
                  className="inline-flex items-center rounded-xl px-4 py-2 text-sm font-bold text-slate-200 underline-offset-4 hover:underline"
                >
                  Details →
                </Link>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Timeline({ items, color, render }) {
  return (
    <ol className="relative space-y-4 border-l-2 pl-6" style={{ borderColor: `${color}55` }}>
      {items.map((item, i) => (
        <li key={i} className="relative">
          <span
            className="absolute -left-[33px] top-5 h-4 w-4 rounded-full"
            style={{ background: color, boxShadow: `0 0 16px ${color}` }}
          />
          <Card color={color}>{render(item)}</Card>
        </li>
      ))}
    </ol>
  );
}

function Experience({ color }) {
  return (
    <Timeline
      items={EXPERIENCE}
      color={color}
      render={(job) => (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-bold text-white md:text-xl">
              {job.title} <span style={{ color }}>@ {job.company}</span>
            </p>
            <p className="text-sm text-slate-400">
              {job.period} · {job.type} · {job.location}
            </p>
          </div>
          <p className="mt-2 text-sm text-slate-300 md:text-base">{job.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {job.technologies.map((t) => (
              <Chip key={t} color={color}>
                {t}
              </Chip>
            ))}
          </div>
        </>
      )}
    />
  );
}

function Education({ color }) {
  return (
    <Timeline
      items={EDUCATION}
      color={color}
      render={(edu) => (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-bold text-white md:text-xl">{edu.degree}</p>
            <p className="text-sm text-slate-400">{edu.duration}</p>
          </div>
          <p className="font-semibold" style={{ color }}>
            {edu.institution}
          </p>
          <p className="mt-2 text-sm text-slate-300 md:text-base">{edu.description}</p>
        </>
      )}
    />
  );
}

function Achievements({ color }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {ACHIEVEMENTS.map((a) => (
        <Card key={a.title} color={color}>
          <p className="text-3xl">🏆</p>
          <p className="mt-2 text-lg font-bold text-white">{a.title}</p>
          <p className="text-sm" style={{ color }}>
            {a.organization} · {a.year}
          </p>
          <div className="mt-3">
            <ActionLink href={a.link} color={color}>
              View certificate
            </ActionLink>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Contact({ color }) {
  const rows = [
    ['Email', PROFILE.email, `mailto:${PROFILE.email}`],
    ['Phone', PROFILE.phone, PROFILE.phoneLink],
    ['Location', PROFILE.location, null],
  ];
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        {rows.map(([label, value, href]) => (
          <Card key={label} color={color}>
            <p className="text-xs uppercase tracking-widest" style={{ color }}>
              {label}
            </p>
            {href ? (
              <a href={href} className="mt-1 block break-all text-base font-semibold text-white hover:underline md:text-lg">
                {value}
              </a>
            ) : (
              <p className="mt-1 text-base font-semibold text-white md:text-lg">{value}</p>
            )}
          </Card>
        ))}
      </div>
      <div className="flex flex-col justify-between gap-4">
        <p className="text-base text-slate-300 md:text-lg">
          Available for freelance work and remote collaboration worldwide. Send a signal and let&apos;s build something amazing together.
        </p>
        <div className="flex flex-wrap gap-2">
          {PROFILE.socials.map((s) => (
            <ActionLink key={s.label} href={s.url} color={color}>
              {s.label}
            </ActionLink>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionLink href={`mailto:${PROFILE.email}`} color={color} primary>
            Say Hello
          </ActionLink>
          <Link
            to="/classic#contact"
            className="inline-flex items-center rounded-xl border border-slate-600 px-4 py-2 text-sm font-bold text-slate-200 hover:border-slate-400"
          >
            Open contact form
          </Link>
        </div>
      </div>
    </div>
  );
}

const CONTENT = {
  home: Welcome,
  about: About,
  skills: Skills,
  projects: Projects,
  experience: Experience,
  education: Education,
  achievements: Achievements,
  contact: Contact,
};

export default function ZoneContent({ zone, projects }) {
  const Component = CONTENT[zone.id];
  return <Component color={zone.color} projects={projects} />;
}
