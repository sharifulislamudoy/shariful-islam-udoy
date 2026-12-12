import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  ExternalLink,
  Github,
  Calendar,
  Code,
  Target,
  CheckCircle2,
} from 'lucide-react';
import CustomCursor from '../Custom-Cursor/CustomCursor';

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-+$/g, '');

const matchesSlug = (item, slug) =>
  [item.slug, item.id, item.title].some(
    (value) => slugify(value) === slugify(slug)
  );

export default function ProjectDetails() {
  const params = useParams();
  const slug =
    params.title ||
    params.slug ||
    params.projectSlug ||
    params.id ||
    window.location.pathname.split('/').filter(Boolean).at(-1);

  const location = useLocation();
  const navigate = useNavigate();

  const stateProject = matchesSlug(location.state?.project || {}, slug)
    ? location.state.project
    : null;

  const [project, setProject] = useState(stateProject);
  const [loading, setLoading] = useState(!stateProject);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const passedProject = matchesSlug(location.state?.project || {}, slug)
      ? location.state.project
      : null;

    setProject(passedProject);
    setLoading(!passedProject);
    setLoadError('');

    fetch('/projects.json', {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `projects.json returned HTTP ${response.status}`
          );
        }

        return response.json();
      })
      .then((data) => {
        const projects = Array.isArray(data) ? data : data.projects;

        if (!Array.isArray(projects)) {
          throw new Error('projects.json must contain an array');
        }

        const found = projects.find((item) => matchesSlug(item, slug));

        setProject(found || passedProject || null);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;

        console.error(error);
        setLoadError(
          'Could not load /projects.json. Put projects.json directly inside your Vite public folder.'
        );
        setProject(passedProject);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    window.scrollTo(0, 0);

    return () => controller.abort();
  }, [slug, location.state]);

  const backToProjects = () => {
    navigate('/classic#projects');

    window.setTimeout(() => {
      document
        .getElementById('projects')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white grid place-items-center">
        Loading project...
      </main>
    );
  }

  if (!project) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white grid place-items-center text-center px-4">
        <Helmet>
          <title>
            {loadError ? 'Project Data Error' : 'Project Not Found'} | SHARIF.
          </title>
        </Helmet>

        <div>
          <h1 className="text-3xl font-bold mb-5">
            {loadError ? 'Project Data Error' : 'Project Not Found'}
          </h1>

          <p className="text-gray-300 mb-5">
            {loadError ||
              `No project matches “${slug}” in public/projects.json.`}
          </p>

          <button
            onClick={backToProjects}
            className="px-5 py-3 rounded-lg bg-blue-500"
          >
            Back to Projects
          </button>
        </div>
      </main>
    );
  }

  const canonicalUrl = `${window.location.origin}/projects/${slugify(
    project.title
  )}`;
  const description =
    project.detailedDescription || project.description;

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white py-20 px-4 lg:px-12"
    >
      <Helmet>
        <title>{project.title} | Project | SHARIF.</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta
          property="og:title"
          content={`${project.title} | SHARIF.`}
        />
        <meta property="og:description" content={description} />

        {project.screenshots?.[0] && (
          <meta
            property="og:image"
            content={`${window.location.origin}${project.screenshots[0]}`}
          />
        )}
      </Helmet>

      <CustomCursor />

      <div className="max-w-6xl mx-auto">
        <button
          onClick={backToProjects}
          className="flex items-center gap-2 text-gray-300 hover:text-white mb-8"
        >
          <ArrowLeft size={19} />
          Back to Projects
        </button>

        <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div>
              <div className="flex flex-wrap gap-3 mb-4">
                <span className="px-4 py-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 text-sm font-medium">
                  {project.category}
                </span>

                <span className="px-4 py-2 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 text-sm">
                  {project.status}
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                {project.title}
              </h1>

              <p className="text-lg text-gray-300 max-w-2xl mb-5">
                {project.description}
              </p>

              <div className="flex flex-wrap gap-5 text-gray-400 text-sm">
                <span className="flex gap-2 items-center">
                  <Calendar size={17} />
                  {project.date}
                </span>

                <span className="flex gap-2 items-center">
                  <Code size={17} />
                  {project.technologies?.length || 0} technologies
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 self-start">
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 items-center px-5 py-3 rounded-lg bg-gray-700/50 border border-gray-600/50 hover:border-cyan-400"
              >
                <Github size={18} />
                View Code
              </a>

              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 items-center px-5 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
              >
                <ExternalLink size={18} />
                Live Demo
              </a>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8">
              <h2 className="text-2xl font-bold mb-5 flex gap-3 items-center">
                <Target className="text-blue-400" />
                Project Overview
              </h2>

              <p className="text-gray-300 leading-relaxed">
                {description}
              </p>
            </section>

            <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8">
              <h2 className="text-2xl font-bold mb-6">Features</h2>

              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(project.features || []).map((feature) => (
                  <li
                    key={feature}
                    className="flex gap-3 items-start p-4 bg-gray-700/30 border border-gray-600/30 rounded-lg text-gray-300"
                  >
                    <CheckCircle2
                      size={19}
                      className="text-cyan-400 flex-none mt-0.5"
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8">
              <h2 className="text-2xl font-bold mb-6">
                Project Screenshots
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(project.screenshots || []).map((src, index) => (
                  <figure
                    key={src}
                    className="overflow-hidden rounded-xl border border-gray-600/50 bg-gray-900"
                  >
                    <img
                      src={src}
                      alt={`${project.title}: ${
                        project.screenshotLabels?.[index] ||
                        `screen ${index + 1}`
                      }`}
                      loading="lazy"
                      className="block w-full aspect-[3/2] object-cover object-top"
                    />

                    <figcaption className="p-3 text-sm text-gray-300">
                      {project.screenshotLabels?.[index] ||
                        `Screen ${index + 1}`}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8">
              <h2 className="text-xl font-bold mb-5">
                Technologies Used
              </h2>

              <div className="flex flex-wrap gap-2">
                {(project.technologies || []).map((tech) => (
                  <span
                    key={tech}
                    className="px-3 py-2 bg-gray-700/50 text-gray-300 border border-gray-600/50 rounded-full text-sm"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </section>

            <section className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 md:p-8">
              <h2 className="text-xl font-bold mb-5">
                Project Information
              </h2>

              {[
                ['Category', project.category],
                ['Status', project.status],
                ['Date', project.date],
                [
                  'Technologies',
                  project.technologies?.length || 0,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 py-3 border-b border-gray-700/50 last:border-0"
                >
                  <span className="text-gray-400">{label}</span>
                  <span className="font-medium text-right">
                    {value}
                  </span>
                </div>
              ))}
            </section>
          </aside>
        </div>
      </div>
    </motion.main>
  );
}