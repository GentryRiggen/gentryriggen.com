import { TEXT_LINK } from "./styles";

const PROJECTS = [
  {
    title: "AI, from both sides",
    body: "My team builds with AI agents every day: they write a lot of the code, review it and test it, and we get to spend our time on what to build and whether it's right. We're also putting AI into our products, so people can ask questions in plain English and get answers they can trust.",
  },
  {
    title: "Knowling",
    body: "My favorite side project right now: a private memory that works with your AI. It's end-to-end encrypted, so the server never sees your notes in the clear, and Claude and ChatGPT can read it only when you say so.",
    link: { label: "knowling.ai", href: "https://knowling.ai" },
  },
];

export default function Now() {
  return (
    <ul className="grid gap-10 sm:grid-cols-2 sm:gap-12">
      {PROJECTS.map((project) => (
        <li key={project.title}>
          <h3 className="text-xl font-semibold text-term-fg">
            {project.title}
          </h3>
          <p className="mt-2 leading-relaxed text-pretty text-term-text">
            {project.body}
          </p>
          {project.link && (
            <a
              href={project.link.href}
              className={`mt-1 inline-flex min-h-11 items-center ${TEXT_LINK}`}
            >
              {project.link.label}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
