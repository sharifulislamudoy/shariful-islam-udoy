import React from 'react';
import { motion } from 'framer-motion';
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';

const LoadingSpinner = () => {
    return (
        <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="fixed inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900 flex justify-center items-center z-50"
        >
            <div className="relative w-full h-full flex justify-center items-center ">
                {/* Left Arrow - বাম দিক থেকে আসবে */}
                <motion.div
                    initial={{ x: "-100vw", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{
                        duration: 1.5,
                        ease: "easeOut",
                        delay: 0.2
                    }}
                    className="absolute lg:hidden text-6xl md:text-8xl text-blue-500 drop-shadow-lg z-20"
                    style={{ 
                        textShadow: '0 0 15px #3b82f6, 0 0 30px #3b82f6',
                        left: '30%'
                    }}
                >
                    <IoIosArrowBack />
                </motion.div>
                <motion.div
                    initial={{ x: "-100vw", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{
                        duration: 1.5,
                        ease: "easeOut",
                        delay: 0.2
                    }}
                    className="absolute hidden lg:flex text-6xl md:text-8xl text-blue-500 drop-shadow-lg z-20"
                    style={{ 
                        textShadow: '0 0 15px #3b82f6, 0 0 30px #3b82f6',
                        left: '40%'
                    }}
                >
                    <IoIosArrowBack />
                </motion.div>

                {/* Right Arrow - ডান দিক থেকে আসবে */}
                <motion.div
                    initial={{ x: "100vw", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{
                        duration: 1.5,
                        ease: "easeOut",
                        delay: 0.2
                    }}
                    className="absolute hidden lg:flex text-6xl md:text-8xl text-blue-500 drop-shadow-lg z-20"
                    style={{ 
                        textShadow: '0 0 15px #3b82f6, 0 0 30px #3b82f6',
                        right: '40%'
                    }}
                >
                    <IoIosArrowForward />
                </motion.div>
                <motion.div
                    initial={{ x: "100vw", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{
                        duration: 1.5,
                        ease: "easeOut",
                        delay: 0.2
                    }}
                    className="absolute lg:hidden text-6xl md:text-8xl text-blue-500 drop-shadow-lg z-20"
                    style={{ 
                        textShadow: '0 0 15px #3b82f6, 0 0 30px #3b82f6',
                        right: '30%'
                    }}
                >
                    <IoIosArrowForward />
                </motion.div>

                {/* Divider */}
                <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "100vh" }}
                    transition={{
                        duration: 1.5,
                        ease: "easeInOut",
                        delay: 1.8
                    }}
                    className="absolute w-2 bg-gradient-to-b from-blue-500 to-blue-400 rounded shadow-lg z-10"
                    style={{
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%) rotate(20deg)',
                        transformOrigin: 'center',
                        boxShadow: '0 0 10px #3b82f6, 0 0 20px #3b82f6'
                    }}
                />
                {/* Name reveal + loading line */}
                <div className="absolute bottom-[12%] left-1/2 z-30 flex w-[min(90vw,520px)] -translate-x-1/2 flex-col items-center rounded-2xl border border-blue-500/15 bg-black/75 px-6 py-5 text-center shadow-[0_0_40px_rgba(0,0,0,0.8)] backdrop-blur-md">
                    <motion.h1
                        initial={{ opacity: 0, letterSpacing: '0.6em', filter: 'blur(10px)' }}
                        animate={{ opacity: 1, letterSpacing: '0.22em', filter: 'blur(0px)' }}
                        transition={{ duration: 1.3, ease: 'easeOut', delay: 1.4 }}
                        className="bg-gradient-to-r from-blue-400 via-cyan-300 to-blue-400 bg-clip-text text-lg font-bold uppercase text-transparent md:text-2xl"
                    >
                        Shariful Islam Udoy
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 2.1 }}
                        className="mt-2 font-mono text-xs tracking-[0.3em] text-slate-400 md:text-sm"
                    >
                        FULL STACK DEVELOPER
                    </motion.p>
                    <div className="mt-6 h-[2px] w-40 overflow-hidden rounded-full bg-slate-800 md:w-56">
                        <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 3.1, ease: [0.65, 0, 0.35, 1], delay: 0.2 }}
                            className="h-full origin-left bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_10px_#22d3ee]"
                        />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default LoadingSpinner;