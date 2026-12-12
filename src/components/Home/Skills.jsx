import React from "react";
import { motion as Motion, useReducedMotion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
    Layout,
    Server,
    Database,
    GitBranch,
    Cloud,
    Sparkles,
} from "lucide-react";

const Skills = () => {
    const [ref, inView] = useInView({
        threshold: 0.08,
        triggerOnce: true,
    });

    const reduceMotion = useReducedMotion();

    const skillCategories = [
        {
            title: "Frontend Development",
            icon: Layout,
            skills: [
                "HTML5",
                "CSS3",
                "JavaScript",
                "Tailwind CSS",
                "React.js",
                "Redux",
                "Next.js",
                "TypeScript",
            ],
            color: "from-blue-500 to-cyan-500",
        },
        {
            title: "Backend Development",
            icon: Server,
            skills: [
                "Node.js",
                "Express.js",
                "NestJS",
                "RESTful APIs",
                "Prisma ORM",
            ],
            color: "from-green-500 to-emerald-500",
        },
        {
            title: "Database",
            icon: Database,
            skills: ["MongoDB", "PostgreSQL"],
            color: "from-indigo-500 to-purple-500",
        },
        {
            title: "Tools & Version Control",
            icon: GitBranch,
            skills: ["Git", "GitHub", "VS Code"],
            color: "from-orange-500 to-amber-500",
        },
        {
            title: "Deployment & Hosting",
            icon: Cloud,
            skills: [
                "Firebase Hosting",
                "Vercel",
                "Netlify",
                "Render",
                "Hostinger",
            ],
            color: "from-teal-500 to-blue-500",
        },
        {
            title: "Other Technologies & Integrations",
            icon: Sparkles,
            skills: [
                "Firebase Auth",
                "JWT",
                "Socket.io",
                "Framer Motion",
                "Stripe Payments",
                "Cloudinary",
                "External APIs",
            ],
            color: "from-pink-500 to-rose-500",
        },
    ];

    /*
    ========================================
    HEADER ANIMATION
    ========================================
    */

    const headerVariants = {
        hidden: {},
        visible: {
            transition: {
                staggerChildren: reduceMotion ? 0 : 0.12,
            },
        },
    };

    const headerItemVariants = {
        hidden: {
            opacity: 0,
            y: reduceMotion ? 0 : 25,
        },

        visible: {
            opacity: 1,
            y: 0,

            transition: {
                duration: reduceMotion ? 0 : 0.7,
                ease: "easeOut",
            },
        },
    };

    /*
    ========================================
    SKILL TAG ANIMATION
    ========================================
    */

    const tagVariants = {
        hidden: {
            opacity: 0,
            y: reduceMotion ? 0 : 12,
            scale: reduceMotion ? 1 : 0.9,
        },

        visible: (index) => ({
            opacity: 1,
            y: 0,
            scale: 1,

            transition: {
                duration: reduceMotion ? 0 : 0.35,
                delay: reduceMotion ? 0 : 0.55 + index * 0.045,
                ease: "easeOut",
            },
        }),
    };

    return (
        <section
            id="skills"
            ref={ref}
            className="
                relative
                overflow-hidden
                py-20
                lg:py-32
                px-4
                md:px-8
                lg:px-14
                bg-gradient-to-br
                from-gray-950/30
                via-transparent
                to-gray-950/30
                border-t
                border-gray-800
            "
        >
            {/* ========================================
                BACKGROUND GLOW 1
            ======================================== */}

            <Motion.div
                aria-hidden="true"
                animate={
                    reduceMotion
                        ? {}
                        : {
                              x: [0, 50, -20, 0],
                              y: [0, 30, -20, 0],
                              scale: [1, 1.15, 0.95, 1],
                          }
                }
                transition={{
                    duration: 12,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="
                    pointer-events-none
                    absolute
                    -top-40
                    left-1/4
                    h-96
                    w-96
                    rounded-full
                    bg-blue-500/10
                    blur-3xl
                "
            />

            {/* ========================================
                BACKGROUND GLOW 2
            ======================================== */}

            <Motion.div
                aria-hidden="true"
                animate={
                    reduceMotion
                        ? {}
                        : {
                              x: [0, -40, 30, 0],
                              y: [0, -30, 20, 0],
                              scale: [1, 0.9, 1.15, 1],
                          }
                }
                transition={{
                    duration: 15,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="
                    pointer-events-none
                    absolute
                    -bottom-40
                    right-0
                    h-96
                    w-96
                    rounded-full
                    bg-cyan-500/10
                    blur-3xl
                "
            />

            {/* ========================================
                CENTER GLOW
            ======================================== */}

            <Motion.div
                aria-hidden="true"
                animate={
                    reduceMotion
                        ? {}
                        : {
                              opacity: [0.15, 0.4, 0.15],
                              scale: [1, 1.25, 1],
                          }
                }
                transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="
                    pointer-events-none
                    absolute
                    top-1/2
                    left-1/2
                    -translate-x-1/2
                    -translate-y-1/2
                    h-72
                    w-72
                    rounded-full
                    bg-purple-500/5
                    blur-3xl
                "
            />

            <div className="relative z-10 w-full max-w-7xl mx-auto">
                {/* ========================================
                    SECTION HEADER
                ======================================== */}

                <Motion.div
                    variants={headerVariants}
                    initial={reduceMotion ? false : "hidden"}
                    animate={inView ? "visible" : "hidden"}
                    className="text-center mb-14"
                >
                    {/* Small Badge */}

                    <Motion.div
                        variants={headerItemVariants}
                        className="
                            inline-flex
                            items-center
                            gap-2
                            px-4
                            py-2
                            mb-5
                            rounded-full
                            bg-gray-800/70
                            border
                            border-gray-700
                            backdrop-blur-md
                        "
                    >
                        <Sparkles
                            size={15}
                            className="text-cyan-400"
                        />

                        <span className="text-xs sm:text-sm font-medium text-gray-300 tracking-wide">
                            My Technology Stack
                        </span>
                    </Motion.div>

                    {/* Heading */}

                    <Motion.h2
                        variants={headerItemVariants}
                        className="
                            text-4xl
                            md:text-5xl
                            lg:text-6xl
                            font-bold
                            mb-5
                        "
                    >
                        <span
                            className="
                                bg-gradient-to-r
                                from-blue-400
                                via-cyan-400
                                to-blue-500
                                bg-clip-text
                                text-transparent
                            "
                        >
                            Technical Skills
                        </span>
                    </Motion.h2>

                    {/* Underline */}

                    <Motion.div
                        variants={{
                            hidden: {
                                opacity: 0,
                                scaleX: reduceMotion ? 1 : 0,
                            },

                            visible: {
                                opacity: 1,
                                scaleX: 1,

                                transition: {
                                    duration: reduceMotion ? 0 : 0.8,
                                    ease: "easeOut",
                                },
                            },
                        }}
                        className="
                            h-1
                            w-28
                            mx-auto
                            rounded-full
                            origin-center
                            bg-gradient-to-r
                            from-blue-500
                            via-cyan-400
                            to-blue-500
                        "
                    />

                    {/* Description */}

                    <Motion.p
                        variants={headerItemVariants}
                        className="
                            text-base
                            md:text-lg
                            text-gray-400
                            max-w-2xl
                            mx-auto
                            mt-6
                            leading-relaxed
                        "
                    >
                        Technologies and tools I work with to create
                        modern, scalable and engaging digital
                        experiences.
                    </Motion.p>
                </Motion.div>

                {/* ========================================
                    SKILLS GRID
                ======================================== */}

                <div
                    className="
                        grid
                        grid-cols-1
                        md:grid-cols-2
                        lg:grid-cols-3
                        gap-7
                    "
                >
                    {skillCategories.map((category, index) => {
                        const Icon = category.icon;

                        return (
                            /*
                            ========================================
                            PERSPECTIVE CONTAINER
                            ========================================
                            */

                            <div
                                key={category.title}
                                className="relative h-full"
                                style={{
                                    perspective: "1400px",
                                }}
                            >
                                {/* Glow */}

                                <div
                                    aria-hidden="true"
                                    className={`
                                        pointer-events-none
                                        absolute
                                        -inset-[2px]
                                        rounded-2xl
                                        bg-gradient-to-br
                                        ${category.color}
                                        opacity-15
                                        blur-xl
                                    `}
                                />

                                {/* ========================================
                                    AUTO SCROLL FLIP CARD
                                ======================================== */}

                                <Motion.div
                                    initial={
                                        reduceMotion
                                            ? {
                                                  opacity: 1,
                                                  rotateY: 0,
                                                  rotateX: 0,
                                                  scale: 1,
                                                  y: 0,
                                              }
                                            : {
                                                  opacity: 0,
                                                  rotateY:
                                                      index % 2 === 0
                                                          ? -160
                                                          : 160,
                                                  rotateX: 12,
                                                  scale: 0.82,
                                                  y: 55,
                                              }
                                    }
                                    whileInView={{
                                        opacity: 1,
                                        rotateY: 0,
                                        rotateX: 0,
                                        scale: 1,
                                        y: 0,
                                    }}
                                    viewport={{
                                        once: true,
                                        amount: 0.2,
                                    }}
                                    transition={{
                                        rotateY: {
                                            type: "spring",
                                            stiffness: 75,
                                            damping: 14,
                                            mass: 0.9,
                                            delay: reduceMotion
                                                ? 0
                                                : index * 0.09,
                                        },

                                        rotateX: {
                                            type: "spring",
                                            stiffness: 90,
                                            damping: 16,
                                            delay: reduceMotion
                                                ? 0
                                                : index * 0.09,
                                        },

                                        scale: {
                                            type: "spring",
                                            stiffness: 100,
                                            damping: 18,
                                            delay: reduceMotion
                                                ? 0
                                                : index * 0.09,
                                        },

                                        y: {
                                            type: "spring",
                                            stiffness: 100,
                                            damping: 18,
                                            delay: reduceMotion
                                                ? 0
                                                : index * 0.09,
                                        },

                                        opacity: {
                                            duration: reduceMotion
                                                ? 0
                                                : 0.45,
                                            delay: reduceMotion
                                                ? 0
                                                : index * 0.09,
                                        },
                                    }}
                                    whileHover={
                                        reduceMotion
                                            ? undefined
                                            : {
                                                  y: -8,
                                                  scale: 1.02,
                                                  rotateX: -3,
                                              }
                                    }
                                    className="
                                        group
                                        relative
                                        h-full
                                        min-h-[300px]
                                    "
                                    style={{
                                        transformStyle: "preserve-3d",
                                    }}
                                >
                                    {/* ========================================
                                        CARD
                                    ======================================== */}

                                    <div
                                        className="
                                            relative
                                            overflow-hidden
                                            h-full
                                            min-h-[300px]
                                            p-6
                                            rounded-2xl
                                            bg-gray-900/80
                                            backdrop-blur-xl
                                            border
                                            border-gray-700/80
                                            group-hover:border-gray-500
                                            shadow-2xl
                                            transition-colors
                                            duration-300
                                        "
                                        style={{
                                            backfaceVisibility: "hidden",
                                            WebkitBackfaceVisibility:
                                                "hidden",
                                        }}
                                    >
                                        {/* Top Gradient Border */}

                                        <div
                                            aria-hidden="true"
                                            className={`
                                                absolute
                                                top-0
                                                left-0
                                                h-[1px]
                                                w-full
                                                bg-gradient-to-r
                                                from-transparent
                                                ${category.color}
                                                to-transparent
                                                opacity-80
                                            `}
                                        />

                                        {/* Background Corner Glow */}

                                        <Motion.div
                                            aria-hidden="true"
                                            animate={
                                                reduceMotion
                                                    ? {}
                                                    : {
                                                          scale: [
                                                              1,
                                                              1.2,
                                                              1,
                                                          ],
                                                          opacity: [
                                                              0.08,
                                                              0.16,
                                                              0.08,
                                                          ],
                                                      }
                                            }
                                            transition={{
                                                duration: 5,
                                                repeat: Infinity,
                                                ease: "easeInOut",
                                            }}
                                            className={`
                                                pointer-events-none
                                                absolute
                                                -top-20
                                                -right-20
                                                h-48
                                                w-48
                                                rounded-full
                                                bg-gradient-to-br
                                                ${category.color}
                                                blur-3xl
                                            `}
                                        />

                                        {/* ========================================
                                            ICON
                                        ======================================== */}

                                        <Motion.div
                                            initial={
                                                reduceMotion
                                                    ? false
                                                    : {
                                                          rotateY:
                                                              -180,
                                                          scale: 0.7,
                                                      }
                                            }
                                            whileInView={{
                                                rotateY: 0,
                                                scale: 1,
                                            }}
                                            viewport={{
                                                once: true,
                                                amount: 0.5,
                                            }}
                                            transition={{
                                                type: "spring",
                                                stiffness: 110,
                                                damping: 14,
                                                delay: reduceMotion
                                                    ? 0
                                                    : 0.25 +
                                                      index * 0.09,
                                            }}
                                            whileHover={
                                                reduceMotion
                                                    ? undefined
                                                    : {
                                                          rotateY:
                                                              180,
                                                          rotateZ: 7,
                                                          scale: 1.1,
                                                      }
                                            }
                                            className={`
                                                relative
                                                z-10
                                                w-14
                                                h-14
                                                rounded-xl
                                                flex
                                                items-center
                                                justify-center
                                                mb-5
                                                bg-gradient-to-br
                                                ${category.color}
                                                shadow-lg
                                            `}
                                            style={{
                                                transformStyle:
                                                    "preserve-3d",
                                            }}
                                        >
                                            <Icon
                                                className="text-white"
                                                size={27}
                                            />
                                        </Motion.div>

                                        {/* ========================================
                                            TITLE
                                        ======================================== */}

                                        <Motion.h3
                                            initial={
                                                reduceMotion
                                                    ? false
                                                    : {
                                                          opacity: 0,
                                                          x: -20,
                                                      }
                                            }
                                            whileInView={{
                                                opacity: 1,
                                                x: 0,
                                            }}
                                            viewport={{
                                                once: true,
                                            }}
                                            transition={{
                                                duration: reduceMotion
                                                    ? 0
                                                    : 0.5,
                                                delay: reduceMotion
                                                    ? 0
                                                    : 0.35 +
                                                      index * 0.09,
                                            }}
                                            className="
                                                relative
                                                z-10
                                                text-xl
                                                md:text-2xl
                                                font-bold
                                                text-white
                                                mb-5
                                                leading-tight
                                            "
                                        >
                                            {category.title}
                                        </Motion.h3>

                                        {/* ========================================
                                            SKILLS TAGS
                                        ======================================== */}

                                        <div
                                            className="
                                                relative
                                                z-10
                                                flex
                                                flex-wrap
                                                gap-2
                                            "
                                        >
                                            {category.skills.map(
                                                (
                                                    skill,
                                                    skillIndex
                                                ) => (
                                                    <Motion.span
                                                        key={skill}
                                                        custom={
                                                            skillIndex
                                                        }
                                                        variants={
                                                            tagVariants
                                                        }
                                                        initial={
                                                            reduceMotion
                                                                ? false
                                                                : "hidden"
                                                        }
                                                        whileInView="visible"
                                                        viewport={{
                                                            once: true,
                                                        }}
                                                        whileHover={
                                                            reduceMotion
                                                                ? undefined
                                                                : {
                                                                      y: -3,
                                                                      scale: 1.06,
                                                                  }
                                                        }
                                                        transition={{
                                                            type: "spring",
                                                            stiffness: 300,
                                                            damping: 18,
                                                        }}
                                                        className="
                                                            px-3
                                                            py-1.5
                                                            rounded-lg
                                                            bg-gray-800/80
                                                            text-gray-300
                                                            text-sm
                                                            font-medium
                                                            border
                                                            border-gray-700
                                                            hover:border-gray-500
                                                            hover:text-white
                                                            transition-colors
                                                            duration-200
                                                        "
                                                    >
                                                        {skill}
                                                    </Motion.span>
                                                )
                                            )}
                                        </div>

                                        {/* ========================================
                                            BOTTOM LIGHT
                                        ======================================== */}

                                        <div
                                            aria-hidden="true"
                                            className={`
                                                absolute
                                                bottom-0
                                                left-1/2
                                                -translate-x-1/2
                                                w-2/3
                                                h-[1px]
                                                bg-gradient-to-r
                                                from-transparent
                                                ${category.color}
                                                to-transparent
                                                opacity-0
                                                group-hover:opacity-60
                                                transition-opacity
                                                duration-500
                                            `}
                                        />
                                    </div>
                                </Motion.div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Skills;