import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, ExternalLink, Github, Eye } from 'lucide-react';
import './Projects.css';

const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-+$/g, '');

export default function Projects() {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const distanceRef = useRef(0);
  const frameRef = useRef(0);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/projects.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load projects.json');
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('projects.json must contain an array');
        setProjects(data);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useLayoutEffect(() => {
    if (!projects.length) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!section || !stage || !track) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce), (max-height: 540px) and (max-width: 767px)');

    const update = () => {
      frameRef.current = 0;
      if (reducedMotion.matches) return;
      const distance = distanceRef.current;
      const amount = Math.min(distance, Math.max(0, -section.getBoundingClientRect().top));
      track.style.transform = `translate3d(${-amount}px, 0, 0)`;
      setProgress(distance > 0 ? amount / distance : 1);
    };

    const onScroll = () => {
      if (!frameRef.current) frameRef.current = requestAnimationFrame(update);
    };

    const measure = () => {
      if (reducedMotion.matches) {
        distanceRef.current = 0;
        section.style.height = 'auto';
        track.style.transform = 'none';
        setProgress(1);
        return;
      }
      const distance = Math.max(0, track.scrollWidth - stage.clientWidth);
      distanceRef.current = distance;
      section.style.height = `${stage.offsetHeight + distance}px`;
      update();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(track);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    reducedMotion.addEventListener('change', measure);
    measure();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      reducedMotion.removeEventListener('change', measure);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      section.style.height = '';
      track.style.transform = '';
    };
  }, [projects]);

  return (
    <section id="projects" ref={sectionRef} className="portfolio-projects bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30">
      <div ref={stageRef} className="portfolio-projects__stage">
        <div className="portfolio-projects__heading">
          <div>
            <h2 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              My Projects
            </h2>
            <div className="w-24 h-1 mt-3 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" />
            <p className="text-gray-300 mt-3 text-sm md:text-base">Scroll down to explore each project</p>
          </div>
          <span className="hidden sm:flex items-center gap-2 text-sm text-cyan-300">
            Explore <ArrowRight size={17} />
          </span>
        </div>

        {loading ? (
          <div className="portfolio-projects__message">Loading projects...</div>
        ) : error ? (
          <div className="portfolio-projects__message" role="alert">{error}. Check public/projects.json.</div>
        ) : !projects.length ? (
          <div className="portfolio-projects__message">No projects yet.</div>
        ) : (
          <>
            <div className="portfolio-projects__window">
              <div ref={trackRef} className="portfolio-projects__track">
                {projects.map((project, index) => (
                  <article key={project.id || project.title} className="portfolio-projects__card bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                    <div className="portfolio-projects__image">
                      <img src={project.cover || project.screenshots?.[0]} alt={`${project.title} website screenshot`} loading={index === 0 ? 'eager' : 'lazy'} />
                      <span className="portfolio-projects__badge">{project.category}</span>
                    </div>
                    <div className="portfolio-projects__content">
                      <div>
                        <p className="text-cyan-400 text-xs tracking-widest uppercase mb-2">Project {String(index + 1).padStart(2, '0')}</p>
                        <h3 className="text-2xl md:text-4xl font-bold text-white mb-3">{project.title}</h3>
                        <p className="text-gray-300 leading-relaxed portfolio-projects__description">{project.description}</p>
                        <ul className="portfolio-projects__highlights text-gray-300 mt-5">
                          {(project.highlights || project.features?.slice(0, 3) || []).map((item) => (
                            <li key={item}><span className="portfolio-projects__dot" />{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="portfolio-projects__tech mb-5">
                          {(project.technologies || []).slice(0, 5).map((tech) => (
                            <span key={tech} className="px-3 py-1 bg-gray-700/50 text-gray-300 border border-gray-600/50 rounded-full text-xs">{tech}</span>
                          ))}
                        </div>
                        <div className="portfolio-projects__actions">
                          <button type="button" onClick={() => navigate(`/projects/${slugify(project.title)}`, { state: { project } })} className="portfolio-projects__action portfolio-projects__action--primary">
                            <Eye size={17} /> Details
                          </button>
                          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="portfolio-projects__action"><Github size={17} /> Code</a>
                          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="portfolio-projects__action"><ExternalLink size={17} /> Live</a>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div className="portfolio-projects__footer" aria-label="Project scroll progress">
              <span>01</span>
              <div className="portfolio-projects__progress"><div style={{ transform: `scaleX(${progress})` }} /></div>
              <span>{String(projects.length).padStart(2, '0')}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
