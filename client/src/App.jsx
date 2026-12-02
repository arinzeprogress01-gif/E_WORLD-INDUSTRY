import { useMemo, useState, useRef } from "react";
import "./App.css";

const districts = [
  { id: "discover", icon: "◈", name: "Discover", detail: "Explore what's possible", color: "violet" },
  { id: "learning", icon: "⌘", name: "Learning", detail: "Build your next skill", color: "blue" },
  { id: "entertainment", icon: "▷", name: "Entertainment", detail: "Watch, listen, experience", color: "pink" },
  { id: "social", icon: "◎", name: "Social", detail: "People and communities", color: "orange" },
  { id: "careers", icon: "↗", name: "Careers & Gigs", detail: "Find your next opportunity", color: "green" },
  { id: "market", icon: "◇", name: "Marketplace", detail: "Explore things worth having", color: "gold" },
];

const initialCards = [
  {
    id: 1,
    type: "YOUR NEXT CHAPTER",
    title: "The world is bigger than your routine.",
    description: "Discover experiences, ideas and opportunities beyond your usual horizon.",
    action: "Explore the world",
    icon: "✳",
    className: "feature-card",
  },
  {
    id: 2,
    type: "LEARNING SPACE",
    title: "A skill can change everything.",
    description: "Find something worth learning. Start at your own pace.",
    action: "Enter learning",
    icon: "⌘",
    className: "learning-card",
  },
  {
    id: 3,
    type: "OPEN OPPORTUNITIES",
    title: "Your next opportunity is out there.",
    description: "Explore projects, gigs and ways to put your abilities to work.",
    action: "Find opportunities",
    icon: "↗",
    className: "opportunity-card",
  },
];

const quickLinks = [
  { icon: "◷", label: "Continue exploring" },
  { icon: "✧", label: "Ideas for you" },
  { icon: "⌖", label: "Your saved spaces" },
];
const onboardingSteps = [
  {
    eyebrow: "FIRST, LET'S GET TO KNOW YOUR WORLD",
    title: "Who is entering E-World?",
    description: "Your age group helps us shape a more appropriate experience.",
    type: "single",
    key: "ageGroup",
    options: ["Under 13", "13–17", "18+"],
  },
  {
    eyebrow: "YOUR INTERESTS",
    title: "What draws your attention?",
    description: "Choose the things you'd enjoy discovering. You can change these later.",
    type: "multiple",
    key: "interests",
    options: ["Technology", "Science", "Business", "Art & Design", "Music", "Gaming", "Sports", "Learning", "Entertainment", "Community", "Fashion", "Travel"],
  },
  {
    eyebrow: "YOUR DIRECTION",
    title: "What would you like to do here?",
    description: "Your world should help you move towards things that matter to you.",
    type: "multiple",
    key: "goals",
    options: ["Learn new skills", "Meet people", "Find opportunities", "Build a business", "Create things", "Stay informed", "Relax and explore"],
  },
  {
    eyebrow: "MAKE IT YOURS",
    title: "How should your world feel?",
    description: "Choose the experience that feels most natural to you.",
    type: "single",
    key: "experienceStyle",
    options: ["Calm & minimal", "Creative & expressive", "Dynamic & exploratory", "Focused & productive"],
  },
];

