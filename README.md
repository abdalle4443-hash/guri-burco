# GURI — Burco Real-Estate App

A Somali-first, map-first property marketplace for **Burco, Togdheer** (Somaliland). Guests browse rent/sale listings on a map; verified agents submit listings that go through an admin approval queue; buyers/renters contact agents on WhatsApp and request appointments. No in-app payment by design.

## Stack
- React + Vite + TypeScript
- Supabase (Postgres, Auth, Row-Level Security, Storage)
- PWA + Android (Capacitor) packaging

## Features
- Map-first browsing with rent/sale, category and area filters
- Listing detail with photo gallery
- Guest / agent / admin roles with listing approval queue
- WhatsApp contact and appointment requests
- Somali-language UI, mobile-first for low-cost Android phones

## Run locally
```bash
npm install
cp .env.example .env   # add your own Supabase URL + anon (publishable) key
npm run dev
```
Database schema: see `supabase/setup.sql`. Never put a Supabase `service_role`/secret key in this project — only the anon/publishable key, protected by RLS.

Built by Abdi Wahid Abdi Rashid Umal.
