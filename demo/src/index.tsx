import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Story } from "./components/Story";
import { stories, StoryDef } from "./stories";
import "./playground.css";

// An unknown or empty hash (an old link, a typo) opens the first story
const storyFromHash = (): StoryDef =>
  stories.find((story) => `#${story.id}` === window.location.hash) || stories[0];

const groups = stories.reduce<Record<string, StoryDef[]>>((acc, story) => {
  (acc[story.group] = acc[story.group] || []).push(story);
  return acc;
}, {});

const Playground = () => {
  const [story, setStory] = useState(storyFromHash);
  // The story list is a sidebar on wide screens and a full-screen menu on phones
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleHashChange = () => {
      setStory(storyFromHash());
      setMenuOpen(false);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const index = stories.indexOf(story);
  const prev = stories[(index - 1 + stories.length) % stories.length];
  const next = stories[(index + 1) % stories.length];

  return (
    <div className="playground">
      <header className="topbar">
        <button
          className="icon-button"
          aria-label={menuOpen ? "Close the story list" : "Open the story list"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
        <span className="topbar-title">
          <small>{story.group}</small>
          {story.title}
        </span>
        <a className="icon-button" href={`#${prev.id}`} aria-label={`Previous: ${prev.title}`}>
          ‹
        </a>
        <a className="icon-button" href={`#${next.id}`} aria-label={`Next: ${next.title}`}>
          ›
        </a>
      </header>

      <nav className={menuOpen ? "open" : undefined}>
        {Object.entries(groups).map(([group, items]) => (
          <section key={group}>
            <h2>{group}</h2>
            {items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={item.id === story.id ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.title}
              </a>
            ))}
          </section>
        ))}
      </nav>

      <main>
        {/* A new story starts from scratch: its own color, counters and switches */}
        <Story key={story.id} story={story} />
      </main>
    </div>
  );
};

// `npm run start-demo:preact`: say so in the tab, to tell the two playgrounds apart
if (import.meta.env.MODE === "preact") document.title += " (Preact)";

createRoot(document.getElementById("root") as HTMLElement).render(<Playground />);
