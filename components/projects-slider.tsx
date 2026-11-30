"use client";

import SeekableVideo from "./seekable-video";

import { useState, useRef, useMemo, useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { projectsData, type ProjectItem } from "../data/projects-data";
import TechBadge from "./tech-badge";

type CategoryFilter =
  | "All"
  | "Mobile & AR"
  | "Web & Systems"
  | "Games & Animation"
  | "IoT & Hardware";

function ProjectSlideMedia({
  project,
  firstImage,
}: {
  project: ProjectItem;
  firstImage: string | null;
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!project.video || videoFailed) return;
    const el = wrapRef.current;
    if (!el || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!videoRef.current) return;
          if (entry.isIntersecting) {
            videoRef.current.play().catch(() => {});
          } else {
            videoRef.current.pause();
          }
        });
      },
      {
        threshold: 0.25,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [project.video, videoFailed]);

  if (project.video && !videoFailed) {
    const encodedVideoSrc = encodeURI(project.video);
    const encodedPoster = firstImage ? encodeURI(firstImage) : undefined;

    return (
      <div
        ref={wrapRef}
        className="project-slide-video-wrap"
        onMouseEnter={() => {
          if (videoRef.current && videoRef.current.paused) {
            videoRef.current.play().catch(() => {});
          }
        }}
        onMouseLeave={() => {
          // Keep playing if still on screen
        }}
      >
        <SeekableVideo
          ref={videoRef}
          src={encodedVideoSrc}
          poster={encodedPoster}
          controls
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="project-slide-video"
          title={`${project.title} video demo`}
        >
          Your browser does not support the video tag.
        </SeekableVideo>
        <div className="video-live-badge" style={{ pointerEvents: "none" }}>
          <span className="live-dot" />
          <span>DEMO VIDEO</span>
        </div>
      </div>
    );
  }

  if (firstImage) {
    return (
      <Link
        href={`/projects#project-${project.id}`}
        className="project-slide-img-wrap"
        style={{ display: "block" }}
        title={`View ${project.title} details`}
      >
        <Image
          src={encodeURI(firstImage)}
          alt={`${project.title} preview`}
          fill
          sizes="(max-width: 768px) 100vw, 560px"
          className="project-slide-img"
          unoptimized
        />
        <div className="video-live-badge project-preview-badge" style={{ pointerEvents: "none" }}>
          <span>PROJECT PREVIEW</span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/projects#project-${project.id}`}
      className="project-slide-fallback"
      style={{ textDecoration: "none", color: "inherit" }}
      title={`View ${project.title} details`}
    >
      <div className="fallback-emblem-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="36" height="36">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      </div>
      <span className="fallback-project-title">{project.title}</span>
      <span className="fallback-notice">Desktop / Web System</span>
    </Link>
  );
}

