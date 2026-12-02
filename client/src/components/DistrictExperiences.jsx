
import { useEffect, useState } from "react";
import "./DistrictExperiences.css";

const STORAGE_KEY = "eworld-district-activity";
const POSTS_KEY = "eworld-community-posts";

const experienceData = {
    discover: {
        eyebrow: "YOUR PERSONAL DISCOVERY FEED",
        title: "Something new is waiting.",
        description: "Explore different directions and decide what deserves your attention.",
        items: [
            { id: "d1", type: "Learning", title: "Learn something useful today", detail: "Turn 15 minutes into a new skill.", action: "Open Learning", target: "learning" },
            { id: "d2", type: "Community", title: "Find your people", detail: "Explore communities around shared interests.", action: "Explore Social", target: "social" },
            { id: "d3", type: "Opportunities", title: "Take your next step", detail: "Discover projects and opportunities.", action: "Explore Opportunities", target: "opportunities" },
        ],
    },

    learning: {
        eyebrow: "YOUR LEARNING SPACE",
        title: "Knowledge becomes ability.",
        description: "Choose a learning pathway. Complete a lesson and track your progress.",
        items: [
            { id: "learn1", type: "Technology", title: "Digital skills foundation", detail: "Understand the digital world and its tools.", duration: "15 min" },
            { id: "learn2", type: "Business", title: "Entrepreneurship basics", detail: "Learn how ideas become useful products.", duration: "20 min" },
            { id: "learn3", type: "Personal growth", title: "Critical thinking", detail: "Practice asking better questions and solving problems.", duration: "12 min" },
        ],
    },

    entertainment: {
        eyebrow: "THE ENTERTAINMENT DISTRICT",
        title: "Play. Create. Experience.",
        description: "Take on a small challenge or explore creative experiences.",
        items: [
            { id: "game1", type: "Quick challenge", title: "The 5-question brain sprint", detail: "Test your reasoning with five questions.", duration: "2 min" },
            { id: "game2", type: "Creative challenge", title: "Invent something new", detail: "Turn an ordinary object into an extraordinary idea.", duration: "5 min" },
            { id: "game3", type: "Exploration", title: "The curiosity challenge", detail: "Find a new topic you have never explored.", duration: "3 min" },
        ],
    },

    social: {
        eyebrow: "THE COMMUNITY DISTRICT",
        title: "Ideas connect people.",
        description: "Start a conversation or share something worth discussing.",
        items: [],
    },

    opportunities: {
        eyebrow: "YOUR OPPORTUNITY GATEWAY",
        title: "Turn potential into progress.",
        description: "Explore possible paths and save the ones you want to pursue.",
        items: [
            { id: "opp1", type: "Career pathway", title: "Explore career directions", detail: "Identify roles that match your interests." },
            { id: "opp2", type: "Project pathway", title: "Build a portfolio project", detail: "Create evidence of what you can do." },
            { id: "opp3", type: "Community pathway", title: "Volunteer and contribute", detail: "Find ways to put your abilities to use." },
        ],
    },

    marketplace: {
        eyebrow: "THE DIGITAL MARKETPLACE",
        title: "Discover things worth exploring.",
        description: "Save products and services that interest you. Real transactions will be connected later.",
        items: [
            { id: "market1", type: "Digital products", title: "Digital learning resources", detail: "Explore useful digital materials." },
            { id: "market2", type: "Creative services", title: "Creative and professional services", detail: "Discover services offered by creators." },
            { id: "market3", type: "Technology", title: "Technology and tools", detail: "Explore tools that help you work and create." },
        ],
    },
};

const quiz = [
    {
        question: "Which activity best demonstrates critical thinking?",
        options: [
            "Accepting every claim immediately",
            "Examining evidence before deciding",
            "Avoiding difficult questions",
        ],
        answer: 1,
    },
    {
        question: "What is a useful first step when solving a problem?",
        options: [
            "Understand the problem",
            "Ignore the details",
            "Choose a random solution",
        ],
        answer: 0,
    },
    {
        question: "What helps an idea become a useful product?",
        options: [
            "Never testing it",
            "Keeping it secret forever",
            "Understanding people's needs and testing it",
        ],
        answer: 2,
    },
    {
        question: "Which is a good way to improve a skill?",
        options: [
            "Practice and get feedback",
            "Avoid making mistakes",
            "Only read about it",
        ],
        answer: 0,
    },
    {
        question: "What should you do when information seems questionable?",
        options: [
            "Share it immediately",
            "Check reliable evidence",
            "Assume it is true",
        ],
        answer: 1,
    },
];

