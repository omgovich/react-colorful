import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Story } from "./components/Story";
import { stories, StoryDef } from "./stories";

// An unknown or empty hash (an old link, a typo) opens the first story
const storyFromHash = (): StoryDef =>
  stories.find((story) => `#${story.id}` === window.location.hash) || stories[0];

const groups = stories.reduce<Record<string, StoryDef[]>>((acc, story) => {
  (acc[story.group] = acc[story.group] || []).push(story);
  return acc;
}, {});

const Playground = () => {
  const [story, setStory] = useState(storyFromHash);

  useEffect(() => {
    const handleHashChange = () => setStory(storyFromHash());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <div className="playground">
      <nav>
        {Object.entries(groups).map(([group, items]) => (
          <section key={group}>
            <h2>{group}</h2>
            {items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={item.id === story.id ? "page" : undefined}
              >
                {item.title}
              </a>
            ))}
          </section>
        ))}
      </nav>
      <main>
        {/* Replaces the sidebar on narrow screens (see the media query in index.html) */}
        <select
          className="story-select"
          aria-label="Story"
          value={story.id}
          onChange={(event) => (window.location.hash = event.target.value)}
        >
          {Object.entries(groups).map(([group, items]) => (
            <optgroup key={group} label={group}>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {/* A new story starts from scratch: its own color, counters and switches */}
        <Story key={story.id} story={story} />
      </main>
    </div>
  );
};

createRoot(document.getElementById("root") as HTMLElement).render(<Playground />);