export default function ProjectsSlider() {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const categories: CategoryFilter[] = [
    "All",
    "Mobile & AR",
    "Web & Systems",
    "Games & Animation",
    "IoT & Hardware",
  ];

  const filtered = useMemo(() => {
    let list = [...projectsData];
    if (activeCategory !== "All") {
      list = list.filter((p) => p.category === activeCategory);
    }
    list.sort((a, b) => a.featuredIndex - b.featuredIndex);
    return list;
  }, [activeCategory]);

  const cloneCount = filtered.length > 1 ? Math.min(2, filtered.length) : 0;
  const slides = cloneCount
    ? [...filtered.slice(-cloneCount), ...filtered, ...filtered.slice(0, cloneCount)]
    : filtered;

  useLayoutEffect(() => {
    const track = scrollContainerRef.current;
    if (!track) return;
    const positionAtStart = () => {
      const cards = track.children;
      if (!cards.length) return;
      const first = cards[0] as HTMLElement;
      const start = cards[cloneCount] as HTMLElement;
      track.scrollTo({ left: start.offsetLeft - first.offsetLeft, behavior: "instant" });
    };
    positionAtStart();
    const resize = new ResizeObserver(positionAtStart);
    resize.observe(track);
    let timer: ReturnType<typeof setTimeout>;
    const normalize = () => {
      if (!cloneCount || track.children.length < 2) return;
      const first = track.children[0] as HTMLElement;
      const second = track.children[1] as HTMLElement;
      const step = second.offsetLeft - first.offsetLeft;
      const start = cloneCount * step;
      const cycle = filtered.length * step;
      if (track.scrollLeft < start - step / 2) {
        track.scrollTo({ left: track.scrollLeft + cycle, behavior: "instant" });
      } else if (track.scrollLeft >= start + cycle - step / 2) {
        track.scrollTo({ left: track.scrollLeft - cycle, behavior: "instant" });
      }
    };
    const onScroll = () => { clearTimeout(timer); timer = setTimeout(normalize, 140); };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); resize.disconnect(); track.removeEventListener("scroll", onScroll); };
  }, [filtered, cloneCount]);

  function scroll(direction: "left" | "right") {
    const track = scrollContainerRef.current;
    if (!track || filtered.length < 2 || track.children.length < 2) return;
    const first = track.children[0] as HTMLElement;
    const second = track.children[1] as HTMLElement;
    const step = second.offsetLeft - first.offsetLeft;
    track.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div className="projects-slider-section">
      {/* ── Top Header Controls with Category Pills & Arrows (identical pattern to Certifications) ── */}
      <div className="cert-gallery-header projects-slider-header" data-scroll-reveal>
        <div className="cert-gallery-intro">
          <p className="editorial-eyebrow">
            <span className="editorial-eyebrow-dot" aria-hidden="true" />
            INTERACTIVE PROJECT CAROUSEL
          </p>
          <h2 className="editorial-title">
            <span className="heading-highlight">Applications &amp; experiments,</span>
            <br />
            <span className="text-muted">built across college and self-study.</span>
          </h2>
          <p className="cert-gallery-subtitle">
            Browse video demos, stack, and roles across every college project. Use the arrows to explore.
          </p>
        </div>

        <div className="cert-gallery-actions">
          {/* Category Filter Tabs */}
          <div className="cert-filter-pills" role="tablist" aria-label="Project categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cert-pill-btn${activeCategory === cat ? " active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Top-Right Arrow Buttons */}
          <div className="cert-carousel-nav" aria-label="Projects carousel navigation">
            <button
              type="button"
              className="cert-nav-arrow"
              onClick={(e) => { e.currentTarget.blur(); scroll("left"); }}
              aria-label="Previous project"
            >
              ←
            </button>
            <button
              type="button"
              className="cert-nav-arrow"
              onClick={(e) => { e.currentTarget.blur(); scroll("right"); }}
              aria-label="Next project"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* ── Sliding Track with Floating Side Arrows ── */}
      <div className="cert-carousel-wrapper" data-scroll-reveal>
        <button
          type="button"
          className="cert-side-arrow cert-side-arrow-left"
          onClick={(e) => { e.currentTarget.blur(); scroll("left"); }}
          aria-label="Previous project"
        >
          ‹
        </button>

        <div
          ref={scrollContainerRef}
          className="cert-carousel-scroll projects-slider-scroll"
          tabIndex={0}
          aria-label="Projects sliding track"
        >
          {slides.map((project: ProjectItem, index) => {
            const logicalIndex = (index - cloneCount + filtered.length) % filtered.length;
            const indexStr = String(logicalIndex + 1).padStart(2, "0");
            const isClone = index < cloneCount || index >= cloneCount + filtered.length;
            const firstImage = project.images && project.images.length > 0 ? project.images[0] : null;

            return (
              <article
                key={`${project.id}-${index}`}
                aria-hidden={isClone || undefined}
                inert={isClone || undefined}
                className={`project-slide-card scroll-reveal${isClone ? " project-slide-clone" : ""}`}
                data-scroll-reveal
                data-reveal-delay={(index % 4) * 80}
              >
                {/* Header: Category Badge + Index Number */}
                <div className="cert-card-topbar">
                  <span className="cert-card-badge">
                    {project.category}
                  </span>
                  <span className="cert-card-index">{indexStr} / {String(filtered.length).padStart(2, "0")}</span>
                </div>

                {/* Media Showcase: Video Demo (with poster & fallback) or First Project Picture Preview */}
                <div className="project-slide-media-box">
                  <ProjectSlideMedia project={project} firstImage={firstImage} />
                </div>

                {/* Card Title & Type */}
                <div className="project-slide-info">
                  <h3 className="project-slide-title">
                    <Link
                      href={`/projects#project-${project.id}`}
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      {project.title}
                    </Link>
                  </h3>
                  <p className="project-slide-type">{project.type}</p>

                  {/* Short Description */}
                  <p className="project-slide-desc">{project.paragraphs[0]}</p>

                  {/* Role & Context Row */}
                  <div className="project-slide-meta-row">
                    <span className="meta-tag"><strong>Role:</strong> {project.role}</span>
                    {project.period && <span className="meta-tag"><strong>Context:</strong> {project.period}</span>}
                  </div>

                  {/* Tech Stack Pills */}
                  <div className="project-slide-tags">
                    {project.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/skills?skill=${encodeURIComponent(tag === "React.js" ? "React" : tag)}#skills`}
                        className="project-tech-link"
                        style={{ textDecoration: "none", color: "inherit" }}
                        title={`See all projects using ${tag}`}
                      >
                        <TechBadge name={tag} />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Link to Full Directory */}
                <div className="cert-card-footer">
                  <Link
                    href={`/projects#project-${project.id}`}
                    className="cert-card-link-btn"
                  >
                    <span>View in projects directory</span>
                    <span aria-hidden="true" className="cert-link-arrow">→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          className="cert-side-arrow cert-side-arrow-right"
          onClick={(e) => { e.currentTarget.blur(); scroll("right"); }}
          aria-label="Next project"
        >
          ›
        </button>
      </div>
    </div>
  );
}