function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    ageGroup: "",
    interests: [],
    goals: [],
    experienceStyle: "",
  });

  const current = onboardingSteps[step];
  const currentValue = answers[current.key];

  const choose = (option) => {
    setAnswers((previous) => {
      if (current.type === "single") {
        return { ...previous, [current.key]: option };
      }

      const selected = previous[current.key];
      const updated = selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option];

      return { ...previous, [current.key]: updated };
    });
  };

  const canContinue = current.type === "single"
    ? Boolean(currentValue)
    : currentValue.length > 0;

  const finish = () => {
    const profile = {
      ...answers,
      createdAt: new Date().toISOString(),
      version: 1,
    };

    localStorage.setItem("eworld-profile", JSON.stringify(profile));
    localStorage.setItem("eworld-onboarding-complete", "true");
    onComplete(profile);
  };

  return (
    <div className="onboarding-backdrop">
      <section className="onboarding-panel">
        <div className="onboarding-top">
          <a className="brand" href="#home">
            <span className="brand-symbol">E</span>
            <span className="brand-name">E-WORLD<span className="brand-period">.</span></span>
          </a>
          <span className="onboarding-counter">STEP {step + 1} / {onboardingSteps.length}</span>
        </div>

        <div className="onboarding-progress">
          {onboardingSteps.map((item, index) => (
            <span
              key={item.key}
              className={index <= step ? "progress-segment complete" : "progress-segment"}
            />
          ))}
        </div>

        <div className="onboarding-content" key={step}>
          <div className="eyebrow">{current.eyebrow}</div>
          <h1>{current.title}</h1>
          <p>{current.description}</p>

          <div className={`onboarding-options ${current.key === "interests" ? "interest-options" : ""}`}>
            {current.options.map((option) => {
              const selected = current.type === "single"
                ? currentValue === option
                : currentValue.includes(option);

              return (
                <button
                  key={option}
                  className={`onboarding-option ${selected ? "chosen" : ""}`}
                  onClick={() => choose(option)}
                  type="button"
                >
                  <span>{option}</span>
                  <span className="option-check">{selected ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="onboarding-bottom">
          <button
            className="onboarding-back"
            onClick={() => setStep((value) => Math.max(0, value - 1))}
            disabled={step === 0}
            type="button"
          >
            ← Back
          </button>

          <button
            className="onboarding-next"
            disabled={!canContinue}
            onClick={() => step === onboardingSteps.length - 1
              ? finish()
              : setStep((value) => value + 1)}
            type="button"
          >
            {step === onboardingSteps.length - 1 ? "Enter my world" : "Continue"} <span>→</span>
          </button>
        </div>

        <div className="onboarding-privacy">
          Your choices stay in this browser in this prototype. You can change your preferences later.
        </div>
      </section>
    </div>
  );
};


const livingSpaceItems = [
  {
    id: "learning",
    title: "Learning Orbit",
    category: "YOUR GROWTH",
    description: "Explore skills, ideas and knowledge.",
    icon: "✳",
    className: "space-learning",
    x: 4,
    y: 7,
  },
  {
    id: "opportunities",
    title: "Open Opportunities",
    category: "YOUR NEXT MOVE",
    description: "Discover projects, gigs and possibilities.",
    icon: "↗",
    className: "space-opportunities",
    x: 54,
    y: 8,
  },
  {
    id: "entertainment",
    title: "Entertainment",
    category: "YOUR DOWNTIME",
    description: "Find something worth experiencing.",
    icon: "◉",
    className: "space-entertainment",
    x: 4,
    y: 53,
  },
  {
    id: "community",
    title: "Community",
    category: "YOUR CONNECTIONS",
    description: "Discover people and shared interests.",
    icon: "⌘",
    className: "space-community",
    x: 54,
    y: 54,
  },
];

function LivingSpace() {
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const [positions, setPositions] = useState(() => {
    try {
      const saved = localStorage.getItem("eworld-living-space");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeItem, setActiveItem] = useState(null);

  const savePositions = (nextPositions) => {
    setPositions(nextPositions);
    localStorage.setItem(
      "eworld-living-space",
      JSON.stringify(nextPositions)
    );
  };

  const startDrag = (event, item) => {
    if (event.button !== 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const itemRect = event.currentTarget.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();

    dragRef.current = {
      id: item.id,
      offsetX: event.clientX - itemRect.left,
      offsetY: event.clientY - itemRect.top,
      canvasRect,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveItem(item.id);
  };

  const moveItem = (event) => {
    if (!dragRef.current || !canvasRef.current) return;

    const { id, offsetX, offsetY } = dragRef.current;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const itemRect = event.currentTarget.getBoundingClientRect();

    const maxX = Math.max(0, canvasRect.width - itemRect.width);
    const maxY = Math.max(0, canvasRect.height - itemRect.height);

    const left = Math.min(
      maxX,
      Math.max(0, event.clientX - canvasRect.left - offsetX)
    );

    const top = Math.min(
      maxY,
      Math.max(0, event.clientY - canvasRect.top - offsetY)
    );

    const next = {
      ...positions,
      [id]: {
        x: (left / canvasRect.width) * 100,
        y: (top / canvasRect.height) * 100,
      },
    };

    setPositions(next);
  };

  const stopDrag = () => {
    if (!dragRef.current) return;

    dragRef.current = null;
    setActiveItem(null);

    setPositions((current) => {
      localStorage.setItem(
        "eworld-living-space",
        JSON.stringify(current)
      );
      return current;
    });
  };

  const resetSpace = () => {
    localStorage.removeItem("eworld-living-space");
    setPositions({});
    setActiveItem(null);
  };

  return (
    <section className="living-space-section">
      <div className="living-space-heading">
        <div>
          <span className="eyebrow">YOUR PERSONAL ENVIRONMENT</span>
          <h2>Your Living Space</h2>
          <p>Move things around. Make this space yours.</p>
        </div>

        <button
          className="space-reset-button"
          onClick={resetSpace}
          type="button"
        >
          Reset layout ↺
        </button>
      </div>

      <div className="living-space-canvas" ref={canvasRef}>
        <div className="space-grid-glow" />

        <div className="space-center-orb">
          <span>EW</span>
        </div>

        {livingSpaceItems.map((item) => {
          const position = positions[item.id] || {
            x: item.x,
            y: item.y,
          };

          return (
            <article
              key={item.id}
              className={`living-space-object ${item.className} ${activeItem === item.id ? "is-dragging" : ""
                }`}
              style={{
                left: `${position.x}%`,
                top: `${position.y}%`,
              }}
              onPointerDown={(event) => startDrag(event, item)}
              onPointerMove={moveItem}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
              onClick={() => {
                if (!dragRef.current) setActiveItem(item.id);
              }}
            >
              <div className="space-object-top">
                <span className="space-object-icon">{item.icon}</span>
                <span className="space-object-category">
                  {item.category}
                </span>
                <span className="space-drag-indicator">⠿</span>
              </div>

              <h3>{item.title}</h3>
              <p>{item.description}</p>

              <div className="space-object-footer">
                <span>ENTER SPACE</span>
                <span>↗</span>
              </div>
            </article>
          );
        })}

        <span className="space-coordinate-label">
          PERSONAL SPACE / 001
        </span>
      </div>

      <div className="living-space-hint">
        <span>✳</span>
        <p>Press and drag any space to rearrange your environment.</p>
      </div>
    </section>
  );
}


function loadSavedProfile() {
  try {
    const saved = localStorage.getItem("eworld-profile");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

const interestDistricts = {
  Technology: ["learning"],
  Science: ["learning"],
  Business: ["careers", "market"],
  "Art & Design": ["entertainment"],
  Music: ["entertainment"],
  Gaming: ["entertainment"],
  Sports: ["entertainment"],
  Learning: ["learning"],
  Entertainment: ["entertainment"],
  Community: ["social"],
  Fashion: ["market"],
  Travel: ["discover"],
};

const goalDistricts = {
  "Learn new skills": ["learning"],
  "Meet people": ["social"],
  "Find opportunities": ["careers"],
  "Build a business": ["careers", "market"],
  "Create things": ["entertainment"],
  "Stay informed": ["discover"],
  "Relax and explore": ["entertainment", "discover"],
};


function App() {
  const [activeDistrict, setActiveDistrict] = useState("discover");
  const [search, setSearch] = useState("");
  const [selectedCard, setSelectedCard] = useState(null);
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [profile, setProfile] = useState(loadSavedProfile);

  const [greeting, setGreeting] = useState(
    () => profile
      ? "Welcome back to your world."
      : "Good to have you here."
  );

  const [showOnboarding, setShowOnboarding] = useState(
  () => localStorage.getItem("eworld-onboarding-complete") !== "true"
);


const completeOnboarding = (newProfile) => {
  setProfile(newProfile);
  setShowOnboarding(false);
  setGreeting("Welcome to your world.");
};

  const visibleDistricts = useMemo(() => {
    const preferred = new Set([
      ...(profile?.interests || []).flatMap(
        (interest) => interestDistricts[interest] || []
      ),
      ...(profile?.goals || []).flatMap(
        (goal) => goalDistricts[goal] || []
      ),
    ]);

    const sorted = [...districts].sort(
      (a, b) =>
        Number(preferred.has(b.id)) - Number(preferred.has(a.id))
    );

    const filtered = sorted.filter((district) =>
      `${district.name} ${district.detail}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return showAllDistricts ? filtered : filtered.slice(0, 4);
  }, [search, showAllDistricts, profile]);
  
  const handleSearch = (event) => {
    setSearch(event.target.value);
    setShowAllDistricts(true);
  };

  const openDistrict = (district) => {
    setActiveDistrict(district.id);
    setSelectedCard({
      title: district.name,
      description: district.detail,
      action: "This space is being prepared for you.",
    });
  };

  const openCard = (card) => {
    setSelectedCard({
      title: card.title,
      description: card.description,
      action: card.action,
    });
  };

  return (
    <main className="world">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />

      <header className="topbar">
        <a className="brand" href="#home" aria-label="E-World home">
          <span className="brand-symbol">E</span>
          <span className="brand-name">E-WORLD<span className="brand-period">.</span></span>
        </a>

        <nav className="top-navigation" aria-label="Main navigation">
          <button className="active nav-link" onClick={() => setActiveDistrict("discover")}>
            My World
          </button>
          <button className="nav-link" onClick={() => openDistrict(districts[1])}>
            Explore
          </button>
          <button className="nav-link" onClick={() => openDistrict(districts[4])}>
            Opportunities
          </button>
        </nav>

        <div className="top-actions">
          <button className="icon-button notification-button" aria-label="Notifications">
            ◌<span className="notification-dot" />
          </button>
          <button className="profile-button" aria-label="Your profile">H</button>
        </div>
      </header>

      <section className="welcome-section" id="home">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="status-dot" /> YOUR WORLD. YOUR PERSPECTIVE.</div>
          <h1>{greeting}<br /><span>Where do you want to go?</span></h1>
          <p>
            A world of experiences, ideas and possibilities — shaped around
            what matters to you.
          </p>

          <div className="search-wrap">
            <span className="search-icon">⌕</span>
            <input
              value={search}
              onChange={handleSearch}
              placeholder="Search your world..."
              aria-label="Search your world"
            />
            <span className="search-shortcut">↵</span>
          </div>

          <div className="welcome-meta">
            <span><span className="meta-spark">✦</span> A new world is unfolding</span>
            <span className="meta-divider" />
            <span>Take your time. Explore freely.</span>
          </div>
        </div>

        <div className="world-art" aria-label="Abstract illustration of a digital world">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="planet planet-main">
            <div className="planet-shine" />
            <div className="line-one planet-line" />
            <div className="line-two planet-line" />
            <div className="planet-glow" />
          </div>
          <div className="planet planet-small" />
          <div className="floating-point point-one">✦</div>
          <div className="floating-point point-two">✧</div>
          <div className="floating-point point-three">·</div>
          <div className="art-label label-top">A WORLD OF YOUR OWN</div>
          <div className="art-label label-bottom">INFINITE POSSIBILITIES <span>↗</span></div>
        </div>
      </section>
      <LivingSpace />
      <section className="district-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE WORLD AROUND YOU</div>
            <h2>Choose your direction<span>.</span></h2>
            <p>Different spaces. Different experiences. One world.</p>
          </div>
          <button
            className="text-action"
            onClick={() => setShowAllDistricts((current) => !current)}
          >
            {showAllDistricts ? "Show less" : "View all spaces"} <span>↗</span>
          </button>
        </div>

        <div className="district-grid">
          {visibleDistricts.length ? visibleDistricts.map((district, index) => (
            <button
              className={`district-card ${district.color} ${activeDistrict === district.id ? "selected" : ""}`}
              key={district.id}
              onClick={() => openDistrict(district)}
              style={{ "--delay": `${index * 70}ms` }}
            >
              <span className="district-icon">{district.icon}</span>
              <span className="district-info">
                <strong>{district.name}</strong>
                <small>{district.detail}</small>
              </span>
              <span className="district-arrow">↗</span>
            </button>
          )) : (
            <div className="empty-search">No spaces match that search. Try another word.</div>
          )}
        </div>
      </section>

      <section className="discover-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">A LITTLE SOMETHING TO BEGIN WITH</div>
            <h2>Possibilities for you<span>.</span></h2>
            <p>Your world is waiting. Here are a few places to start.</p>
          </div>
          <button className="text-action" onClick={() => setGreeting("Ready for something new?")}>
            Refresh perspective <span>↻</span>
          </button>
        </div>

        <div className="possibility-grid">
          {initialCards.map((card, index) => (
            <button
              key={card.id}
              className={`possibility-card ${card.className}`}
              onClick={() => openCard(card)}
              style={{ "--delay": `${index * 100}ms` }}
            >
              <span className="possibility-icon">{card.icon}</span>
              <span className="possibility-type">{card.type}</span>
              <strong>{card.title}</strong>
              <span className="possibility-description">{card.description}</span>
              <span className="possibility-action">{card.action} <span>↗</span></span>
              <span className="card-orb" />
            </button>
          ))}
        </div>
      </section>

      <section className="quick-section">
        <div className="quick-title">
          <span className="eyebrow">YOUR PERSONAL SPACE</span>
          <h2>Pick up where you left off.</h2>
        </div>
        <div className="quick-links">
          {quickLinks.map((link) => (
            <button key={link.label} className="quick-link" onClick={() => setSelectedCard({
              title: link.label,
              description: "Your personal space will grow as you explore E-World.",
              action: "Coming into view",
            })}>
              <span>{link.icon}</span>{link.label}<b>↗</b>
            </button>
          ))}
        </div>
      </section>

      <footer className="world-footer">
        <a className="footer-brand" href="#home">E-WORLD<span>.</span></a>
        <span>A world shaped around you.</span>
        <span>Explore without limits <b>✦</b></span>
      </footer>

      {selectedCard && (
        <div className="modal-backdrop" onClick={() => setSelectedCard(null)}>
          <section
            className="world-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selectedCard.title}
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setSelectedCard(null)} aria-label="Close">×</button>
            <span className="modal-symbol">✳</span>
            <div className="eyebrow">YOUR WORLD IS EXPANDING</div>
            <h2>{selectedCard.title}</h2>
            <p>{selectedCard.description}</p>
            <div className="modal-note">{selectedCard.action}</div>
            <button className="modal-button" onClick={() => setSelectedCard(null)}>Continue exploring <span>→</span></button>
          </section>
        </div>
      )}
      {showOnboarding && (
  <Onboarding onComplete={completeOnboarding} />
)}
    </main>
  );
}

export default App;