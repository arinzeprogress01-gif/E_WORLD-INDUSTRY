
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "./DistrictExperiences.css";

const STORAGE_KEY = "eworld-district-activity";
const POSTS_KEY = "eworld-community-posts";

const experienceData = {
    discover: {
        items: [
            { id: "d1", key: "learn", target: "learning" },
            { id: "d2", key: "community", target: "social" },
            { id: "d3", key: "opportunities", target: "opportunities" },
        ],
    },
    learning: {
        items: [
            { id: "learn1", key: "digitalSkills", duration: "15 min" },
            { id: "learn2", key: "business", duration: "20 min" },
            { id: "learn3", key: "thinking", duration: "12 min" },
        ],
    },
    entertainment: {
        items: [
            { id: "game1", key: "brain", duration: "2 min" },
            { id: "game2", key: "creative", duration: "5 min" },
            { id: "game3", key: "curiosity", duration: "3 min" },
        ],
    },
    social: {
        items: [],
    },
    opportunities: {
        items: [
            { id: "opp1", key: "career" },
            { id: "opp2", key: "project" },
            { id: "opp3", key: "volunteer" },
        ],
    },
    marketplace: {
        items: [
            { id: "market1", key: "resources" },
            { id: "market2", key: "services" },
            { id: "market3", key: "technology" },
        ],
    },
};

