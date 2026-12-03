---
version: alpha
name: "File Storage Platform"
description: "A calm workspace for controlling private file storage."
colors:
  ink: "#15253E"
  primary: "#2563EB"
  primary-hover: "#1D4ED8"
  muted: "#475569"
  border: "#E2E8F0"
  background: "#F8FAFC"
  surface: "#FFFFFF"
  error: "#A82A42"
typography:
  sans:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
  mono:
    fontFamily: "JetBrains Mono, monospace"
rounded:
  DEFAULT: "0.5rem"
  sm: "0.5rem"
  md: "0.625rem"
  lg: "1rem"
spacing:
  section-gap: "3rem"
  page-max: "76.25rem"
components:
  button: {}
  card: {}
  input: {}
---

# File Storage Platform Design System

## Current direction

The application now uses a full-height 240px sidebar on desktop and a drawer on mobile. Headings use Plus Jakarta Sans, body copy uses Inter, and IDs/code use JetBrains Mono. Public documentation is a quickstart plus topic reference pages; each endpoint shows permissions, input, response shape, common errors, and a copyable cURL example. The project switcher is a native select; the five tabs retain their keyboard contract and use a reduced-motion-aware sliding indicator. API key list entries never expose or copy the once-only secret. Production connectivity errors during session restore offer retry without treating a temporary server outage as logout.

## Public pages and compact navigation

The landing page explains project, file, and access workflows; `/docs` provides a practical guide. Both use the file index motif and share authentication-aware navigation. The selected project uses five tabs (Tệp, Dung lượng, Thùng rác, API key, Hoạt động) with only one panel mounted. Compact actions are bordered buttons; refresh uses an accessible SVG icon button. The landing hero enters once and its status dot pulses softly when reduced motion is not requested.

## Overview

The visual reference is a quiet file index: aligned paths, compact metadata, and one clear action at a time. The current product serves people setting up private storage. Authentication, project/API key management, and the private file explorer are usable workflows. UI copy is Vietnamese; technical path labels may remain English. The home page carries the file index motif. Forms and dashboard keep conventional controls and restrained density. SVG file and project marks are the shared icon language; avoid font glyphs as structural icons.

## Tokens and layout

`app/globals.css` owns the runtime CSS variables; this file records their intended roles. Ink is primary text and the dark auth panel. Blue identifies the main action and focus. Muted text remains secondary, while errors pair red with an explicit sentence. Use `--surface-soft` for inset controls and `--surface-blue` for selected items. Headings use Plus Jakarta Sans, body uses Inter, and IDs, paths, and code use JetBrains Mono. The full-height workspace shell has a 240px sidebar and a responsive content area. The home hero uses two columns above 850px and one below; auth becomes a single column below 850px.

## Components and states

Buttons have solid primary and outlined secondary styles, visible focus, hover, pressed, disabled, and busy text states. Hover changes color or shadow without shifting the control. Inputs use visible labels, 50px height on auth screens, associated inline errors, and `aria-invalid`. Submit errors stay in an alert near the action. The dashboard shows a loading status until the cookie session has been checked. Failed logout keeps the session visible and offers retry through the same button. The project switcher lives in the sidebar; the selected project's detail fills the content area. The API key list shows scope tags and metadata; a separate panel shows a newly issued secret once with copy and close actions. Revoke uses an inline confirmation, not a modal.

The file explorer sits in the Tệp tab. Folder chips, compact filters, upload drop area, and file rows share the same quiet borders and blue selected state. File rows show name, MIME, size, and short visible action labels; accessible names include the file name. Preview opens inline and can be closed without changing projects. Activity uses a timeline; admin reports use tables with horizontal scrolling on narrow screens.

## Motion and content

Use short color and shadow transitions on hover; reduced motion disables them. Avoid decorative animation in forms. Use direct action labels such as “Đăng nhập” and “Tạo tài khoản.” Never display raw API errors. Show a new API key only in the temporary secret panel; never show it in the metadata list. Keep private content hidden until authentication finishes. See `UX-CONTRACT.md` for dashboard state and focus behavior.
