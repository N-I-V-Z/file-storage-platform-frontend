const buttonBase =
  "inline-flex min-h-[46px] items-center justify-center gap-3 whitespace-nowrap rounded-lg border px-[23px] text-sm font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-[240ms] active:shadow-none disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";

export const uiStyles = {
  buttonPrimary: `${buttonBase} border-blue-600 bg-blue-600 text-white shadow-[0_4px_14px_rgba(37,99,235,0.25)] hover:border-blue-700 hover:bg-blue-700 hover:shadow-[0_7px_18px_rgba(37,99,235,0.29)]`,
  buttonOutline: `${buttonBase} border-slate-300 bg-transparent text-slate-900 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700`,
  buttonSmall: `${buttonBase} min-h-[42px] border-slate-900 bg-slate-900 px-[18px] text-white hover:bg-[#253a5b] hover:shadow-[0_2px_8px_#15253e18] max-[620px]:min-h-[38px] max-[620px]:px-2.5 max-[620px]:text-xs`,
  buttonDanger: `${buttonBase} border-red-700 bg-red-700 text-white hover:border-red-800 hover:bg-red-800`,
  eyebrow:
    "inline-flex items-center gap-[9px] text-[11px] font-extrabold tracking-[0.11em] text-blue-600",
  field:
    "flex flex-col gap-[9px] [&_label]:text-[13px] [&_label]:font-bold [&_input]:h-[50px] [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-slate-300 [&_input]:bg-white [&_input]:px-[14px] [&_input]:text-slate-900 [&_input]:outline-none [&_input:focus-visible]:border-blue-600 [&_input:focus-visible]:outline-[3px] [&_input:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-[#7ea2f6] [&_input[aria-invalid=true]]:border-[#a82a42]",
  fieldHeading:
    "flex items-center justify-between gap-2 [&_span]:text-xs [&_span]:text-slate-500",
  fieldError: "m-0 text-xs text-[#a82a42]",
  formError:
    "m-0 rounded-lg border border-[#f3c2cb] bg-[#fff3f4] px-[15px] py-[13px] text-[13px] leading-normal text-[#8c1930]",
  formActions:
    "mt-[5px] flex flex-wrap justify-end gap-2 [&_button]:min-h-10 [&_button]:px-3",
  textAction:
    "inline-flex min-h-[38px] items-center rounded-[7px] border border-slate-200 bg-white px-3 py-[5px] text-[13px] font-bold text-blue-600 no-underline transition-colors duration-[240ms] hover:border-blue-600 hover:bg-blue-50 disabled:cursor-default disabled:opacity-55",
  iconAction:
    "inline-grid size-[42px] flex-none place-items-center rounded-lg border border-slate-200 bg-white text-blue-600 transition-colors duration-[240ms] hover:border-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-55",
  siteShell: "flex min-h-screen flex-col",
  siteHeader:
    "mx-auto flex min-h-[82px] w-[calc(100%-64px)] max-w-[1220px] items-center justify-between gap-6 max-[520px]:min-h-[72px] max-[520px]:w-[calc(100%-36px)]",
  brand:
    "inline-flex items-center gap-2.5 whitespace-nowrap text-[21px] font-bold tracking-[-0.055em] [font-family:var(--font-heading),var(--font-body),sans-serif] max-[620px]:text-lg",
  brandSymbol:
    "grid size-9 place-items-center rounded-[7px] bg-slate-900 text-[21px] leading-none text-white max-[620px]:size-8 max-[620px]:text-lg",
  brandMuted: "text-blue-600",
  headerActions: "flex items-center gap-[30px] max-[620px]:gap-3",
  textLink:
    "text-sm font-semibold hover:underline max-[620px]:inline-flex max-[620px]:text-[13px]",
  dashboardLoading: "grid min-h-screen place-items-center text-slate-500",
  dashboardError: "grid min-h-screen place-items-center p-6",
  dashboardErrorCard:
    "w-full max-w-[460px] rounded-[14px] border border-slate-200 bg-white p-8 [&_h1]:m-0 [&_h1]:text-[26px] [&_h1]:tracking-[-0.04em] [&_p]:leading-normal [&_p]:text-slate-500",
} as const;