function readActivity() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return saved && typeof saved === "object" && !Array.isArray(saved)
            ? saved
            : {};
    } catch {
        return {};
    }
}

function readPosts() {
    try {
        const saved = JSON.parse(localStorage.getItem(POSTS_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

export default function DistrictExperiences({ district, onNavigate }) {
    const [activity, setActivity] = useState(readActivity);
    const [selectedQuiz, setSelectedQuiz] = useState(0);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizFinished, setQuizFinished] = useState(false);

    const [post, setPost] = useState("");
    const [posts, setPosts] = useState(readPosts);
    const [notice, setNotice] = useState("");

    const data = experienceData[district];

    // Save activity progress without synchronously updating React state.
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(activity));
        } catch (error) {
            console.warn("Could not save activity progress:", error);
        }
    }, [activity]);

    // Save community posts without synchronously updating React state.
    useEffect(() => {
        try {
            localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
        } catch (error) {
            console.warn("Could not save community posts:", error);
        }
    }, [posts]);

    if (!data) return null;

    const completed = activity[district] || [];

    function markComplete(id) {
        setActivity((previous) => {
            const current = previous[district] || [];

            if (current.includes(id)) {
                return previous;
            }

            return {
                ...previous,
                [district]: [...current, id],
            };
        });

        setNotice("Progress saved on this device.");
    }

    function submitPost(event) {
        event.preventDefault();

        const content = post.trim();

        if (!content) return;

        const newPost = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            content,
            createdAt: new Date().toISOString(),
        };

        setPosts((previous) => [newPost, ...previous].slice(0, 30));
        setPost("");

        setNotice(
            "Your post has been saved on this device. It is not publicly shared."
        );
    }

    function answerQuestion(index) {
        if (quizAnswers[selectedQuiz] !== undefined) return;

        setQuizAnswers((previous) => ({
            ...previous,
            [selectedQuiz]: index,
        }));
    }

    function nextQuestion() {
        if (selectedQuiz < quiz.length - 1) {
            setSelectedQuiz((previous) => previous + 1);
            return;
        }

        setQuizFinished(true);
        markComplete("game1");
    }

    function restartQuiz() {
        setQuizAnswers({});
        setSelectedQuiz(0);
        setQuizFinished(false);
        setNotice("");
    }

    const score = quiz.reduce(
        (total, question, index) =>
            total + (quizAnswers[index] === question.answer ? 1 : 0),
        0
    );

    return (
        <section className="district-experiences">

            <div className="experience-heading">
                <div>
                    <span className="experience-eyebrow">
                        {data.eyebrow}
                    </span>

                    <h3>{data.title}</h3>
                    <p>{data.description}</p>
                </div>

                {data.items.length > 0 && (
                    <div className="experience-progress">
                        <strong>
                            {completed.length}/{data.items.length}
                        </strong>
                        <span>Completed</span>
                    </div>
                )}
            </div>

            {district === "social" ? (
                <div className="community-workspace">

                    <div className="community-composer">
                        <span className="community-composer-icon">◎</span>

                        <form onSubmit={submitPost}>
                            <label htmlFor="community-post">
                                What's on your mind?
                            </label>

                            <textarea
                                id="community-post"
                                value={post}
                                onChange={(event) => setPost(event.target.value)}
                                placeholder="Share an idea, question or discovery..."
                                maxLength={500}
                                rows={3}
                            />

                            <div className="community-composer-footer">
                                <span>{post.length}/500</span>

                                <button type="submit" disabled={!post.trim()}>
                                    Save post ↗
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="community-feed-heading">
                        <h4>Your local community board</h4>
                        <span>Visible only in this browser</span>
                    </div>

                    {posts.length === 0 ? (
                        <div className="experience-empty">
                            <span>✧</span>
                            <h4>Start the first conversation</h4>
                            <p>Your saved posts will appear here.</p>
                        </div>
                    ) : (
                        <div className="community-post-list">
                            {posts.map((item) => (
                                <article className="community-post" key={item.id}>
                                    <div className="community-post-avatar">E</div>

                                    <div>
                                        <strong>Your post</strong>

                                        <time>
                                            {new Date(item.createdAt).toLocaleString()}
                                        </time>

                                        <p>{item.content}</p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>

            ) : district === "entertainment" ? (
                <div className="brain-challenge">

                    <div className="challenge-topline">
                        <span>INTERACTIVE CHALLENGE</span>

                        <span>
                            {quizFinished
                                ? "COMPLETED"
                                : `QUESTION ${selectedQuiz + 1} OF ${quiz.length}`}
                        </span>
                    </div>

                    {quizFinished ? (
                        <div className="challenge-result">
                            <span className="challenge-trophy">✦</span>

                            <h4>Challenge completed!</h4>

                            <strong>
                                {score}/{quiz.length}
                            </strong>

                            <p>
                                You completed the brain sprint.
                                Try again to improve your score.
                            </p>

                            <button type="button" onClick={restartQuiz}>
                                Play again
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="challenge-progress-track">
                                <span
                                    style={{
                                        width: `${((selectedQuiz + 1) / quiz.length) * 100}%`,
                                    }}
                                />
                            </div>

                            <h4>{quiz[selectedQuiz].question}</h4>

                            <div className="challenge-options">
                                {quiz[selectedQuiz].options.map((option, index) => {
                                    const selected =
                                        quizAnswers[selectedQuiz] === index;

                                    const revealed =
                                        quizAnswers[selectedQuiz] !== undefined;

                                    const correct =
                                        index === quiz[selectedQuiz].answer;

                                    return (
                                        <button
                                            type="button"
                                            key={option}
                                            onClick={() => answerQuestion(index)}
                                            disabled={revealed}
                                            className={[
                                                selected ? "selected" : "",
                                                revealed && correct ? "correct" : "",
                                            ].filter(Boolean).join(" ")}
                                        >
                                            <span>
                                                {String.fromCharCode(65 + index)}
                                            </span>

                                            {option}

                                            {revealed && correct && <b>✓</b>}
                                        </button>
                                    );
                                })}
                            </div>

                            {quizAnswers[selectedQuiz] !== undefined && (
                                <button
                                    className="challenge-next"
                                    type="button"
                                    onClick={nextQuestion}
                                >
                                    {selectedQuiz === quiz.length - 1
                                        ? "See results"
                                        : "Next question →"}
                                </button>
                            )}
                        </>
                    )}
                </div>

            ) : (
                <div className="experience-card-grid">
                    {data.items.map((item, index) => {
                        const isDone = completed.includes(item.id);

                        return (
                            <article className="experience-card" key={item.id}>

                                <div className="experience-card-top">
                                    <span className="experience-card-index">
                                        0{index + 1}
                                    </span>

                                    <span className="experience-card-type">
                                        {item.type}
                                    </span>
                                </div>

                                <h4>{item.title}</h4>
                                <p>{item.detail}</p>

                                {item.duration && (
                                    <span className="experience-duration">
                                        ◷ {item.duration}
                                    </span>
                                )}

                                {item.target ? (
                                    <button
                                        type="button"
                                        onClick={() => onNavigate?.(item.target)}
                                    >
                                        {item.action} ↗
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className={
                                            isDone ? "experience-completed" : ""
                                        }
                                        onClick={() => markComplete(item.id)}
                                        disabled={isDone}
                                    >
                                        {isDone
                                            ? "✓ Completed"
                                            : district === "learning"
                                                ? "Mark lesson complete"
                                                : "Save this interest"}
                                    </button>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {notice && (
                <p className="experience-notice" role="status">
                    {notice}
                </p>
            )}

            <div className="experience-footer">
                <span>✦</span>
                Your journey is yours to shape. Explore at your own pace.
            </div>

        </section>
    );
}
