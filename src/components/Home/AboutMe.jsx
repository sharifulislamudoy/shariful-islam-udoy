import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
    Code,
    Database,
    Server,
    Palette,
    Globe,
    Smartphone,
    Award,
    Clock,
    MapPin,
    GraduationCap,
    Mail,
    Phone
} from 'lucide-react';

const AboutMe = () => {
    const [ref, inView] = useInView({
        threshold: 0.1,
        triggerOnce: true
    });

    const skills = [
        { name: 'Frontend', technologies: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS'], icon: Palette },
        { name: 'Backend', technologies: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs'], icon: Server },
        { name: 'Tools', technologies: ['Git', 'Docker', 'VS Code', 'Postman'], icon: Code }
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.6,
                ease: "easeOut"
            }
        }
    };

    // Circle drawing animation values
    const radius = 158; // Matches w-80 (320px) minus stroke width
    const circumference = 2 * Math.PI * radius;

    // Animation for floating elements (delayed until after circle drawing)
    const floatItemVariants = {
        hidden: { opacity: 0, scale: 0.5 },
        visible: (custom) => ({
            opacity: 1,
            scale: 1,
            transition: {
                delay: custom || 0,
                duration: 0.6,
                ease: "easeOut"
            }
        })
    };

    return (
        <motion.section
            id="about"
            ref={ref}
            initial="hidden"
            animate={inView ? "visible" : "hidden"}
            variants={containerVariants}
            className="py-35 bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30 relative"
            style={{ boxShadow: '0 -20px 60px rgba(0,0,0,0.8)' }}
        >
            <div className="site-container">
                {/* Section Header */}
                <motion.div
                    variants={itemVariants}
                    className="text-center mb-16"
                >
                    <motion.h2
                        initial={{ opacity: 0, y: 30 }}
                        animate={inView ? { opacity: 1, y: 0 } : {}}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        className="text-4xl md:text-5xl font-bold mb-4"
                    >
                        <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                            About Me
                        </span>
                    </motion.h2>
                    <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={inView ? { opacity: 1, width: 100 } : {}}
                        transition={{ duration: 0.8, delay: 0.5 }}
                        className="h-1 bg-gradient-to-r from-blue-500 to-cyan-500 mx-auto rounded-full w-24"
                    />
                </motion.div>

                <div className="flex flex-col lg:flex-row gap-12 items-center">
                    {/* Left Side - Image with Clock Reveal */}
                    <motion.div
                        className="lg:w-2/5 flex justify-center"
                        variants={itemVariants}
                    >
                        <div className="relative">
                            {/* Main Image Container (no border, replaced by SVG stroke) */}
                            <div className="relative z-10 w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden shadow-2xl">
                                {/* Image (initially hidden, fades in after circle starts drawing) */}
                                <motion.img
                                    src="/udoy-image.jpg"
                                    alt="Shariful Islam Udoy"
                                    className="w-full h-full object-cover"
                                    initial={{ opacity: 0 }}
                                    animate={inView ? { opacity: 1 } : { opacity: 0 }}
                                    transition={{ delay: 0.8, duration: 0.8 }}
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.nextSibling.style.display = 'block';
                                    }}
                                />
                                {/* Fallback placeholder */}
                                <div className="w-full h-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center hidden">
                                    <div className="text-white text-center">
                                        <div className="text-4xl font-bold mb-2">SU</div>
                                        <div className="text-sm">Shariful Islam Udoy</div>
                                    </div>
                                </div>

                                {/* SVG Circle Overlay for Clockwise Drawing */}
                                <svg
                                    className="absolute inset-0 w-full h-full"
                                    viewBox="0 0 320 320"
                                >
                                    <defs>
                                        <linearGradient id="clockGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor="#3b82f6" /> {/* blue-500 */}
                                            <stop offset="100%" stopColor="#06b6d4" /> {/* cyan-500 */}
                                        </linearGradient>
                                    </defs>
                                    <circle
                                        cx="160"
                                        cy="160"
                                        r={radius}
                                        fill="none"
                                        stroke="url(#clockGradient)"
                                        strokeWidth="4"
                                        strokeLinecap="round"
                                        // Start drawing from 12 o'clock (rotate -90deg)
                                        transform="rotate(-90 160 160)"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={inView ? 0 : circumference}
                                        style={{
                                            transition: 'stroke-dashoffset 1.5s ease-in-out 0.2s'
                                        }}
                                    />
                                </svg>
                            </div>

                            {/* Floating Elements (delayed animation) */}
                            <motion.div
                                custom={1.5}
                                variants={floatItemVariants}
                                initial="hidden"
                                animate={inView ? "visible" : "hidden"}
                                className="absolute -top-4 -right-4 bg-blue-500 rounded-lg p-4 shadow-lg z-20"
                            >
                                <Code className="text-white" size={20} />
                            </motion.div>

                            <motion.div
                                custom={1.8}
                                variants={floatItemVariants}
                                initial="hidden"
                                animate={inView ? "visible" : "hidden"}
                                className="absolute -bottom-4 -left-4 bg-cyan-500 rounded-lg p-4 shadow-lg z-20"
                            >
                                <Database className="text-white" size={20} />
                            </motion.div>
                        </div>


                    </motion.div>

                    {/* Right Side - Content (unchanged) */}
                    <motion.div
                        variants={containerVariants}
                        className="lg:w-3/5"
                    >
                        {/* Introduction */}
                        <motion.div variants={itemVariants}>
                            <motion.h3
                                initial={{ opacity: 0, x: 30 }}
                                animate={inView ? { opacity: 1, x: 0 } : {}}
                                transition={{ duration: 0.6, delay: 0.3 }}
                                className="text-2xl md:text-3xl font-bold text-white mb-4"
                            >
                                Full Stack Developer & Problem Solver
                            </motion.h3>

                            <motion.p
                                initial={{ opacity: 0, x: 30 }}
                                animate={inView ? { opacity: 1, x: 0 } : {}}
                                transition={{ duration: 0.6, delay: 0.4 }}
                                className="text-lg text-gray-300 leading-relaxed mb-4"
                            >
                                Hello! I'm <span className="text-blue-400 font-semibold">Shariful Islam Udoy</span>,
                                a passionate Full Stack Developer with 2+ years of experience crafting digital solutions
                                that make a difference. I specialize in the MERN stack and modern web technologies.
                            </motion.p>

                            <motion.p
                                initial={{ opacity: 0, x: 30 }}
                                animate={inView ? { opacity: 1, x: 0 } : {}}
                                transition={{ duration: 0.6, delay: 0.5 }}
                                className="text-lg text-gray-300 leading-relaxed"
                            >
                                Currently pursuing my BSc in Mathematics at Dhaka College, I bring analytical thinking
                                and problem-solving skills to every project. I believe in writing clean, efficient code
                                and creating user experiences that are both beautiful and functional.
                            </motion.p>
                        </motion.div>

                        {/* Personal Info */}
                        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center gap-4 text-gray-300"
                            >
                                <MapPin className="text-blue-400" size={20} />
                                <span>Bangladesh</span>
                            </motion.div>

                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center gap-4 text-gray-300"
                            >
                                <GraduationCap className="text-cyan-400" size={20} />
                                <span>BSc Mathematics - Dhaka College</span>
                            </motion.div>

                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center gap-4 text-gray-300"
                            >
                                <Mail className="text-blue-400" size={20} />
                                <span>sharifulislamudoy56@gmail.com</span>
                            </motion.div>

                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center gap-4 text-gray-300"
                            >
                                <Phone className="text-cyan-400" size={20} />
                                <span>+880 19953 22033</span>
                            </motion.div>
                        </motion.div>
                    </motion.div>
                </div>
            </div>
        </motion.section>
    );
};

export default AboutMe;