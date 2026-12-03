"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check, Copy, Folder } from "lucide-react";
import { PublicHeroActions } from "@/src/features/auth/components/public-hero-actions";

export function HeroCopy() {
  const reduceMotion = useReducedMotion();
  const item = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 16 },
    visible: { opacity: 1, y: 0 },
  };
  return (
    <motion.div
      className="hero-copy"
      initial="hidden"
      animate="visible"
      transition={{ staggerChildren: reduceMotion ? 0 : 0.09 }}
    >
      <motion.span variants={item} className="eyebrow">
        <span className="status-dot" /> KHÔNG GIAN LƯU TRỮ CHO NHÀ PHÁT TRIỂN
      </motion.span>
      <motion.h1 variants={item} id="hero-title">
        Tệp của bạn.
        <br />
        <span>Quyền của bạn.</span>
      </motion.h1>
      <motion.p variants={item}>
        Tổ chức tệp theo project, kiểm soát khóa truy cập và theo dõi dung lượng
        trong một workspace rõ ràng.
      </motion.p>
      <motion.div variants={item}>
        <PublicHeroActions />
      </motion.div>
    </motion.div>
  );
}

export function HeroVisual() {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-1, 1], [3, -3]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(x, [-1, 1], [-4, 4]), {
    stiffness: 180,
    damping: 22,
  });

  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    y.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  }

  return (
    <motion.div
      className="hero-diagram hero-visual"
      aria-hidden="true"
      onPointerMove={move}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      style={
        reduceMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 1000 }
      }
    >
      <div className="diagram-top">
        <span>PROJECT / FILE INDEX</span>
        <span>PRIVATE</span>
      </div>
      <div className="diagram-line">
        <span className="folder-icon">
          <Folder size={19} strokeWidth={1.5} />
        </span>
        <span>workspace</span>
        <span>01</span>
      </div>
      <div className="diagram-line nested">
        <span>╰─</span>
        <span>documents</span>
        <span>12 tệp</span>
      </div>
      <div className="diagram-line nested">
        <span>╰─</span>
        <span>media</span>
        <span>08 tệp</span>
      </div>
      <motion.div
        className="diagram-card"
        animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <span>QUYỀN TRUY CẬP THEO PROJECT</span>
        <strong>
          Quyền truy cập
          <br />
          thuộc về bạn.
        </strong>
        <span className="diagram-arrow">↗</span>
      </motion.div>
    </motion.div>
  );
}

export function SpotlightCard({ children }: { children: ReactNode }) {
  function move(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--spot-x",
      `${((event.clientX - rect.left) / rect.width) * 100}%`,
    );
    event.currentTarget.style.setProperty(
      "--spot-y",
      `${((event.clientY - rect.top) / rect.height) * 100}%`,
    );
  }
  return (
    <article className="spotlight-card" onPointerMove={move}>
      {children}
    </article>
  );
}

export function DeveloperTerminal({ baseUrl }: { baseUrl: string }) {
  const [active, setActive] = useState<"cURL" | "Node.js" | "C#">("cURL");
  const [copied, setCopied] = useState(false);
  const examples = {
    cURL: `curl -X POST "${baseUrl}/projects/<project-id>/files" \\\n  -H "Authorization: ApiKey <your-key>" \\\n  -F "file=@./example.pdf"`,
    "Node.js": `import { openAsBlob } from 'node:fs';\n\nconst body = new FormData();\nbody.set('file', await openAsBlob('./example.pdf'), 'example.pdf');\nconst response = await fetch('${baseUrl}/projects/<project-id>/files', {\n  method: 'POST',\n  headers: { Authorization: 'ApiKey <your-key>' },\n  body,\n});\nconst result = await response.json();`,
    "C#": `using var client = new HttpClient();\nclient.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "ApiKey <your-key>");\nusing var form = new MultipartFormDataContent();\nusing var file = File.OpenRead("example.pdf");\nform.Add(new StreamContent(file), "file", "example.pdf");\nvar response = await client.PostAsync("${baseUrl}/projects/<project-id>/files", form);\nresponse.EnsureSuccessStatusCode();`,
  };
  async function copy() {
    try {
      await navigator.clipboard.writeText(examples[active]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div
      className="integration-card developer-terminal"
      aria-label="Ví dụ tích hợp"
    >
      <div className="terminal-top">
        <span>UPLOAD / API</span>
        <span>PRIVATE</span>
      </div>
      <div className="terminal-tabs" role="tablist" aria-label="Ngôn ngữ ví dụ">
        {(["cURL", "Node.js", "C#"] as const).map((language) => (
          <button
            key={language}
            type="button"
            role="tab"
            aria-selected={active === language}
            onClick={() => {
              setActive(language);
              setCopied(false);
            }}
          >
            {language}
          </button>
        ))}
        <button
          className="terminal-copy"
          type="button"
          onClick={() => void copy()}
          aria-label="Sao chép mã ví dụ"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Đã sao chép" : "Copy code"}
        </button>
      </div>
      <motion.pre
        key={active}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <code>{examples[active]}</code>
      </motion.pre>
      <p>
        Tải lên theo luồng. Không đưa khóa vào URL hoặc mã client công khai.
      </p>
    </div>
  );
}
