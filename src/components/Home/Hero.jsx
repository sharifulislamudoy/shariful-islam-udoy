import React, { useEffect, useRef, useState } from 'react';
import AnimePortrait from './AnimePortrait';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Bot,
  Download,
  Send,
  User,
} from 'lucide-react';
import { answerProjectQuestion } from './projectAssistant';
import './Hero.css';

// Taken from the site's own content: About (2+ years), Experience
// (10+ projects delivered) and the Skills list (30 technologies).
const HERO_STATS = [
  { value: '2+', label: 'Years experience' },
  { value: '10+', label: 'Projects delivered' },
  { value: '30+', label: 'Technologies' },
];

const roles = [
  'MERN Stack Developer',
  'Next.js Developer',
  'Full Stack Developer',
  'React.js Specialist',
];

const quickQuestions = [
  'Tell me about Medixo',
  'Show Mighty Strikers images',
  'What are your skills?',
];

function LinkedText({ text }) {
  return String(text || '')
    .split(/(https?:\/\/[^\s<>]+)/g)
    .map((part, index) =>
      /^https?:\/\//.test(part) ? (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="hero-chat-link"
        >
          {part}
        </a>
      ) : (
        <React.Fragment key={index}>{part}</React.Fragment>
      )
    );
}

// Desktop layout (portrait centred behind the hero) from 1024px up.
const WIDE_QUERY = '(min-width: 1024px)';
function useIsWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

