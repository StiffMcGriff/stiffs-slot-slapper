"use client";

import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { useEffect } from "react";
import "./App.css";

export default function HeroLogo() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  useEffect(() => {
    const handleMove = (e) => {
      // Normalize to -0.5 to 0.5 range
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
    };

    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, [mouseX, mouseY]);

  // Smooth parallax with spring physics
  const springConfig = { stiffness: 150, damping: 15 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);

  return (
    <section className="hero-section">
      {/* SMOKE LAYER - Animated background */}
      <div className="smoke-layer" aria-hidden="true">
        <div className="smoke-cloud smoke-cloud-1"></div>
        <div className="smoke-cloud smoke-cloud-2"></div>
        <div className="smoke-cloud smoke-cloud-3"></div>
      </div>

      {/* AMBIENT GLOW */}
      <div className="ambient-glow" aria-hidden="true"></div>

      {/* LOGO CONTAINER WITH PARALLAX */}
      <motion.div
        className="logo-container"
        style={{ rotateX, rotateY }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      >
        {/* MAIN LOGO */}
        <div className="logo-wrapper">
<img
            src="../../assets/hero.png"
            alt="Stiff McGriff"
            className="hero-logo"
          />

          {/* STUDIO FLICKER overlay */}
          <div className="studio-flicker" aria-hidden="true"></div>

          {/* LIGHT SWEEP */}
          <motion.div
            className="light-sweep"
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "linear",
              repeatDelay: 3,
            }}
            aria-hidden="true"
          />

          {/* GLOW PULSE */}
          <motion.div
            className="glow-pulse"
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            aria-hidden="true"
          />
        </div>
      </motion.div>

      {/* SUBTITLE */}
      <motion.p
        className="hero-subtitle"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.8 }}
      >
        AI Orchestrator &amp; Arrangement Workflow
      </motion.p>

      {/* CTA BUTTONS */}
      <motion.div
        className="hero-cta"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        <button className="cta-primary">Enter Studio</button>
        <button className="cta-secondary">Load Session</button>
      </motion.div>
    </section>
  );
}
