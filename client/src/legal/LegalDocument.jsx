import "./legal-document.css";

const EFFECTIVE_DATE = "December 21, 2026";

const documents = {
    terms: {
        eyebrow: "E-WORLD · LEGAL",
        title: "Terms of Service",
        version: "1.0.0",
        intro: "These Terms of Service govern access to and use of E-WORLD, including its connected worlds, social features, creator tools, communications, marketplace features and other services made available by E-WORLD.",
        sections: [
            ["1. Agreement and eligibility", "By creating an account or using E-WORLD, you agree to these Terms and the Privacy Policy. If you use E-WORLD for an organization, you confirm that you are authorized to accept these Terms for that organization. You must meet the minimum age and legal-capacity requirements that apply to you and your location. Where a parent or guardian's consent is legally required, the service may only be used with that consent and through any age-appropriate experience E-WORLD makes available."],
            ["2. Your account and security", "You must provide accurate registration information, keep your account information current, protect your credentials and promptly notify us of suspected unauthorized access. You are responsible for activity carried out through your account unless applicable law provides otherwise. Do not impersonate another person, create accounts through deceptive means or attempt to bypass account safeguards."],
            ["3. Acceptable use", "You may not use E-WORLD to break the law, threaten or harass people, exploit or endanger minors, distribute malware, conduct fraud or scams, infringe intellectual-property rights, manipulate platform systems, interfere with other members' use, or publish content that is unlawful or violates these Terms. You must respect privacy, consent and the rights of other people."],
            ["4. Your content and permissions", "You retain ownership of content you create and submit, subject to rights you may have granted to others. You grant E-WORLD a non-exclusive, worldwide, royalty-free licence to host, store, reproduce, process, display and distribute that content only as reasonably necessary to operate, secure, improve and provide the features you choose to use. This licence includes making content available to the audiences and recipients selected through your visibility and sharing settings. The licence ends when the content is deleted or your account is closed, except for limited copies retained for backups, legal compliance, dispute resolution, security or other legitimate purposes."],
            ["5. Visibility, interactions and connected worlds", "E-WORLD provides controls that may let you choose who can see or interact with content. Settings can differ by feature and may change as services evolve. You are responsible for reviewing the audience and visibility setting before publishing. Some information, such as public profile details or content shared publicly, may be viewed, copied or reshared by others. Blocking, muting and reporting tools are provided to support safer interactions; they do not guarantee that all unwanted conduct will be prevented."],
            ["6. Reporting, moderation and enforcement", "You may report accounts or content through available Trust & Safety tools. Reports may be reviewed, retained and investigated to protect members, enforce these Terms and comply with law. Submitting a report does not establish that a violation occurred. E-WORLD may remove or restrict content, limit features, suspend or terminate accounts, preserve relevant records, or take other proportionate action where we reasonably believe it is necessary. Where appropriate and legally permitted, we may provide a way to appeal an enforcement decision."],
            ["7. Third-party services and links", "Some features may rely on third-party services, integrations, payment providers, hosting providers or external links. Those services may be governed by their own terms and privacy notices. E-WORLD is not responsible for independent third-party services, although we will take reasonable steps to select and manage providers used to operate our services."],
            ["8. Availability, changes and beta features", "We work to keep E-WORLD available and reliable, but we do not promise uninterrupted or error-free service. Features may be updated, suspended or discontinued for operational, security, legal or product reasons. Experimental or preview features may change and may have additional notices or limitations."],
            ["9. Intellectual property", "E-WORLD names, logos, software, design systems and other platform materials are owned by or licensed to E-WORLD and are protected by applicable laws. These Terms give you a limited, revocable, non-transferable right to use the service for its intended purpose. You may not copy, reverse engineer, resell or misuse platform materials except where applicable law permits or we give written permission."],
            ["10. Disclaimers and liability", "To the extent permitted by law, E-WORLD is provided on an 'as available' basis. We do not guarantee that user-generated content is accurate, safe or endorsed by E-WORLD. Nothing in these Terms excludes rights or remedies that cannot lawfully be excluded. To the extent permitted by applicable law, E-WORLD will not be liable for indirect or consequential losses arising from use of the service. Any other limitation of liability applies only to the extent permitted by applicable law."],
            ["11. Suspension and termination", "You may stop using E-WORLD and request account closure through available account controls or support channels. We may suspend or terminate access for serious or repeated violations, security risks, legal requirements or service discontinuation. Provisions that by their nature should continue after termination will survive, including provisions concerning intellectual property, accrued obligations, liability, disputes and retained records."],
            ["12. Changes to these Terms", "We may update these Terms as E-WORLD evolves or as legal and operational requirements change. We will publish the updated version and revise its version number and effective date. Where a change materially affects members or renewed consent is required by law, we will provide an appropriate notice and request acceptance before the affected use continues."],
            ["13. Governing law and contact", "These Terms are subject to applicable laws and mandatory consumer protections. Where a governing law or dispute-resolution process is required, E-WORLD will identify it in a future jurisdiction-specific supplement or notice rather than removing rights that local law provides. For questions about these Terms, contact arinzeprogress01@gmail.com."],
        ],
    },
    privacy: {
        eyebrow: "E-WORLD · PRIVACY",
        title: "Privacy Policy",
        version: "1.0.0",
        intro: "This Privacy Policy explains how E-WORLD collects, uses, stores, protects and shares information when you use our connected digital worlds and related services.",
        sections: [
            ["1. Information we collect", "Depending on the features you use, we may collect account details such as your name, username, email address and account type; profile information such as your biography, interests, goals, profile image and preferences; content you create or upload; social connections, follows, reactions, comments and messages; and information you provide in support, safety or report submissions. We may also collect technical information such as device and browser details, IP address, log events, approximate location derived from network information, diagnostic data and security signals."],
            ["2. Information from connected features", "When you use social, creator, video, communication, marketplace or other connected features, we process the information needed to provide those features. This may include media metadata, visibility settings, interaction history, delivery and processing status, transaction or service records where applicable, and information you choose to connect from supported third-party services."],
            ["3. How we use information", "We use information to create and maintain accounts; authenticate members; personalize experiences; operate feeds, profiles, messaging and creator tools; deliver content; process uploads; support payments or transactions where enabled; provide customer support; prevent spam, fraud, abuse and security incidents; review reports and enforce platform rules; debug and improve services; communicate important service or policy changes; and comply with legal obligations."],
            ["4. Legal bases and choices", "Where applicable privacy law requires a legal basis, we process information based on the steps needed to provide the service or perform an agreement, your consent, our legitimate interests in operating and securing E-WORLD, and compliance with legal obligations. Where processing relies on consent, you may withdraw it, although this will not affect processing that already occurred lawfully or processing supported by another legal basis."],
            ["5. Public content and audiences", "Information you place on a public profile or publish with public visibility may be accessible to people who do not have an E-WORLD account and may be indexed, copied or reshared by others. Follower-only or restricted content is intended to be available only to authorized audiences, but no online service can guarantee that an authorized viewer will not capture or redistribute what they can see. Review visibility settings before publishing."],
            ["6. When we share information", "We may share information with service providers that help us host, secure, deliver, analyze and support E-WORLD; with other members and audiences according to your settings and actions; with connected services when you choose to use an integration; and with authorities or other parties when required by law or reasonably necessary to protect rights, safety and security. We do not sell personal information as a business model. We do not give advertisers access to private account credentials or private message contents for advertising targeting."],
            ["7. Cookies, local storage and similar technologies", "E-WORLD and its providers may use cookies, local storage and similar technologies for session management, security, preferences, language selection, performance and service functionality. You can manage some browser storage through your browser settings, but disabling essential technologies may prevent parts of the service from working."],
            ["8. Retention", "We keep information for as long as reasonably necessary to provide the service, maintain account and security records, resolve disputes, enforce our rules and meet legal obligations. Retention periods vary by information type. Deleted content may remain temporarily in backups or be retained where necessary for security investigations, legal compliance, dispute resolution or the handling of reports and appeals. We apply access controls and retention practices intended to limit unnecessary storage."],
            ["9. Security", "We use administrative, technical and organizational safeguards designed to protect information, including access controls, authentication protections, monitoring and secure service providers. No internet transmission or storage system is completely secure. You should use a unique password, protect your devices and contact us promptly if you suspect unauthorized access."],
            ["10. International processing", "E-WORLD may process information in countries other than the country where you live, including where our hosting and service providers operate. Where required, we will use appropriate safeguards for international transfers and respect applicable data-protection requirements."],
            ["11. Your privacy rights", "Depending on your location, you may have rights to request access to, correction of, deletion of or a copy of your personal information; object to or restrict certain processing; withdraw consent; or complain to a data-protection authority. You can also manage some profile, visibility and communication preferences within E-WORLD. We may need to verify your identity before responding and may retain limited information where the law permits or requires it."],
            ["12. Children and young people", "E-WORLD is intended to provide age-appropriate experiences and safeguards. Features and access may be limited according to age, local law and applicable guardian-consent requirements. We do not knowingly process children's personal information in a way that violates applicable law. If you believe a child has provided personal information inappropriately, contact us so we can review the situation."],
            ["13. Changes to this Policy", "We may update this Privacy Policy as our services, safeguards or legal obligations change. We will publish the updated version with a new version number and effective date. If a change materially affects how information is processed or requires renewed consent, we will provide an appropriate notice and obtain consent where required."],
            ["14. Contact us", "For privacy questions or requests, contact arinzeprogress01@gmail.com. You may also use the Customer Care and Support options made available within E-WORLD. Please do not send passwords or other account secrets in a privacy request."],
        ],
    },
};