export default function Hero() {
  const heroRef = useRef(null);
  const messagesRef = useRef(null);
  const typingTimerRef = useRef(null);
  const roleDelayRef = useRef(null);
  const thinkingTimerRef = useRef(null);
  const lastProjectRef = useRef(null);

  // As the next section slides over the sticky hero, gently push it back.
  const isWide = useIsWide();
  const { scrollY } = useScroll();
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const heroOpacity = useTransform(scrollY, [0, vh * 0.75], [1, 0]);
  const heroScale = useTransform(scrollY, [0, vh], [1, 0.92]);
  const heroY = useTransform(scrollY, [0, vh], [0, -60]);
  // The portrait stays put while the next sections slide over it, dissolving as they do.
  const portraitOpacity = useTransform(scrollY, [vh * 0.12, vh * 0.65], [1, 0]);

  const [roleIndex, setRoleIndex] = useState(0);
  const [roleText, setRoleText] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! Ask me about Udoy's projects, features, images or links.",
    },
  ]);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState('idle');
  const [typingText, setTypingText] = useState('');
  const [projects, setProjects] = useState([]);
  const [dataStatus, setDataStatus] = useState('loading');

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${import.meta.env.BASE_URL}projects.json`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Projects data was not found.');
        }
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('Invalid projects data.');
        }
        setProjects(data);
        setDataStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setDataStatus('error');
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const word = roles[roleIndex];
    let index = 0;

    const timer = window.setInterval(() => {
      index += 1;
      setRoleText(word.slice(0, index));

      if (index >= word.length) {
        clearInterval(timer);

        const next = window.setTimeout(() => {
          setRoleText('');
          setRoleIndex((current) => (current + 1) % roles.length);
        }, 1900);

        roleDelayRef.current = next;
      }
    }, 85);

    return () => {
      clearInterval(timer);
      clearTimeout(roleDelayRef.current);
    };
  }, [roleIndex]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const measure = () => {
      const offset = Math.min(
        0,
        window.innerHeight - hero.offsetHeight
      );

      hero.style.setProperty('--hero-sticky-top', `${offset}px`);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    window.addEventListener('resize', measure);
    measure();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    const box = messagesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, phase, typingText]);

  useEffect(
    () => () => {
      clearInterval(typingTimerRef.current);
      clearTimeout(thinkingTimerRef.current);
      clearTimeout(roleDelayRef.current);
    },
    []
  );

  function typeReply(reply, cards = []) {
    const answer = reply || 'Sorry, I could not answer that.';
    const characters = Array.from(answer);

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: answer,
          cards,
        },
      ]);
      setPhase('idle');
      return;
    }

    setPhase('typing');
    setTypingText('');

    let index = 0;
    clearInterval(typingTimerRef.current);

    typingTimerRef.current = window.setInterval(() => {
      index = Math.min(characters.length, index + 2);
      setTypingText(characters.slice(0, index).join(''));

      if (index === characters.length) {
        clearInterval(typingTimerRef.current);

        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: answer,
            cards,
          },
        ]);

        setTypingText('');
        setPhase('idle');
      }
    }, 18);
  }

  function sendMessage(rawText = input) {
    const text = String(rawText).trim();

    if (!text || phase !== 'idle' || dataStatus !== 'ready') {
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
      },
    ]);

    setInput('');
    setPhase('thinking');

    thinkingTimerRef.current = window.setTimeout(() => {
      const result = answerProjectQuestion(
        text,
        projects,
        lastProjectRef.current
      );

      lastProjectRef.current = result.selectedProjectId;
      typeReply(result.reply, result.cards);
    }, 450);
  }

  function downloadResume() {
    const link = document.createElement('a');
    link.href = '/Full.pdf';
    link.download = 'Shariful_Islam_Udoy_Resume.pdf';
    link.click();
  }

  return (
    <motion.section
      id="home"
      ref={heroRef}
      className="hero-stack bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {isWide && (
        <motion.div style={{ opacity: portraitOpacity }}>
          <AnimePortrait className="anime-portrait--hero" />
        </motion.div>
      )}

      <motion.div
        className="hero-stack__inner"
        // Desktop only: on small screens the hero is taller than the screen
        // (portrait + chat), so fading it would dim the chat before you reach it.
        style={isWide ? { opacity: heroOpacity, scale: heroScale, y: heroY, willChange: 'transform, opacity' } : undefined}
      >
        <motion.div
          className="hero-stack__copy"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="hero-stack__name bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Shariful Islam Udoy
          </h1>

          <p className="hero-stack__role">
            <span>{roleText}</span>
            <span className="hero-stack__caret">|</span>
          </p>

          {/* Numbers first: the facts a recruiter scans for, before the prose. */}
          <dl className="hero-stack__stats">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="hero-stack__stat glass-2">
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>

          <p className="hero-stack__intro">
            Passionate about creating innovative web solutions using
            modern technologies. Specializing in MERN stack and Next.js
            to build scalable applications.
          </p>

          <button
            type="button"
            onClick={downloadResume}
            className="hero-stack__resume"
          >
            <Download size={18} />
            Download Resume
          </button>
        </motion.div>

        {!isWide && <AnimePortrait className="anime-portrait--inline" />}

        <motion.div
          className="hero-chat"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <div className="hero-chat__header">
            <div className="hero-chat__lights" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>

            <Bot size={19} className="text-green-400" />
            <strong>Udoy's Project Assistant</strong>
            <span className="hero-chat__online">Project guide</span>
          </div>

          <div
            className="hero-chat__messages"
            ref={messagesRef}
            role="log"
            aria-live="polite"
            aria-label="Chat messages"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`hero-chat__row ${
                  message.role === 'user'
                    ? 'hero-chat__row--user'
                    : ''
                }`}
              >
                <div className="hero-chat__avatar">
                  {message.role === 'user' ? (
                    <User size={16} />
                  ) : (
                    <Bot size={16} />
                  )}
                </div>

                <div className="hero-chat__body">
                  <div className="hero-chat__bubble">
                    <LinkedText text={message.content} />
                  </div>

                  {message.cards?.map((card) => (
                    <article
                      key={card.id}
                      className="hero-chat__project"
                    >
                      <a
                        href={card.cover}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          className="hero-chat__cover"
                          src={card.cover}
                          alt={`${card.title} website`}
                          loading="lazy"
                        />
                      </a>

                      <div className="hero-chat__project-info">
                        <strong>{card.title}</strong>
                        <p>{card.description}</p>

                        <div>
                          <a
                            href={card.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Live site
                          </a>

                          <a
                            href={card.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            GitHub
                          </a>

                          <a href={`/projects/${card.id}`}>
                            Details
                          </a>
                        </div>

                        {card.screenshots?.length > 1 && (
                          <div className="hero-chat__thumbs">
                            {card.screenshots
                              .slice(1)
                              .map((src, i) => (
                                <a
                                  href={src}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  key={src}
                                >
                                  <img
                                    src={src}
                                    alt={
                                      card.screenshotLabels?.[i + 1] ||
                                      `${card.title} screenshot ${
                                        i + 2
                                      }`
                                    }
                                    loading="lazy"
                                  />
                                </a>
                              ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}

            {phase === 'thinking' && (
              <div className="hero-chat__row">
                <div className="hero-chat__avatar">
                  <Bot size={16} />
                </div>

                <div
                  className="hero-chat__bubble hero-chat__thinking"
                  aria-label="Thinking"
                >
                  Thinking
                  <span className="hero-chat__dots">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              </div>
            )}

            {phase === 'typing' && (
              <div className="hero-chat__row">
                <div className="hero-chat__avatar">
                  <Bot size={16} />
                </div>

                <div className="hero-chat__bubble">
                  {typingText}
                  <span className="hero-stack__caret">|</span>
                </div>
              </div>
            )}
          </div>

          {dataStatus === 'error' && (
            <div className="hero-chat__data-error" role="alert">
              Could not load /projects.json. Check the public folder.
            </div>
          )}

          {messages.length === 1 && (
            <div className="hero-chat__questions">
              {quickQuestions.map((question) => (
                <button
                  type="button"
                  key={question}
                  onClick={() => sendMessage(question)}
                  disabled={
                    phase !== 'idle' || dataStatus !== 'ready'
                  }
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <form
            className="hero-chat__form"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <input
              aria-label="Ask the assistant"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                dataStatus === 'loading'
                  ? 'Loading projects...'
                  : 'Ask about projects or skills...'
              }
              maxLength={500}
              disabled={
                phase !== 'idle' || dataStatus !== 'ready'
              }
            />

            <button
              type="submit"
              disabled={
                phase !== 'idle' ||
                dataStatus !== 'ready' ||
                !input.trim()
              }
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>
        </motion.div>
      </motion.div>
    </motion.section>
  );
}