export const fileStyles = {
  section: "mt-[38px] border-t border-slate-200 pt-8",
  heading: "flex flex-wrap items-end justify-between gap-3",
  title: "mt-1.5 text-[22px] tracking-[-0.04em]",
  count: "text-[13px] text-slate-600",
  results: "mt-5 min-h-[116px]",
  message:
    "m-0 rounded-[9px] border border-dashed border-[#cbd7e8] bg-[#fbfcff] p-6 text-[13px] text-slate-600 [&>p]:mb-2",
  list: "m-0 list-none overflow-hidden rounded-lg border border-slate-200 p-0",
  item: "flex min-w-0 flex-wrap items-center gap-[13px] border-b border-[#edf1f6] bg-white px-[18px] py-[15px] last:border-b-0 hover:bg-slate-50",
  icon: "grid size-9 shrink-0 place-items-center rounded-lg bg-[#eef3ff] text-blue-600 [&_svg]:size-5",
  name: "grid min-w-0 gap-[3px] [&_strong]:text-[13px] [&_strong]:[overflow-wrap:anywhere] [&_span]:text-[11px] [&_span]:text-slate-600",
  size: "whitespace-nowrap text-xs text-slate-600 max-[520px]:ml-[49px] max-[520px]:w-full",
  actions:
    "ml-auto flex flex-wrap gap-2.5 max-[620px]:ml-[49px] max-[620px]:w-full max-[620px]:gap-x-4 max-[620px]:gap-y-2",
  confirm:
    "flex basis-full flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-[#fbfcff] p-3 [&>p]:m-0 [&>p]:basis-full [&>p]:text-xs",
  pagination:
    "mt-[15px] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 [&>div]:flex [&>div]:gap-2 [&_button]:!min-h-[38px] [&_button]:!px-3",
} as const;