const fallbackQuiz = [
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

const fallbackContent = {
    discover: {
        eyebrow: "YOUR PERSONAL DISCOVERY FEED",
        title: "Something new is waiting.",
        description:
            "Explore different directions and decide what deserves your attention.",
        items: {
            learn: {
                type: "Learning",
                title: "Learn something useful today",
                detail: "Turn 15 minutes into a new skill.",
                action: "Open Learning",
            },
            community: {
                type: "Community",
                title: "Find your people",
                detail: "Explore communities around shared interests.",
                action: "Explore Social",
            },
            opportunities: {
                type: "Opportunities",
                title: "Take your next step",
                detail: "Discover projects and opportunities.",
                action: "Explore Opportunities",
            },
        },
    },
    learning: {
        eyebrow: "YOUR LEARNING SPACE",
        title: "Knowledge becomes ability.",
        description:
            "Choose a learning pathway. Complete a lesson and track your progress.",
        items: {
            digitalSkills: {
                type: "Technology",
                title: "Digital skills foundation",
                detail: "Understand the digital world and its tools.",
            },
            business: {
                type: "Business",
                title: "Entrepreneurship basics",
                detail: "Learn how ideas become useful products.",
            },
            thinking: {
                type: "Personal growth",
                title: "Critical thinking",
                detail: "Practice asking better questions and solving problems.",
            },
        },
    },
    entertainment: {
        eyebrow: "THE ENTERTAINMENT DISTRICT",
        title: "Play. Create. Experience.",
        description:
            "Take on a small challenge or explore creative experiences.",
        items: {
            brain: {
                type: "Quick challenge",
                title: "The 5-question brain sprint",
                detail: "Test your reasoning with five questions.",
            },
            creative: {
                type: "Creative challenge",
                title: "Invent something new",
                detail:
                    "Turn an ordinary object into an extraordinary idea.",
            },
            curiosity: {
                type: "Exploration",
                title: "The curiosity challenge",
                detail: "Find a new topic you have never explored.",
            },
        },
    },
    social: {
        eyebrow: "THE COMMUNITY DISTRICT",
        title: "Ideas connect people.",
        description:
            "Start a conversation or share something worth discussing.",
    },
    opportunities: {
        eyebrow: "YOUR OPPORTUNITY GATEWAY",
        title: "Turn potential into progress.",
        description:
            "Explore possible paths and save the ones you want to pursue.",
        items: {
            career: {
                type: "Career pathway",
                title: "Explore career directions",
                detail: "Identify roles that match your interests.",
            },
            project: {
                type: "Project pathway",
                title: "Build a portfolio project",
                detail: "Create evidence of what you can do.",
            },
            volunteer: {
                type: "Community pathway",
                title: "Volunteer and contribute",
                detail: "Find ways to put your abilities to use.",
            },
        },
    },
    marketplace: {
        eyebrow: "THE DIGITAL MARKETPLACE",
        title: "Discover things worth exploring.",
        description:
            "Save products and services that interest you. Real transactions will be connected later.",
        items: {
            resources: {
                type: "Digital products",
                title: "Digital learning resources",
                detail: "Explore useful digital materials.",
            },
            services: {
                type: "Creative services",
                title: "Creative and professional services",
                detail: "Discover services offered by creators.",
            },
            technology: {
                type: "Technology",
                title: "Technology and tools",
                detail: "Explore tools that help you work and create.",
            },
        },
    },
};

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
    const { t, i18n } = useTranslation();

    const [activity, setActivity] = useState(readActivity);
    const [selectedQuiz, setSelectedQuiz] = useState(0);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizFinished, setQuizFinished] = useState(false);

    const [post, setPost] = useState("");
    const [posts, setPosts] = useState(readPosts);
    const [notice, setNotice] = useState("");

    const data = experienceData[district];
    const fallback = fallbackContent[district];

    const completed = Array.isArray(activity[district])
        ? activity[district]
        : [];

    const translatedQuiz = t("experiences.entertainment.quiz", {
        returnObjects: true,
        defaultValue: fallbackQuiz,
    });

    const quiz = Array.isArray(translatedQuiz)
        ? translatedQuiz
        : fallbackQuiz;

    const currentQuestion = quiz[selectedQuiz] || fallbackQuiz[0];

    const progressTranslation = t("experiences.progress", {
        completed: completed.length,
        total: data?.items.length || 0,
        defaultValue: `${completed.length}/${data?.items.length || 0} Completed`,
    });

    const progressLabel =
        typeof progressTranslation === "string"
            ? progressTranslation
            : `${completed.length}/${data?.items.length || 0} ${t(
                "experiences.completedButton",
                "Completed"
            )}`;

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(activity));
        } catch (error) {
            console.warn("Could not save activity progress:", error);
        }
    }, [activity]);

    useEffect(() => {
        try {
            localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
        } catch (error) {
            console.warn("Could not save community posts:", error);
        }
    }, [posts]);

    if (!data || !fallback) return null;

    const translate = (key, fallbackValue) =>
        t(key, { defaultValue: fallbackValue });

    const sectionText = (field) =>
        translate(
            `experiences.${district}.${field}`,
            fallback[field]
        );

    function markComplete(id) {
        setActivity((previous) => {
            const current = Array.isArray(previous[district])
                ? previous[district]
                : [];

            if (current.includes(id)) return previous;

            return {
                ...previous,
                [district]: [...current, id],
            };
        });

        setNotice(
            translate(
                "experiences.savedNotice",
                "Progress saved on this device."
            )
        );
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
            translate(
                "experiences.postSavedNotice",
                "Your post has been saved on this device. It is not publicly shared."
            )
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
                        {sectionText("eyebrow")}
                    </span>

                    <h3>{sectionText("title")}</h3>
                    <p>{sectionText("description")}</p>
                </div>

                {data.items.length > 0 && (
                    <div className="experience-progress">
                        <strong>{progressLabel}</strong>
                        <span>
                            {translate("experiences.completedButton", "Completed")}
                        </span>
                    </div>
                )}
            </div>

            {district === "social" ? (
                <div className="community-workspace">
                    <div className="community-composer">
                        <span className="community-composer-icon">◎</span>

                        <form onSubmit={submitPost}>
                            <label htmlFor="community-post">
                                {translate(
                                    "experiences.social.composerLabel",
                                    "What's on your mind?"
                                )}
                            </label>

                            <textarea
                                id="community-post"
                                value={post}
                                onChange={(event) => setPost(event.target.value)}
                                placeholder={translate(
                                    "experiences.social.placeholder",
                                    "Share an idea, question or discovery..."
                                )}
                                maxLength={500}
                                rows={3}
                            />

                            <div className="community-composer-footer">
                                <span>{post.length}/500</span>

                                <button type="submit" disabled={!post.trim()}>
                                    {translate("experiences.social.savePost", "Save post")} ↗
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="community-feed-heading">
                        <h4>
                            {translate(
                                "experiences.social.board",
                                "Your local community board"
                            )}
                        </h4>

                        <span>
                            {translate(
                                "experiences.social.localOnly",
                                "Visible only in this browser"
                            )}
                        </span>
                    </div>

                    {posts.length === 0 ? (
                        <div className="experience-empty">
                            <span>✧</span>

                            <h4>
                                {translate(
                                    "experiences.social.emptyTitle",
                                    "Start the first conversation"
                                )}
                            </h4>

                            <p>
                                {translate(
                                    "experiences.social.emptyDescription",
                                    "Your saved posts will appear here."
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="community-post-list">
                            {posts.map((item) => (
                                <article className="community-post" key={item.id}>
                                    <div className="community-post-avatar">E</div>

                                    <div>
                                        <strong>
                                            {translate(
                                                "experiences.social.yourPost",
                                                "Your post"
                                            )}
                                        </strong>

                                        <time>
                                            {new Date(item.createdAt).toLocaleString(
                                                i18n.resolvedLanguage || i18n.language
                                            )}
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
                        <span>
                            {translate(
                                "experiences.entertainment.interactive",
                                "INTERACTIVE CHALLENGE"
                            )}
                        </span>

                        <span>
                            {quizFinished
                                ? translate(
                                    "experiences.entertainment.completedStatus",
                                    "COMPLETED"
                                )
                                : `${translate(
                                    "experiences.entertainment.question",
                                    "QUESTION"
                                )} ${selectedQuiz + 1} ${translate(
                                    "common.of",
                                    "OF"
                                )} ${quiz.length}`}
                        </span>
                    </div>

                    {quizFinished ? (
                        <div className="challenge-result">
                            <span className="challenge-trophy">✦</span>

                            <h4>
                                {translate(
                                    "experiences.entertainment.challengeCompleted",
                                    "Challenge completed!"
                                )}
                            </h4>

                            <strong>
                                {score}/{quiz.length}
                            </strong>

                            <p>
                                {translate(
                                    "experiences.entertainment.quizComplete",
                                    "You completed the brain sprint. Try again to improve your score."
                                )}
                            </p>

                            <button type="button" onClick={restartQuiz}>
                                {translate(
                                    "experiences.entertainment.playAgain",
                                    "Play again"
                                )}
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

                            <h4>{currentQuestion.question}</h4>

                            <div className="challenge-options">
                                {currentQuestion.options.map((option, index) => {
                                    const selected = quizAnswers[selectedQuiz] === index;
                                    const revealed = quizAnswers[selectedQuiz] !== undefined;
                                    const correct = index === currentQuestion.answer;

                                    return (
                                        <button
                                            type="button"
                                            key={`${selectedQuiz}-${index}`}
                                            onClick={() => answerQuestion(index)}
                                            disabled={revealed}
                                            className={[
                                                selected ? "selected" : "",
                                                revealed && correct ? "correct" : "",
                                            ]
                                                .filter(Boolean)
                                                .join(" ")}
                                        >
                                            <span>{String.fromCharCode(65 + index)}</span>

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
                                        ? translate(
                                            "experiences.entertainment.seeResults",
                                            "See results"
                                        )
                                        : translate(
                                            "experiences.entertainment.nextQuestion",
                                            "Next question"
                                        ) + " →"}
                                </button>
                            )}
                        </>
                    )}
                </div>
            ) : (
                <div className="experience-card-grid">
                    {data.items.map((item, index) => {
                        const isDone = completed.includes(item.id);
                        const itemFallback = fallback.items[item.key];
                        const itemPath = `experiences.${district}.items.${item.key}`;

                        const itemText = (field) =>
                            translate(
                                `${itemPath}.${field}`,
                                itemFallback[field]
                            );

                        return (
                            <article className="experience-card" key={item.id}>
                                <div className="experience-card-top">
                                    <span className="experience-card-index">
                                        0{index + 1}
                                    </span>

                                    <span className="experience-card-type">
                                        {itemText("type")}
                                    </span>
                                </div>

                                <h4>{itemText("title")}</h4>
                                <p>{itemText("detail")}</p>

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
                                        {itemText("action")} ↗
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className={isDone ? "experience-completed" : ""}
                                        onClick={() => markComplete(item.id)}
                                        disabled={isDone}
                                    >
                                        {isDone
                                            ? `✓ ${translate(
                                                "experiences.completedButton",
                                                "Completed"
                                            )}`
                                            : district === "learning"
                                                ? translate(
                                                    "experiences.learning.markComplete",
                                                    "Mark lesson complete"
                                                )
                                                : translate(
                                                    "experiences.saveInterest",
                                                    "Save this interest"
                                                )}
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
                {translate(
                    "experiences.footer",
                    "Your journey is yours to shape. Explore at your own pace."
                )}
            </div>
        </section>
    );
}