export default function LegalDocument({ type = "terms" }) {
    const document = documents[type] || documents.terms;

    return (
        <main className="legal-page">
            <div className="legal-ambient legal-ambient-one" />
            <div className="legal-ambient legal-ambient-two" />
            <header className="legal-topbar">
                <a className="legal-brand" href="/" aria-label="E-WORLD home">
                    <span className="legal-brand-mark">E</span>
                    <span>E-WORLD</span>
                </a>
                <a className="legal-back-link" href="/">Back to E-WORLD <span>↗</span></a>
            </header>

            <article className="legal-document">
                <div className="legal-eyebrow">{document.eyebrow}</div>
                <h1>{document.title}</h1>
                <div className="legal-meta">
                    <span>Version {document.version}</span>
                    <span>Effective {EFFECTIVE_DATE}</span>
                </div>
                <p className="legal-intro">{document.intro}</p>
                <div className="legal-sections">
                    {document.sections.map(([heading, body]) => (
                        <section className="legal-section" key={heading}>
                            <h2>{heading}</h2>
                            <p>{body}</p>
                        </section>
                    ))}
                </div>
                <footer className="legal-document-footer">
                    <p>Questions? Contact <a href="mailto:arinzeprogress01@gmail.com">arinzeprogress01@gmail.com</a>.</p>
                    <nav aria-label="Legal documents">
                        <a href="/terms">Terms of Service</a>
                        <a href="/privacy">Privacy Policy</a>
                    </nav>
                </footer>
            </article>
        </main>
    );
}
