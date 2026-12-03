"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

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
      className="max-w-[650px]"
      initial="hidden"
      animate="visible"
      transition={{ staggerChildren: reduceMotion ? 0 : 0.09 }}
    >
      <motion.span variants={item} className={uiStyles.eyebrow}>
        <span className="size-[7px] rounded-full bg-emerald-500" /> KHÔNG GIAN
        LƯU TRỮ CHO NHÀ PHÁT TRIỂN
      </motion.span>
      <motion.h1
        variants={item}
        id="hero-title"
        className="my-[23px_25px] text-[clamp(46px,5vw,74px)] leading-[1.04] font-bold tracking-[-0.07em]"
      >
        Tệp của bạn.
        <br />
        <span className="text-blue-600">Quyền của bạn.</span>
      </motion.h1>
      <motion.p
        variants={item}
        className="max-w-[510px] text-base leading-[1.7] text-slate-600"
      >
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
      className="relative min-h-[460px] w-[min(100%,580px)] self-center overflow-hidden rounded-xl border border-slate-200 bg-white p-[30px] shadow-[0_18px_56px_#233e6810] [transform-style:preserve-3d] motion-safe:will-change-transform before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(90deg,transparent_94%,#edf2f9_94%),linear-gradient(transparent_94%,#edf2f9_94%)] before:bg-[length:36px_36px] before:opacity-35 before:content-[''] min-[851px]:w-auto"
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
      <div className="relative flex justify-between border-b border-slate-200 pb-7 font-mono text-[10px] font-semibold tracking-[0.09em] text-slate-600">
        <span>PROJECT / FILE INDEX</span>
        <span className="text-emerald-700">PRIVATE</span>
      </div>
      <div className="relative grid min-h-[57px] grid-cols-[28px_1fr_auto] items-center gap-2.5 border-b border-[#edf1f6] font-mono text-[13px] font-medium">
        <span className="inline-flex items-center text-blue-600">
          <Folder size={19} strokeWidth={1.5} />
        </span>
        <span>workspace</span>
        <span className="text-[11px] text-slate-600">01</span>
      </div>
      <div className="relative grid min-h-[57px] grid-cols-[28px_1fr_auto] items-center gap-2.5 border-b border-[#edf1f6] pl-[22px] font-mono text-[13px] font-medium text-slate-500">
        <span>╰─</span>
        <span>documents</span>
        <span className="text-[11px]">12 tệp</span>
      </div>
      <div className="relative grid min-h-[57px] grid-cols-[28px_1fr_auto] items-center gap-2.5 border-b border-[#edf1f6] pl-[22px] font-mono text-[13px] font-medium text-slate-500">
        <span>╰─</span>
        <span>media</span>
        <span className="text-[11px]">08 tệp</span>
      </div>
      <motion.div
        className="relative mt-[46px] ml-auto flex w-[73%] flex-col gap-4 rounded-[10px] bg-slate-900 p-[26px] text-white shadow-[0_12px_28px_#13223c20]"
        animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#9fb6e4]">
          QUYỀN TRUY CẬP THEO PROJECT
        </span>
        <strong className="text-[26px] leading-[1.25] tracking-[-0.04em]">
          Quyền truy cập
          <br />
          thuộc về bạn.
        </strong>
        <span className="absolute right-[25px] bottom-[22px] text-[21px] text-[#a9c1ff]">
          ↗
        </span>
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
    <article
      className="relative min-h-[225px] overflow-hidden rounded-[10px] border border-slate-200 bg-white p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-[3px] hover:border-slate-300 hover:shadow-[0_12px_28px_#15253e0c] max-[850px]:min-h-0 before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[radial-gradient(240px_circle_at_var(--spot-x)_var(--spot-y),rgba(37,99,235,0.13),transparent_80%)] before:opacity-0 before:transition-opacity before:duration-200 hover:before:opacity-100 motion-reduce:before:transition-none"
      onPointerMove={move}
    >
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
      className="grid min-w-0 gap-[18px] overflow-hidden rounded-[10px] border border-slate-200/90 bg-[#0b1120] text-white shadow-[0_20px_46px_#15253e18]"
      aria-label="Ví dụ tích hợp"
    >
      <div className="flex justify-between px-[18px] py-[15px] font-mono text-[11px] font-semibold tracking-[0.07em] text-[#b0c7ff]">
        <span>UPLOAD / API</span>
        <span>PRIVATE</span>
      </div>
      <div
        className="flex items-center gap-[3px] border-y border-[#253145] px-3 py-[5px]"
        role="tablist"
        aria-label="Ngôn ngữ ví dụ"
      >
        {(["cURL", "Node.js", "C#"] as const).map((language) => (
          <button
            key={language}
            type="button"
            role="tab"
            className="min-h-[34px] rounded-md px-[11px] text-[11px] font-bold text-[#9fb1ca] transition-colors hover:bg-slate-800 hover:text-white aria-selected:bg-slate-800 aria-selected:text-white"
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
          className="ml-auto inline-flex items-center gap-[5px] whitespace-nowrap text-blue-200 transition-colors hover:text-white"
          type="button"
          onClick={() => void copy()}
          aria-label="Sao chép mã ví dụ"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Đã sao chép" : "Copy code"}
        </button>
      </div>
      <motion.pre
        className="m-0 min-h-[215px] max-w-full overflow-auto p-[18px] font-mono text-[11px] leading-[1.7] text-blue-100"
        key={active}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <code className="block whitespace-pre text-inherit">
          {examples[active]}
        </code>
      </motion.pre>
      <p className="m-0 px-[18px] pb-4 text-[13px] text-[#c5d1e4]">
        Tải lên theo luồng. Không đưa khóa vào URL hoặc mã client công khai.
      </p>
    </div>
  );
}
