const CARDS = [
  {
    icon: "🤖",
    title: "AI, from both sides",
    body: "We build with AI: agentic coding, AI code review and evals built into how we ship, so a small team moves like a big one. And we build AI into our products, so the people who use them can ask questions in plain English and get answers they can trust.",
  },
  {
    icon: "🧠",
    title: "Knowling",
    body: "A private memory that works with your AI. End-to-end encrypted, so the server never sees your notes in the clear. Passkey sign-in, live views of anything you keep, and an MCP server so Claude and ChatGPT read your memory only when you say so.",
    link: { label: "knowling.ai", href: "https://knowling.ai" },
  },
];

export default function Now() {
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {CARDS.map((card) => (
        <li
          key={card.title}
          className="flex flex-col rounded-2xl border border-term-border bg-term-bg p-6 sm:p-8"
        >
          <p className="text-3xl" aria-hidden="true">
            {card.icon}
          </p>
          <h3 className="mt-4 text-xl font-semibold text-term-fg">
            {card.title}
          </h3>
          <p className="mt-3 flex-1 leading-relaxed text-term-text">
            {card.body}
          </p>
          {card.link && (
            <a
              href={card.link.href}
              className="mt-5 font-semibold text-term-accent hover:underline"
            >
              {card.link.label} ↗
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
