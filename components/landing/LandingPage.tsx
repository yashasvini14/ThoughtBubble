"use client";

import React from "react";
import "./landing.css";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { TrustedBy } from "./TrustedBy";
import { LandingShowcase } from "./LandingShowcase";

export function LandingPage() {
  return (
    <div className="tb-landing">
      <Navbar />
      <main>
        <HeroSection />
        <TrustedBy />
        <LandingShowcase />
      </main>
    </div>
  );
}
